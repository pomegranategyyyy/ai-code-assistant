import request from '@/utils/request'
import type { SaveTaskVersionPayload, TaskVersionList, TaskVersionRecord, VersionApiEnvelope } from '@/types/version'

let mockVersionSeed = 2000
const mockVersionStore: Record<number, TaskVersionRecord[]> = {}

function unwrapApiEnvelope<T>(payload: T | VersionApiEnvelope<T>): T {
	if (payload && typeof payload === 'object' && 'data' in payload) {
		return payload.data
	}
	return payload as T
}

function normalizeTaskVersionRecord(taskId: number, raw: unknown): TaskVersionRecord {
	if (!raw || typeof raw !== 'object') {
		throw new Error('版本数据格式无效')
	}

	const source = raw as Partial<TaskVersionRecord> & Record<string, unknown>
	const now = new Date().toISOString()
	const versionId = Number(source.version_id)

	if (!Number.isFinite(versionId)) {
		throw new Error('版本数据缺少 version_id')
	}

	return {
		version_id: versionId,
		task_id: Number(source.task_id) || taskId,
		source: source.source === 'manual-save' ? 'manual-save' : 'generate',
		note: typeof source.note === 'string' ? source.note : '',
		code_snapshot: typeof source.code_snapshot === 'string' ? source.code_snapshot : '',
		created_at: typeof source.created_at === 'string' ? source.created_at : now,
		updated_at: typeof source.updated_at === 'string' ? source.updated_at : now,
		version_index: typeof source.version_index === 'number' ? source.version_index : undefined
	}
}

function normalizeTaskVersionList(taskId: number, payload: unknown): TaskVersionList {
	const candidate = Array.isArray(payload)
		? payload
		: payload && typeof payload === 'object' && Array.isArray((payload as { items?: unknown[] }).items)
			? (payload as { items: unknown[] }).items
			: []

	return candidate.map((item) => normalizeTaskVersionRecord(taskId, item))
}

function buildMockVersionRecord(taskId: number, payload: SaveTaskVersionPayload): TaskVersionRecord {
	mockVersionSeed += 1
	const now = new Date().toISOString()

	return {
		version_id: mockVersionSeed,
		task_id: taskId,
		source: payload.source,
		note: payload.note,
		code_snapshot: payload.code,
		created_at: now,
		updated_at: now
	}
}

function upsertMockVersion(record: TaskVersionRecord) {
	const list = mockVersionStore[record.task_id] ?? []
	const existedIndex = list.findIndex((item) => item.version_id === record.version_id)
	if (existedIndex >= 0) {
		list.splice(existedIndex, 1, record)
	} else {
		list.unshift(record)
	}
	mockVersionStore[record.task_id] = list
}

function getMockVersionList(taskId: number): TaskVersionList {
	return [...(mockVersionStore[taskId] ?? [])].sort((a, b) => {
		return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
	})
}

function getMockVersionDetail(taskId: number, versionId: number): TaskVersionRecord | null {
	const list = mockVersionStore[taskId] ?? []
	const matched = list.find((item) => item.version_id === versionId)
	return matched ? { ...matched } : null
}

export async function createTaskVersionApi(
	taskId: number,
	payload: SaveTaskVersionPayload
): Promise<TaskVersionRecord> {
	try {
		const response = await request.post(`/tasks/${taskId}/versions`, payload)
		const result = normalizeTaskVersionRecord(taskId, unwrapApiEnvelope<TaskVersionRecord>(response.data))
		upsertMockVersion(result)
		return result
	} catch {
		const mockRecord = buildMockVersionRecord(taskId, payload)
		upsertMockVersion(mockRecord)
		return mockRecord
	}
}

export async function fetchTaskVersionsApi(taskId: number): Promise<TaskVersionList> {
	try {
		const response = await request.get(`/tasks/${taskId}/versions`)
		const result = normalizeTaskVersionList(taskId, unwrapApiEnvelope<unknown>(response.data))
		if (Array.isArray(result) && result.length > 0) {
			for (const item of result) {
				upsertMockVersion(item)
			}
		}
		return result
	} catch {
		return getMockVersionList(taskId)
	}
}

export async function fetchTaskVersionDetailApi(taskId: number, versionId: number): Promise<TaskVersionRecord> {
	try {
		const response = await request.get(`/tasks/${taskId}/versions/${versionId}`)
		const result = normalizeTaskVersionRecord(taskId, unwrapApiEnvelope<TaskVersionRecord>(response.data))
		upsertMockVersion(result)
		return result
	} catch {
		const cached = getMockVersionDetail(taskId, versionId)
		if (cached) {
			return cached
		}
		throw new Error('版本详情不存在或暂不可用')
	}
}
