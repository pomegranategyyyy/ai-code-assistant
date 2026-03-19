export type ExecutionStatus = 'idle' | 'running' | 'success' | 'failed'

export interface ExecuteCodePayload {
	language: string
	code: string
}

export interface ExecutionResult {
	execution_id: number
	task_id: number
	status: 'success' | 'failed'
	stdout: string
	stderr: string
	exit_code: number
	duration_ms: number
	duration?: number
	updated_at: string
}

export interface ExecutionApiEnvelope {
	code: number
	message: string
	data: ExecutionResult
}
