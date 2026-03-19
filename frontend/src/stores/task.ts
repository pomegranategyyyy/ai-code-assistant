import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { createTaskApi, deleteTaskApi, fetchTaskDetailApi, fetchTaskListApi } from '@/api/task'
import { createTaskVersionApi, fetchTaskVersionDetailApi, fetchTaskVersionsApi } from '@/api/version'
import { useWorkspaceStore } from '@/stores/workspace'
import type { CreateTaskPayload, TaskDetail, TaskListItem, TaskVersionSummary } from '@/types/task'
import type { SaveTaskVersionPayload, TaskVersionRecord } from '@/types/version'

function toListItem(detail: TaskDetail): TaskListItem {
	return {
		id: detail.id,
		title: detail.title,
		language: detail.language,
		model_provider: detail.model_provider,
		status: detail.status,
		updated_at: detail.updated_at
	}
}

export const useTaskStore = defineStore('task', () => {
	const taskList = ref<TaskListItem[]>([])
	const taskListLoading = ref(false)
	const taskListError = ref('')
	const currentTaskId = ref<number | null>(null)
	const currentTaskDetail = ref<TaskDetail | null>(null)
	const currentTaskLoading = ref(false)
	const currentTaskError = ref('')
	const deletingTaskId = ref<number | null>(null)
	const savingVersion = ref(false)
	const saveVersionError = ref('')
	const versionListLoading = ref(false)
	const versionListError = ref('')
	const taskVersionMap = ref<Record<number, TaskVersionSummary[]>>({})

	// ---------- 版本元数据最小占位（模块六正式接入前只做状态占位） ----------

	/** 当前任务已加载的版本列表（模块六之前保持空数组，由生成/保存动作追加） */
	const versionList = ref<TaskVersionSummary[]>([])

	/** 后端确认的最新版本 ID（等同于 currentTaskDetail.latest_version_id，冗余提供便于模块六直接读取） */
	const currentVersionId = ref<number | null>(null)

	/** 当前版本历史面板中用户选中的版本 ID（模块六版本对比/回滚用，当前阶段默认与 currentVersionId 相同） */
	const selectedVersionId = ref<number | null>(null)

	const hasTasks = computed(() => taskList.value.length > 0)

	function parseTime(value: string): number {
		const timestamp = new Date(value).getTime()
		return Number.isNaN(timestamp) ? 0 : timestamp
	}

	function sortVersionSummariesDesc(list: TaskVersionSummary[]): TaskVersionSummary[] {
		return [...list].sort((a, b) => {
			const timeDiff = parseTime(b.created_at) - parseTime(a.created_at)
			if (timeDiff !== 0) {
				return timeDiff
			}

			const displayA = a.display_version_number || 0
			const displayB = b.display_version_number || 0
			const displayDiff = displayB - displayA
			if (displayDiff !== 0) {
				return displayDiff
			}

			return b.id - a.id
		})
	}

	function normalizeVersionSummaries(taskId: number, records: TaskVersionRecord[]): TaskVersionSummary[] {
		const asc = [...records].sort((a, b) => {
			const timeDiff = parseTime(a.created_at) - parseTime(b.created_at)
			if (timeDiff !== 0) {
				return timeDiff
			}

			const indexA = a.version_index ?? 0
			const indexB = b.version_index ?? 0
			const indexDiff = indexA - indexB
			if (indexDiff !== 0) {
				return indexDiff
			}

			return a.version_id - b.version_id
		})

		const indexMap: Record<number, number> = {}
		for (let i = 0; i < asc.length; i += 1) {
			const item = asc[i]
			indexMap[item.version_id] = item.version_index ?? i + 1
		}

		return sortVersionSummariesDesc(
			asc
			.slice()
			.reverse()
			.map((record) => ({
				id: record.version_id,
				task_id: taskId,
				created_at: record.created_at,
				source: record.source,
				note: record.note || undefined,
				code_snapshot: record.code_snapshot,
				display_version_number: indexMap[record.version_id] ?? 1
			}))
		)
	}

	function getVersionsForTask(taskId: number): TaskVersionSummary[] {
		if (!taskVersionMap.value[taskId]) {
			taskVersionMap.value[taskId] = []
		}
		return taskVersionMap.value[taskId]
	}

	function syncCurrentTaskVersionList(taskId: number) {
		versionList.value = sortVersionSummariesDesc(getVersionsForTask(taskId))
	}

	function applyTaskVersionList(taskId: number, list: TaskVersionSummary[]) {
		taskVersionMap.value[taskId] = sortVersionSummariesDesc(list)
		if (currentTaskId.value === taskId) {
			syncCurrentTaskVersionList(taskId)
		}
	}

	function nextDisplayVersionNumber(taskId: number): number {
		const list = getVersionsForTask(taskId)
		if (list.length === 0) {
			return 1
		}
		const maxValue = Math.max(...list.map((item) => item.display_version_number || 0))
		return maxValue + 1
	}

	function upsertTaskVersion(taskId: number, entry: TaskVersionSummary) {
		const list = getVersionsForTask(taskId)
		const existedIndex = list.findIndex((item) => item.id === entry.id)
		if (existedIndex >= 0) {
			list.splice(existedIndex, 1, entry)
		} else {
			list.unshift(entry)
		}
		taskVersionMap.value[taskId] = sortVersionSummariesDesc(list)
		if (currentTaskId.value === taskId) {
			syncCurrentTaskVersionList(taskId)
		}
	}

	function getDisplayVersionLabel(versionId: number, taskId?: number): string {
		const targetTaskId = taskId ?? currentTaskId.value
		if (targetTaskId == null) {
			return 'v?'
		}
		const matched = getVersionsForTask(targetTaskId).find((item) => item.id === versionId)
		return matched ? `v${matched.display_version_number}` : 'v?'
	}

	async function fetchTaskList() {
		taskListLoading.value = true
		taskListError.value = ''
		try {
			taskList.value = await fetchTaskListApi()
		} catch (error) {
			taskListError.value = error instanceof Error ? error.message : '任务列表获取失败'
			taskList.value = []
		} finally {
			taskListLoading.value = false
		}
	}

	async function fetchTaskDetail(taskId: number) {
		currentTaskLoading.value = true
		currentTaskError.value = ''
		try {
			currentTaskDetail.value = await fetchTaskDetailApi(taskId)
			return currentTaskDetail.value
		} catch (error) {
			currentTaskDetail.value = null
			currentTaskError.value = error instanceof Error ? error.message : '任务详情获取失败'
			throw error
		} finally {
			currentTaskLoading.value = false
		}
	}

	async function selectTask(taskId: number) {
		currentTaskId.value = taskId
		// 切换任务时切换到该任务自己的版本列表
		syncCurrentTaskVersionList(taskId)
		versionListError.value = ''
		currentVersionId.value = null
		selectedVersionId.value = null
		const workspaceStore = useWorkspaceStore()
		try {
			const detail = await fetchTaskDetail(taskId)
			// 从任务详情初始化当前版本 ID
			currentVersionId.value = detail.latest_version_id
			selectedVersionId.value = detail.latest_version_id
			workspaceStore.syncFromTaskDetail(detail)
			await loadTaskVersions(taskId)

			if (currentVersionId.value != null) {
				const current = getVersionsForTask(taskId).find((item) => item.id === currentVersionId.value)
				if (current?.code_snapshot) {
					workspaceStore.exitHistoryVersionPreview()
				}
			}
		} catch {
			workspaceStore.resetWorkspace()
		}
	}

	async function loadTaskVersions(taskId: number) {
		versionListLoading.value = true
		versionListError.value = ''
		try {
			const records = await fetchTaskVersionsApi(taskId)
			const normalized = normalizeVersionSummaries(taskId, records)
			applyTaskVersionList(taskId, normalized)
			return normalized
		} catch (error) {
			versionListError.value = error instanceof Error ? error.message : '版本历史加载失败'
			applyTaskVersionList(taskId, getVersionsForTask(taskId))
			return getVersionsForTask(taskId)
		} finally {
			versionListLoading.value = false
		}
	}

	async function ensureVersionSnapshot(taskId: number, versionId: number) {
		let matched = getVersionsForTask(taskId).find((item) => item.id === versionId)
		if (matched?.code_snapshot) {
			return matched
		}

		const detail = await fetchTaskVersionDetailApi(taskId, versionId)
		const fallbackDisplayNumber = matched?.display_version_number ?? nextDisplayVersionNumber(taskId)
		const detailSummary: TaskVersionSummary = {
			id: detail.version_id,
			task_id: taskId,
			created_at: detail.created_at,
			source: detail.source,
			note: detail.note || undefined,
			code_snapshot: detail.code_snapshot,
			display_version_number: detail.version_index ?? fallbackDisplayNumber
		}
		upsertTaskVersion(taskId, detailSummary)
		matched = getVersionsForTask(taskId).find((item) => item.id === versionId)
		return matched ?? detailSummary
	}

	async function selectVersion(versionId: number) {
		const taskId = currentTaskId.value
		if (taskId == null) {
			throw new Error('请先选择任务后再查看版本。')
		}

		const previousSelectedVersionId = selectedVersionId.value
		selectedVersionId.value = versionId
		const workspaceStore = useWorkspaceStore()

		if (currentVersionId.value != null && versionId === currentVersionId.value) {
			workspaceStore.exitHistoryVersionPreview()
			return
		}

		try {
			const target = await ensureVersionSnapshot(taskId, versionId)
			if (!target.code_snapshot) {
				throw new Error('该版本暂无可查看代码快照。')
			}

			workspaceStore.enterHistoryVersionPreview(versionId, target.code_snapshot)
		} catch (error) {
			selectedVersionId.value = previousSelectedVersionId
			throw error
		}
	}

	async function createTask(payload: CreateTaskPayload) {
		const createdTask = await createTaskApi(payload)
		const existedIndex = taskList.value.findIndex((item) => item.id === createdTask.id)
		if (existedIndex >= 0) {
			taskList.value.splice(existedIndex, 1, toListItem(createdTask))
		} else {
			taskList.value.unshift(toListItem(createdTask))
		}
		currentTaskDetail.value = createdTask
		await selectTask(createdTask.id)
		return createdTask
	}

	async function deleteTask(taskId: number) {
		if (deletingTaskId.value != null) {
			return
		}

		deletingTaskId.value = taskId
		const workspaceStore = useWorkspaceStore()
		const deletingCurrent = currentTaskId.value === taskId
		const currentIndex = taskList.value.findIndex((item) => item.id === taskId)

		try {
			await deleteTaskApi(taskId)
			taskList.value = taskList.value.filter((item) => item.id !== taskId)

			if (!deletingCurrent) {
				return
			}

			if (taskList.value.length === 0) {
				currentTaskId.value = null
				currentTaskDetail.value = null
				workspaceStore.resetWorkspace()
				return
			}

			const fallbackIndex = Math.min(currentIndex, taskList.value.length - 1)
			const nextTask = taskList.value[fallbackIndex] ?? taskList.value[0]
			await selectTask(nextTask.id)
		} finally {
			deletingTaskId.value = null
		}
	}

	/**
	 * 版本策略（已调整）：生成代码后不自动新增正式版本。
	 * versionList 只由 saveCurrentTaskVersion() 在用户手动保存时更新。
	 * 此函数保留签名以防其他地方引用，当前为空实现。
	 */
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	function applyVersionFromGeneration(_versionId: number, _createdAt: string) {
		// 生成 ≠ 正式版本。不追加 versionList，不更新 currentVersionId / selectedVersionId。
		// 只有 saveCurrentTaskVersion() 才创建正式版本。
	}

	function applyTaskGenerationMeta(
		taskId: number,
		meta: {
			status: string
			updatedAt: string
			generatedCode: string
			requirementText: string
			language: string
			modelProvider: string
			modelName: string
		}
	) {
		const task = taskList.value.find((item) => item.id === taskId)
		if (task) {
			task.status = meta.status
			task.updated_at = meta.updatedAt
			task.language = meta.language
			task.model_provider = meta.modelProvider
		}

		if (currentTaskDetail.value && currentTaskDetail.value.id === taskId) {
			currentTaskDetail.value.requirement_text = meta.requirementText
			currentTaskDetail.value.language = meta.language
			currentTaskDetail.value.model_provider = meta.modelProvider
			currentTaskDetail.value.model_name = meta.modelName
			currentTaskDetail.value.status = meta.status
			currentTaskDetail.value.updated_at = meta.updatedAt
			currentTaskDetail.value.latest_code = meta.generatedCode
		}
	}

	function applyTaskExecutionMeta(
		taskId: number,
		meta: {
			updatedAt: string
			latestOutput: string
		}
	) {
		const task = taskList.value.find((item) => item.id === taskId)
		if (task) {
			task.updated_at = meta.updatedAt
		}

		if (currentTaskDetail.value && currentTaskDetail.value.id === taskId) {
			currentTaskDetail.value.updated_at = meta.updatedAt
			currentTaskDetail.value.latest_output = meta.latestOutput
		}
	}

	async function saveCurrentTaskVersion(note = '') {
		if (savingVersion.value) {
			return null
		}

		const taskId = currentTaskId.value
		if (taskId == null) {
			throw new Error('请先选择任务后再保存。')
		}

		const workspaceStore = useWorkspaceStore()
		if (!workspaceStore.needsSave) {
			throw new Error('当前没有未保存变更。')
		}

		savingVersion.value = true
		saveVersionError.value = ''

		try {
			const payload: SaveTaskVersionPayload = {
				code: workspaceStore.editingCode,
				source: 'manual-save',
				note
			}
			const result = await createTaskVersionApi(taskId, payload)
			const displayVersionNumber = result.version_index ?? nextDisplayVersionNumber(taskId)

			const versionSummary: TaskVersionSummary = {
				id: result.version_id,
				task_id: taskId,
				created_at: result.created_at,
				source: 'manual-save',
				note: result.note || undefined,
				code_snapshot: result.code_snapshot,
				display_version_number: displayVersionNumber
			}
			upsertTaskVersion(taskId, versionSummary)

			currentVersionId.value = result.version_id
			selectedVersionId.value = result.version_id

			const task = taskList.value.find((item) => item.id === taskId)
			if (task) {
				task.updated_at = result.updated_at
			}

			if (currentTaskDetail.value && currentTaskDetail.value.id === taskId) {
				currentTaskDetail.value.latest_version_id = result.version_id
				currentTaskDetail.value.latest_code = result.code_snapshot
				currentTaskDetail.value.updated_at = result.updated_at
			}

			workspaceStore.markSaveSucceeded(result.version_id, result.updated_at)
			return result
		} catch (error) {
			saveVersionError.value = error instanceof Error ? error.message : '保存失败'
			throw error
		} finally {
			savingVersion.value = false
		}
	}

	return {
		taskList,
		taskListLoading,
		taskListError,
		currentTaskId,
		currentTaskDetail,
		currentTaskLoading,
		currentTaskError,
		deletingTaskId,
		savingVersion,
		saveVersionError,
		versionList,
		versionListLoading,
		versionListError,
		currentVersionId,
		selectedVersionId,
		taskVersionMap,
		hasTasks,
		fetchTaskList,
		fetchTaskDetail,
		selectTask,
		createTask,
		deleteTask,
		applyVersionFromGeneration,
		applyTaskGenerationMeta,
		applyTaskExecutionMeta,
		loadTaskVersions,
		selectVersion,
		saveCurrentTaskVersion,
		getDisplayVersionLabel
	}
})
