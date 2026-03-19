export interface TaskListItem {
	id: number
	title: string
	language: string
	model_provider: string
	status: string
	updated_at: string
}

export interface TaskDetail {
	id: number
	title: string
	requirement_text: string
	language: string
	model_provider: string
	model_name: string
	status: string
	latest_version_id: number | null
	created_at: string
	updated_at: string
	latest_code: string
	latest_output: string
}

export interface CreateTaskPayload {
	title: string
	requirement_text: string
	language: string
	model_provider: string
	model_name: string
}

export interface ApiEnvelope<T> {
	code: number
	message: string
	data: T
}

/** 版本元数据最小占位（模块六正式接入时扩展） */
export interface TaskVersionSummary {
	id: number
	task_id: number
	created_at: string
	/** 版本来源：generate = 代码生成，manual-save = 手动保存 */
	source: 'generate' | 'manual-save'
	note?: string
	code_snapshot?: string
	/** 任务内版本序号，用于 UI 显示（v1/v2/v3） */
	display_version_number: number
}
