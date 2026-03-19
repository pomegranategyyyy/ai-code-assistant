export type TestingStatus = 'idle' | 'running' | 'failed' | 'completed'
export type AnalysisStatus = 'idle' | 'running' | 'failed' | 'completed'
export type TestCaseStatus = 'passed' | 'failed' | 'skipped'

export interface RunTaskTestPayload {
	language: string
	code: string
	version_id: number | null
}

export interface GenerateTestCasesPayload {
	language?: string
	requirement_text?: string
	code?: string
}

export interface TestCaseResult {
	name: string
	status: TestCaseStatus
	message: string
}

export interface TestingAnalysisResult {
	black_box_status: AnalysisStatus
	white_box_status: AnalysisStatus
	coverage: number
	complexity: 'low' | 'medium' | 'high'
	risk_level: 'low' | 'medium' | 'high'
	suggestion_count: number
	summary: string
	suggestions: string[]
	risk_points: number
	improvements: string[]
}

export interface TaskTestingResult {
	task_id: number
	status: TestingStatus
	total: number
	passed: number
	failed: number
	pass_rate: number
	duration_ms: number
	duration?: number
	generated_cases: number
	analysis_status: AnalysisStatus
	cases: TestCaseResult[]
	analysis: TestingAnalysisResult
	updated_at: string
}

export interface GenerateTestCasesResult {
	task_id: number
	status: 'completed' | 'failed'
	generated_cases: number
	message: string
	updated_at: string
}

export interface TestingApiEnvelope<T> {
	code: number
	message: string
	data: T
}
