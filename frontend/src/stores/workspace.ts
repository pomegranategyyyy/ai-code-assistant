import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { GenerationResult } from '@/types/generation'
import type { ExecutionResult, ExecutionStatus } from '@/types/execution'
import type { TaskDetail } from '@/types/task'

export const useWorkspaceStore = defineStore('workspace', () => {
	const currentTaskId = ref<number | null>(null)
	const currentVersionId = ref<number | null>(null)
	const requirementText = ref('')
	const language = ref('Python')
	const modelProvider = ref('qwen')
	const modelName = ref('qwen-plus')

	// ---------- 编辑态 / 持久态分离 ----------

	/** Monaco 当前正在编辑的代码草稿（直接绑定编辑器 v-model） */
	const editingCode = ref('// 代码内容将在选择任务后同步显示\n')

	/** 最近一次已持久化（后端保存或加载）的代码快照 */
	const lastSavedCode = ref('// 代码内容将在选择任务后同步显示\n')

	/** 最近一次保存对应的版本 ID（null 表示尚未手动保存，或版本未知） */
	const lastSavedVersionId = ref<number | null>(null)

	/** 最近一次保存时间（ISO 字符串），用于 UI 展示 */
	const lastSavedAt = ref<string | null>(null)

	/** 历史版本预览中的版本 ID（null 表示当前不在历史预览） */
	const previewVersionId = ref<number | null>(null)

	/** 历史版本预览中的代码快照 */
	const previewCode = ref<string | null>(null)

	/**
	 * 当前编辑内容是否与已保存内容不同。
	 * 由 computed 自动维护，不需要组件手动计算。
	 */
	const isDirty = computed(() => editingCode.value !== lastSavedCode.value)

	/**
	 * 业务语义：当前结果是否仍需要用户执行一次“手动保存”。
	 * 生成后即使不 dirty，也应可保存。
	 */
	const generatedNeedsSave = ref(false)
	const needsSave = computed(() => generatedNeedsSave.value || isDirty.value)

	/** 是否处于历史版本预览（只读）状态 */
	const isViewingHistoryVersion = computed(() => previewVersionId.value != null)

	/** 编辑区当前语义提示：历史预览 / 草稿未保存 / 最新草稿 */
	const editingModeHint = computed(() => {
		if (isViewingHistoryVersion.value) {
			return '当前查看历史版本快照（只读，不可运行，不可保存）'
		}
		if (needsSave.value) {
			return '当前草稿有未保存改动'
		}
		return '当前为最新版本草稿编辑态'
	})

	// ---------- 输出相关 ----------

	const outputContent = ref('运行输出将在选择任务后同步显示。')
	const outputStatus = ref<ExecutionStatus>('idle')
	const outputStdout = ref('')
	const outputStderr = ref('')
	const outputExitCode = ref<number | null>(null)
	const outputDurationMs = ref<number | null>(null)

	function buildOutputSummary(result: ExecutionResult): string {
		const lines = [
			`status: ${result.status}`,
			`exit_code: ${result.exit_code}`,
			`duration_ms: ${result.duration_ms}`,
			''
		]

		if (result.stdout.trim()) {
			lines.push('stdout:')
			lines.push(result.stdout)
		}

		if (result.stderr.trim()) {
			if (result.stdout.trim()) {
				lines.push('')
			}
			lines.push('stderr:')
			lines.push(result.stderr)
		}

		if (!result.stdout.trim() && !result.stderr.trim()) {
			lines.push('本次运行未产生输出。')
		}

		return lines.join('\n').trim()
	}

	function setRequirementText(value: string) {
		requirementText.value = value
	}

	function setLanguage(value: string) {
		language.value = value
	}

	function setModelProvider(value: string) {
		modelProvider.value = value
	}

	function setModelName(value: string) {
		modelName.value = value
	}

	/**
	 * 从服务端加载任务详情时同步工作区。
	 * 编辑态与持久态同步为相同值 => isDirty = false。
	 */
	function syncFromTaskDetail(taskDetail: TaskDetail) {
		currentTaskId.value = taskDetail.id
		currentVersionId.value = taskDetail.latest_version_id
		previewVersionId.value = null
		previewCode.value = null
		requirementText.value = taskDetail.requirement_text
		language.value = taskDetail.language
		modelProvider.value = taskDetail.model_provider
		modelName.value = taskDetail.model_name

		const code = taskDetail.latest_code || '// 当前任务暂无代码内容\n'
		editingCode.value = code
		lastSavedCode.value = code
		lastSavedVersionId.value = taskDetail.latest_version_id
		lastSavedAt.value = taskDetail.updated_at
		generatedNeedsSave.value = false

		outputContent.value = taskDetail.latest_output || '当前任务暂无运行输出。'
		outputStatus.value = 'idle'
		// latest_output 仅作为汇总展示文本，不映射为结构化 stdout
		outputStdout.value = ''
		outputStderr.value = ''
		outputExitCode.value = null
		outputDurationMs.value = null
	}

	/**
	 * 代码生成成功后更新工作区草稿。
	 * 生成结果只更新 editingCode（草稿），不覆盖 lastSavedCode / lastSavedVersionId 等持久态字段。
	 * 持久态只在用户手动保存（markSaveSucceeded）时更新。
	 * 生成 = 更新草稿；保存 = 创建正式版本。
	 */
	function applyGenerationResult(result: GenerationResult) {
		currentTaskId.value = result.task_id
		previewVersionId.value = null
		previewCode.value = null
		// 不更新 currentVersionId / lastSavedCode / lastSavedVersionId / lastSavedAt
		// 生成不等于保存，持久态快照只在用户点击「保存任务」后更新
		const code = result.generated_code || '// 生成结果为空\n'
		editingCode.value = code
		generatedNeedsSave.value = true
	}

	/**
	 * 手动保存成功后调用，将持久态快照更新为当前编辑态，isDirty 归零。
	 */
	function markSaveSucceeded(versionId: number, savedAt: string) {
		previewVersionId.value = null
		previewCode.value = null
		lastSavedCode.value = editingCode.value
		lastSavedVersionId.value = versionId
		lastSavedAt.value = savedAt
		currentVersionId.value = versionId
		generatedNeedsSave.value = false
	}

	function enterHistoryVersionPreview(versionId: number, codeSnapshot: string) {
		previewVersionId.value = versionId
		previewCode.value = codeSnapshot
	}

	function exitHistoryVersionPreview() {
		previewVersionId.value = null
		previewCode.value = null
	}

	function applyExecutionRunning() {
		outputStatus.value = 'running'
		outputStdout.value = ''
		outputStderr.value = ''
		outputExitCode.value = null
		outputDurationMs.value = null
		outputContent.value = '代码运行中，请稍候...'
	}

	function applyExecutionResult(result: ExecutionResult) {
		outputStatus.value = result.status
		outputStdout.value = result.stdout
		outputStderr.value = result.stderr
		outputExitCode.value = result.exit_code
		outputDurationMs.value = result.duration_ms
		outputContent.value = buildOutputSummary(result)
	}

	function applyRunPrecheckError(message: string) {
		outputStatus.value = 'idle'
		outputStdout.value = ''
		outputStderr.value = ''
		outputExitCode.value = null
		outputDurationMs.value = null
		outputContent.value = message
	}

	function resetWorkspace() {
		currentTaskId.value = null
		currentVersionId.value = null
		previewVersionId.value = null
		previewCode.value = null
		requirementText.value = ''
		language.value = 'Python'
		modelProvider.value = 'qwen'
		modelName.value = 'qwen-plus'

		const defaultCode = '// 代码内容将在选择任务后同步显示\n'
		editingCode.value = defaultCode
		lastSavedCode.value = defaultCode
		lastSavedVersionId.value = null
		lastSavedAt.value = null
		generatedNeedsSave.value = false

		outputContent.value = '运行输出将在选择任务后同步显示。'
		outputStatus.value = 'idle'
		outputStdout.value = ''
		outputStderr.value = ''
		outputExitCode.value = null
		outputDurationMs.value = null
	}

	return {
		currentTaskId,
		currentVersionId,
		requirementText,
		language,
		modelProvider,
		modelName,
		editingCode,
		lastSavedCode,
		lastSavedVersionId,
		lastSavedAt,
		previewVersionId,
		previewCode,
		isDirty,
		needsSave,
		editingModeHint,
		isViewingHistoryVersion,
		outputContent,
		outputStatus,
		outputStdout,
		outputStderr,
		outputExitCode,
		outputDurationMs,
		setRequirementText,
		setLanguage,
		setModelProvider,
		setModelName,
		syncFromTaskDetail,
		applyGenerationResult,
		markSaveSucceeded,
		enterHistoryVersionPreview,
		exitHistoryVersionPreview,
		applyExecutionRunning,
		applyExecutionResult,
		applyRunPrecheckError,
		resetWorkspace
	}
})