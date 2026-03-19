import request from '@/utils/request'
import { isAxiosError } from 'axios'
import type { ExecuteCodePayload, ExecutionApiEnvelope, ExecutionResult } from '@/types/execution'

let executionSeed = 300

function isExecutionEnvelope(payload: unknown): payload is ExecutionApiEnvelope {
	return !!payload && typeof payload === 'object' && 'data' in payload
}

function toNumber(value: unknown, fallback = 0): number {
	const normalized = typeof value === 'string' ? Number(value) : (value as number)
	return Number.isFinite(normalized) ? normalized : fallback
}

function toString(value: unknown, fallback = ''): string {
	return typeof value === 'string' ? value : fallback
}

function normalizeExecutionStatus(value: unknown): 'success' | 'failed' {
	const normalized = toString(value, '').trim().toLowerCase()
	if (normalized === 'success' || normalized === 'completed' || normalized === 'ok' || normalized === 'passed') {
		return 'success'
	}
	if (normalized === 'failed' || normalized === 'error' || normalized === 'timeout' || normalized === 'timed_out') {
		return 'failed'
	}
	return 'failed'
}

function normalizeExecutionResult(taskId: number, payload: unknown): ExecutionResult {
	const now = new Date().toISOString()
	const raw = isExecutionEnvelope(payload) ? payload.data : payload
	if (!raw || typeof raw !== 'object') {
		throw new Error('运行接口返回结构异常：缺少对象数据')
	}

	const source = raw as Record<string, unknown>
	const durationMs = toNumber(source.duration_ms ?? source.durationMs ?? source.duration, 0)

	return {
		execution_id: toNumber(source.execution_id ?? source.executionId ?? source.id ?? Date.now(), Date.now()),
		task_id: toNumber(source.task_id ?? source.taskId ?? source.id, taskId),
		status: normalizeExecutionStatus(source.status),
		stdout: toString(source.stdout, ''),
		stderr: toString(source.stderr, ''),
		exit_code: toNumber(source.exit_code ?? source.exitCode, source.status === 'success' ? 0 : 1),
		duration_ms: durationMs,
		duration: durationMs,
		updated_at: toString(source.updated_at ?? source.updatedAt ?? source.created_at, now)
	}
}

function buildSuccessStdout(language: string): string {
	const normalized = language.trim().toLowerCase()
	if (normalized === 'python') {
		return 'Mock: Python code executed successfully.\n'
	}
	if (normalized === 'javascript') {
		return 'Mock: JavaScript code executed successfully.\n'
	}
	if (normalized === 'java') {
		return 'Mock: Java code executed successfully.\n'
	}
	return 'Mock: Code executed successfully.\n'
}

function detectFailure(code: string): string {
	const trimmed = code.trim()
	if (!trimmed) {
		return 'Code is empty.'
	}
	if (/invalid\s+syntax|syntaxerror|traceback/i.test(trimmed)) {
		return 'SyntaxError: invalid syntax'
	}
	if (/throw\s+new\s+Error\(|raise\s+Exception\(|raise\s+ValueError\(/i.test(trimmed)) {
		return 'RuntimeError: execution aborted by mock engine'
	}
	if (/MOCK_EXEC_FAIL/i.test(trimmed)) {
		return 'MockError: forced failure by marker MOCK_EXEC_FAIL'
	}
	return ''
}

function buildMockExecutionResult(taskId: number, payload: ExecuteCodePayload): ExecutionResult {
	executionSeed += 1
	const startedAt = Date.now()
	const failureReason = detectFailure(payload.code)
	const duration = Math.max(8, Math.min(220, Math.floor(Math.random() * 140) + 12))

	if (failureReason) {
		return {
			execution_id: executionSeed,
			task_id: taskId,
			status: 'failed',
			stdout: '',
			stderr: failureReason,
			exit_code: 1,
			duration_ms: duration,
			updated_at: new Date(startedAt + duration).toISOString()
		}
	}

	return {
		execution_id: executionSeed,
		task_id: taskId,
		status: 'success',
		stdout: buildSuccessStdout(payload.language),
		stderr: '',
		exit_code: 0,
		duration_ms: duration,
		updated_at: new Date(startedAt + duration).toISOString()
	}
}

export async function executeTaskCodeApi(taskId: number, payload: ExecuteCodePayload): Promise<ExecutionResult> {
	try {
		const response = await request.post(`/tasks/${taskId}/execute`, payload)
		return normalizeExecutionResult(taskId, response.data)
	} catch (error) {
		if (!isAxiosError(error)) {
			throw error
		}
		return buildMockExecutionResult(taskId, payload)
	}
}
