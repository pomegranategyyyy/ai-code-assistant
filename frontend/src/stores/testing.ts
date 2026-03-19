import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { fetchTaskTestingResultApi, generateTaskTestCasesApi, runTaskTestApi } from '@/api/testing'
import { downloadTaskReportApi, triggerReportDownload as triggerReportDownloadInBrowser } from '@/api/report'
import { useTaskStore } from '@/stores/task'
import { useWorkspaceStore } from '@/stores/workspace'
import type {
	GenerateTestCasesPayload,
	GenerateTestCasesResult,
	RunTaskTestPayload,
	TaskTestingResult,
	TestingStatus
} from '@/types/testing'

interface GeneratedCaseState {
	status: 'idle' | 'ready' | 'failed'
	generated_cases: number
	message: string
	updated_at: string | null
}

const DEFAULT_GENERATED_CASE_STATE: GeneratedCaseState = {
	status: 'idle',
	generated_cases: 0,
	message: '尚未生成测试用例',
	updated_at: null
}

export const useTestingStore = defineStore('testing', () => {
	const testing = ref(false)
	const testingTaskId = ref<number | null>(null)
	const generatingCases = ref(false)
	const generatingTaskId = ref<number | null>(null)

	const testError = ref('')
	const generateCaseError = ref('')
	const reportHint = ref('')
	const exportingReport = ref(false)
	const exportingTaskId = ref<number | null>(null)

	const taskTestResultMap = ref<Record<number, TaskTestingResult>>({})
	const taskGeneratedCaseMap = ref<Record<number, GeneratedCaseState>>({})
	let reportHintTimer: ReturnType<typeof setTimeout> | null = null

	const taskStore = useTaskStore()
	const workspaceStore = useWorkspaceStore()

	const lastTestResult = computed<TaskTestingResult | null>(() => {
		const taskId = taskStore.currentTaskId
		if (taskId == null) {
			return null
		}
		return taskTestResultMap.value[taskId] ?? null
	})

	function clearTestError() {
		testError.value = ''
	}

	function clearGenerateCaseError() {
		generateCaseError.value = ''
	}

	function clearReportHint() {
		reportHint.value = ''
		if (reportHintTimer != null) {
			clearTimeout(reportHintTimer)
			reportHintTimer = null
		}
	}

	function clearAllActionHints() {
		clearTestError()
		clearGenerateCaseError()
		clearReportHint()
	}

	function getTaskResult(taskId: number | null): TaskTestingResult | null {
		if (taskId == null) {
			return null
		}
		return taskTestResultMap.value[taskId] ?? null
	}

	function getGeneratedCaseState(taskId: number | null): GeneratedCaseState {
		if (taskId == null) {
			return DEFAULT_GENERATED_CASE_STATE
		}
		return taskGeneratedCaseMap.value[taskId] ?? DEFAULT_GENERATED_CASE_STATE
	}

	function setGeneratedCaseState(taskId: number, state: GeneratedCaseState) {
		taskGeneratedCaseMap.value = {
			...taskGeneratedCaseMap.value,
			[taskId]: state
		}
	}

	function upsertTaskResult(taskId: number, result: TaskTestingResult) {
		taskTestResultMap.value = {
			...taskTestResultMap.value,
			[taskId]: result
		}
	}

	async function loadTaskTestingResult(taskId: number): Promise<TaskTestingResult | null> {
		if (taskId <= 0) {
			return null
		}

		try {
			const result = await fetchTaskTestingResultApi(taskId)
			upsertTaskResult(taskId, result)

			if (result.generated_cases > 0) {
				setGeneratedCaseState(taskId, {
					status: 'ready',
					generated_cases: result.generated_cases,
					message: `已同步 ${result.generated_cases} 条测试用例。`,
					updated_at: result.updated_at
				})
			}

			return result
		} catch {
			return null
		}
	}

	async function generateTestCases(taskId: number, payload?: GenerateTestCasesPayload): Promise<GenerateTestCasesResult> {
		if (taskId <= 0) {
			throw new Error('请先选择任务后再生成测试用例。')
		}

		if (generatingCases.value) {
			throw new Error('正在生成测试用例，请稍候。')
		}

		generatingCases.value = true
		generatingTaskId.value = taskId
		clearAllActionHints()

		try {
			const mergedPayload: GenerateTestCasesPayload = {
				language: payload?.language ?? workspaceStore.language,
				requirement_text: payload?.requirement_text ?? workspaceStore.requirementText,
				code: payload?.code ?? workspaceStore.editingCode
			}

			const result = await generateTaskTestCasesApi(taskId, mergedPayload)
			setGeneratedCaseState(taskId, {
				status: result.status === 'completed' ? 'ready' : 'failed',
				generated_cases: result.generated_cases,
				message: result.message,
				updated_at: result.updated_at
			})
			return result
		} catch (error) {
			const message = error instanceof Error ? error.message : '生成测试用例失败'
			generateCaseError.value = message
			setGeneratedCaseState(taskId, {
				status: 'failed',
				generated_cases: 0,
				message,
				updated_at: new Date().toISOString()
			})
			throw error
		} finally {
			generatingCases.value = false
			generatingTaskId.value = null
		}
	}

	async function runTests(taskId: number, payload?: Partial<RunTaskTestPayload>): Promise<TaskTestingResult> {
		if (taskId <= 0) {
			throw new Error('请先选择任务后再执行测试。')
		}

		if (testing.value) {
			throw new Error('测试执行中，请稍候。')
		}

		testing.value = true
		testingTaskId.value = taskId
		clearAllActionHints()

		const requestPayload: RunTaskTestPayload = {
			language: payload?.language ?? workspaceStore.language,
			code: payload?.code ?? workspaceStore.editingCode,
			version_id: payload?.version_id ?? workspaceStore.lastSavedVersionId
		}

		if (!requestPayload.code.trim()) {
			throw new Error('当前代码为空，请先生成或输入代码后再执行测试。')
		}

		try {
			const result = await runTaskTestApi(taskId, requestPayload)
			upsertTaskResult(taskId, result)

			const previousCaseState = getGeneratedCaseState(taskId)
			if (result.generated_cases > 0) {
				setGeneratedCaseState(taskId, {
					status: 'ready',
					generated_cases: result.generated_cases,
					message:
						previousCaseState.status === 'ready'
							? previousCaseState.message
							: `已为当前任务准备 ${result.generated_cases} 条测试用例。`,
					updated_at: result.updated_at
				})
			}

			return result
		} catch (error) {
			const message = error instanceof Error ? error.message : '测试执行失败'
			testError.value = message
			throw error
		} finally {
			testing.value = false
			testingTaskId.value = null
		}
	}

	function getTaskTestingStatus(taskId: number | null): TestingStatus {
		if (taskId == null) {
			return 'idle'
		}
		if (testing.value && testingTaskId.value === taskId) {
			return 'running'
		}
		const result = taskTestResultMap.value[taskId]
		if (!result) {
			return 'idle'
		}
		return result.status
	}

	function canExportReport(taskId: number | null): boolean {
		const result = getTaskResult(taskId)
		if (!result) {
			return false
		}
		return result.total > 0 || result.generated_cases > 0
	}

	async function triggerReportDownload(taskId: number | null): Promise<string> {
		if (exportingReport.value) {
			return '报告下载中，请稍候。'
		}

		clearReportHint()
		if (!canExportReport(taskId)) {
			reportHint.value = '当前暂无可导出的测试结果。'
			reportHintTimer = setTimeout(() => {
				reportHint.value = ''
				reportHintTimer = null
			}, 2000)
			return reportHint.value
		}

		if (taskId == null) {
			reportHint.value = '请先选择任务后再下载报告。'
			return reportHint.value
		}

		exportingReport.value = true
		exportingTaskId.value = taskId

		try {
			const result = await downloadTaskReportApi(taskId)
			triggerReportDownloadInBrowser(result)
			reportHint.value = '报告下载已开始。'
			reportHintTimer = setTimeout(() => {
				reportHint.value = ''
				reportHintTimer = null
			}, 1500)
			return reportHint.value
		} catch (error) {
			const message = error instanceof Error ? error.message : '报告下载失败'
			reportHint.value = `报告下载失败：${message}`
			reportHintTimer = setTimeout(() => {
				reportHint.value = ''
				reportHintTimer = null
			}, 2500)
			return reportHint.value
		} finally {
			exportingReport.value = false
			exportingTaskId.value = null
		}
	}

	return {
		testing,
		testingTaskId,
		generatingCases,
		generatingTaskId,
		testError,
		generateCaseError,
		reportHint,
		exportingReport,
		exportingTaskId,
		lastTestResult,
		taskTestResultMap,
		taskGeneratedCaseMap,
		runTests,
		loadTaskTestingResult,
		generateTestCases,
		clearTestError,
		clearGenerateCaseError,
		clearReportHint,
		clearAllActionHints,
		getTaskResult,
		getGeneratedCaseState,
		getTaskTestingStatus,
		canExportReport,
		triggerReportDownload
	}
})
