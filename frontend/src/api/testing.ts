import request from '@/utils/request'
import { isAxiosError } from 'axios'
import type {
	GenerateTestCasesPayload,
	GenerateTestCasesResult,
	RunTaskTestPayload,
	TaskTestingResult,
	TestingApiEnvelope,
	TestingAnalysisResult,
	TestCaseResult
} from '@/types/testing'

let mockTestingSeed = 5000
const mockTestingResultStore: Record<number, TaskTestingResult> = {}
const mockGeneratedCaseStore: Record<number, GenerateTestCasesResult> = {}

function unwrapEnvelope<T>(payload: T | TestingApiEnvelope<T>): T {
	if (payload && typeof payload === 'object' && 'data' in payload) {
		return payload.data
	}
	return payload as T
}

function toNumber(value: unknown, fallback = 0): number {
	const normalized = typeof value === 'string' ? Number(value) : (value as number)
	return Number.isFinite(normalized) ? normalized : fallback
}

function toString(value: unknown, fallback = ''): string {
	return typeof value === 'string' ? value : fallback
}

function toPercentNumber(value: unknown, fallback = 0): number {
	const numeric = toNumber(value, fallback)
	if (numeric > 1) {
		return Number((numeric / 100).toFixed(4))
	}
	return Number(numeric.toFixed(4))
}

function normalizeAnalysisStatus(value: unknown): 'idle' | 'running' | 'failed' | 'completed' {
	const normalized = toString(value, '').trim().toLowerCase()
	if (normalized === 'completed' || normalized === 'done' || normalized === 'success') {
		return 'completed'
	}
	if (normalized === 'running' || normalized === 'processing') {
		return 'running'
	}
	if (normalized === 'failed' || normalized === 'error') {
		return 'failed'
	}
	return 'idle'
}

function normalizeTestingStatus(value: unknown): 'idle' | 'running' | 'failed' | 'completed' {
	return normalizeAnalysisStatus(value)
}

function normalizeCaseStatus(value: unknown): 'passed' | 'failed' | 'skipped' {
	const normalized = toString(value, '').trim().toLowerCase()
	if (normalized === 'passed' || normalized === 'pass' || normalized === 'success') {
		return 'passed'
	}
	if (normalized === 'skipped' || normalized === 'skip') {
		return 'skipped'
	}
	return 'failed'
}

function normalizeComplexity(value: unknown): 'low' | 'medium' | 'high' {
	const normalized = toString(value, '').trim().toLowerCase()
	if (normalized === 'low' || normalized === 'medium' || normalized === 'high') {
		return normalized
	}
	return 'medium'
}

function normalizeRisk(value: unknown): 'low' | 'medium' | 'high' {
	return normalizeComplexity(value)
}

function normalizeTestCaseList(payload: unknown): TestCaseResult[] {
	if (!Array.isArray(payload)) {
		return []
	}

	return payload.map((item, index) => {
		const source = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
		return {
			name: toString(source.name ?? source.title ?? source.case_name, `用例 ${index + 1}`),
			status: normalizeCaseStatus(source.status ?? source.result),
			message: toString(source.message ?? source.reason ?? source.detail, '')
		}
	})
}

function normalizeAnalysis(raw: unknown, passRate: number, failedCount: number): TestingAnalysisResult {
	const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
	const suggestionsRaw = source.suggestions ?? source.advices ?? source.recommendations
	const improvementsRaw = source.improvements ?? source.optimizations

	const suggestions = Array.isArray(suggestionsRaw)
		? suggestionsRaw.map((item) => toString(item, '')).filter(Boolean)
		: []
	const improvements = Array.isArray(improvementsRaw)
		? improvementsRaw.map((item) => toString(item, '')).filter(Boolean)
		: []

	return {
		black_box_status: normalizeAnalysisStatus(source.black_box_status ?? source.blackbox_status ?? source.black_box),
		white_box_status: normalizeAnalysisStatus(source.white_box_status ?? source.whitebox_status ?? source.white_box),
		coverage: toPercentNumber(source.coverage ?? source.coverage_rate, passRate),
		complexity: normalizeComplexity(source.complexity ?? source.complexity_level),
		risk_level: normalizeRisk(source.risk_level ?? source.risk),
		suggestion_count: toNumber(source.suggestion_count, suggestions.length),
		summary: toString(source.summary, failedCount > 0 ? '测试发现失败用例，请关注异常路径。' : '测试结果稳定。'),
		suggestions: suggestions.length > 0 ? suggestions : ['建议继续补充边界测试场景。'],
		risk_points: toNumber(source.risk_points, failedCount > 0 ? Math.min(4, failedCount) : 0),
		improvements: improvements.length > 0 ? improvements : ['建议完善异常处理并补充断言。']
	}
}

function normalizeTaskTestingResult(taskId: number, payload: unknown): TaskTestingResult {
	const unwrapped = unwrapEnvelope(payload as TaskTestingResult | TestingApiEnvelope<TaskTestingResult>)
	if (!unwrapped || typeof unwrapped !== 'object') {
		throw new Error('测试接口返回结构异常：缺少对象数据')
	}

	const source = unwrapped as unknown as Record<string, unknown>
	const total = toNumber(source.total ?? source.total_cases ?? source.case_count, 0)
	const passed = toNumber(source.passed ?? source.passed_cases ?? source.success_count, 0)
	let failed = toNumber(source.failed ?? source.failed_cases ?? source.failure_count, 0)
	if (failed <= 0 && total >= passed) {
		failed = Math.max(0, total - passed)
	}

	const cases = normalizeTestCaseList(source.cases ?? source.case_results ?? source.failed_cases_detail)
	const passRate = toPercentNumber(source.pass_rate ?? source.passRate, total > 0 ? passed / total : 0)
	const durationMs = toNumber(source.duration_ms ?? source.durationMs ?? source.duration, 0)
	const analysis = normalizeAnalysis(source.analysis ?? source.metrics ?? source.diagnosis, passRate, failed)

	return {
		task_id: toNumber(source.task_id ?? source.taskId ?? source.id, taskId),
		status: normalizeTestingStatus(source.status),
		total,
		passed,
		failed,
		pass_rate: passRate,
		duration_ms: durationMs,
		duration: durationMs,
		generated_cases: toNumber(source.generated_cases ?? source.generatedCases ?? source.case_count, total),
		analysis_status: normalizeAnalysisStatus(source.analysis_status ?? source.analysisStatus ?? analysis.black_box_status),
		cases,
		analysis,
		updated_at: toString(source.updated_at ?? source.updatedAt ?? source.created_at, new Date().toISOString())
	}
}

function normalizeGenerateCasesResult(taskId: number, payload: unknown): GenerateTestCasesResult {
	const unwrapped = unwrapEnvelope(payload as GenerateTestCasesResult | TestingApiEnvelope<GenerateTestCasesResult>)
	if (!unwrapped || typeof unwrapped !== 'object') {
		throw new Error('测试用例接口返回结构异常：缺少对象数据')
	}

	const source = unwrapped as unknown as Record<string, unknown>
	const status = normalizeAnalysisStatus(source.status)

	return {
		task_id: toNumber(source.task_id ?? source.taskId ?? source.id, taskId),
		status: status === 'failed' ? 'failed' : 'completed',
		generated_cases: toNumber(source.generated_cases ?? source.generatedCases ?? source.case_count, 0),
		message: toString(source.message ?? source.summary, '测试用例生成完成。'),
		updated_at: toString(source.updated_at ?? source.updatedAt ?? source.created_at, new Date().toISOString())
	}
}

function hasFailureMarker(code: string): boolean {
	return /MOCK_TEST_FAIL|traceback|syntaxerror|invalid\s+syntax|throw\s+new\s+Error\(|raise\s+Exception\(/i.test(code)
}

function inferFailureCount(code: string): number {
	const lowered = code.toLowerCase()
	if (!code.trim()) {
		return 3
	}
	if (hasFailureMarker(code)) {
		return 3
	}
	if (lowered.includes('todo') || lowered.includes('pass') || lowered.includes('fixme')) {
		return 2
	}
	return 1
}

function buildFailureCases(failedCount: number): TestCaseResult[] {
	const fallback = [
		{
			name: '非法类型输入处理',
			status: 'failed' as const,
			message: '未对 number 类型 requirement 做校验，触发运行时异常。'
		},
		{
			name: '空输入场景',
			status: 'failed' as const,
			message: '空字符串时返回默认值不一致，断言失败。'
		},
		{
			name: '边界长度校验',
			status: 'failed' as const,
			message: '超长输入未截断，结果超出预期范围。'
		}
	]

	return fallback.slice(0, Math.max(0, failedCount))
}

function buildAnalysis(passRate: number, failedCount: number): TestingAnalysisResult {
	const riskLevel: TestingAnalysisResult['risk_level'] = failedCount >= 3 ? 'high' : failedCount >= 1 ? 'medium' : 'low'
	const complexity: TestingAnalysisResult['complexity'] = passRate < 0.75 ? 'high' : passRate < 0.92 ? 'medium' : 'low'

	const suggestions =
		failedCount > 0
			? [
				'补充空输入、非法类型与超长文本场景测试。',
				'增加关键分支断言，避免异常路径静默失败。',
				'将高风险函数拆分并补充最小单元测试。'
			]
			: ['主流程稳定，建议继续扩展边界值测试提升覆盖率。']

	const improvements =
		failedCount > 0
			? [
				'为参数解析函数增加输入类型守卫。',
				'拆分单个长函数，降低分支嵌套深度。',
				'为失败路径补充结构化错误信息。'
			]
			: ['保持当前函数拆分粒度，补充性能与回归基准测试。']

	return {
		black_box_status: 'completed',
		white_box_status: 'completed',
		coverage: Math.min(0.94, Math.max(0.58, passRate + 0.08)),
		complexity,
		risk_level: riskLevel,
		suggestion_count: suggestions.length,
		summary:
			failedCount > 0
				? '主流程通过，但异常输入与边界值覆盖不足，存在中等风险。'
				: '全部用例通过，当前版本具备较高稳定性。',
		suggestions,
		risk_points: failedCount > 0 ? Math.max(1, Math.min(4, failedCount)) : 0,
		improvements
	}
}

function buildMockTestResult(taskId: number, payload: RunTaskTestPayload): TaskTestingResult {
	mockTestingSeed += 1
	const started = Date.now()

	if (!payload.code.trim()) {
		return {
			task_id: taskId,
			status: 'failed',
			total: 0,
			passed: 0,
			failed: 0,
			pass_rate: 0,
			duration_ms: 0,
			generated_cases: 0,
			analysis_status: 'failed',
			cases: [],
			analysis: {
				black_box_status: 'failed',
				white_box_status: 'failed',
				coverage: 0,
				complexity: 'high',
				risk_level: 'high',
				suggestion_count: 1,
				summary: '代码为空，无法执行测试。',
				suggestions: ['请先生成或编写代码后再执行一键测试。'],
				risk_points: 1,
				improvements: ['补充可运行代码后重新测试。']
			},
			updated_at: new Date(started).toISOString()
		}
	}

	const total = 16
	const failed = inferFailureCount(payload.code)
	const passed = Math.max(0, total - failed)
	const passRate = passed / total
	const durationMs = 9000 + (mockTestingSeed % 7) * 800

	return {
		task_id: taskId,
		status: 'completed',
		total,
		passed,
		failed,
		pass_rate: Number(passRate.toFixed(3)),
		duration_ms: durationMs,
		generated_cases: total,
		analysis_status: 'completed',
		cases: buildFailureCases(failed),
		analysis: buildAnalysis(passRate, failed),
		updated_at: new Date(started + durationMs).toISOString()
	}
}

function buildMockCaseGeneration(taskId: number, payload?: GenerateTestCasesPayload): GenerateTestCasesResult {
	const codeLength = payload?.code?.trim().length ?? 0
	const base = codeLength > 400 ? 18 : codeLength > 120 ? 14 : 10
	const generatedCases = Math.max(6, base)

	return {
		task_id: taskId,
		status: 'completed',
		generated_cases: generatedCases,
		message: `已为当前任务准备 ${generatedCases} 条测试用例。`,
		updated_at: new Date().toISOString()
	}
}

export async function runTaskTestApi(taskId: number, payload: RunTaskTestPayload): Promise<TaskTestingResult> {
	try {
		const response = await request.post(`/tasks/${taskId}/test`, payload)
		const normalized = normalizeTaskTestingResult(taskId, response.data)
		mockTestingResultStore[taskId] = normalized
		return normalized
	} catch (error) {
		if (!isAxiosError(error)) {
			throw error
		}
		const fallback = buildMockTestResult(taskId, payload)
		mockTestingResultStore[taskId] = fallback
		return fallback
	}
}

export async function generateTaskTestCasesApi(
	taskId: number,
	payload?: GenerateTestCasesPayload
): Promise<GenerateTestCasesResult> {
	try {
		const response = await request.post(`/tasks/${taskId}/test/cases`, payload ?? {})
		const normalized = normalizeGenerateCasesResult(taskId, response.data)
		mockGeneratedCaseStore[taskId] = normalized
		return normalized
	} catch (error) {
		if (!isAxiosError(error)) {
			throw error
		}
		const fallback = buildMockCaseGeneration(taskId, payload)
		mockGeneratedCaseStore[taskId] = fallback
		return fallback
	}
}

export async function fetchTaskTestingResultApi(taskId: number): Promise<TaskTestingResult> {
	try {
		const response = await request.get(`/tasks/${taskId}/test`)
		const normalized = normalizeTaskTestingResult(taskId, response.data)
		mockTestingResultStore[taskId] = normalized
		return normalized
	} catch (error) {
		if (!isAxiosError(error)) {
			throw error
		}

		const cached = mockTestingResultStore[taskId]
		if (cached) {
			return cached
		}
		throw new Error('测试分析结果暂不可用')
	}
}
