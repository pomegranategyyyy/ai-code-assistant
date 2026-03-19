export type VersionSource = 'generate' | 'manual-save'

export interface SaveTaskVersionPayload {
	code: string
	source: 'manual-save'
	note: string
}

export interface TaskVersionRecord {
	version_id: number
	task_id: number
	source: VersionSource
	note: string
	code_snapshot: string
	created_at: string
	updated_at: string
	/** 可选：后端若提供任务内版本序号，可直接透传 */
	version_index?: number
}

export type TaskVersionList = TaskVersionRecord[]

export interface VersionApiEnvelope<T> {
	code: number
	message: string
	data: T
}
