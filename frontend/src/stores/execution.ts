import { defineStore } from 'pinia'
import { ref } from 'vue'
import { executeTaskCodeApi } from '@/api/execution'
import { useTaskStore } from '@/stores/task'
import { useWorkspaceStore } from '@/stores/workspace'
import type { ExecuteCodePayload, ExecutionResult } from '@/types/execution'

export const useExecutionStore = defineStore('execution', () => {
	const running = ref(false)
	const runError = ref('')
	const lastExecutionResult = ref<ExecutionResult | null>(null)

	function clearRunError() {
		runError.value = ''
	}

	function setRunError(message: string) {
		runError.value = message
	}

	async function executeCode(taskId: number, payload: ExecuteCodePayload) {
		const workspaceStore = useWorkspaceStore()
		const taskStore = useTaskStore()

		running.value = true
		clearRunError()
		workspaceStore.applyExecutionRunning()

		try {
			const result = await executeTaskCodeApi(taskId, payload)
			lastExecutionResult.value = result
			workspaceStore.applyExecutionResult(result)
			taskStore.applyTaskExecutionMeta(result.task_id, {
				updatedAt: result.updated_at,
				latestOutput: workspaceStore.outputContent
			})
			return result
		} catch (error) {
			const message = error instanceof Error ? error.message : '代码运行失败'
			setRunError(message)
			const fallbackResult: ExecutionResult = {
				execution_id: Date.now(),
				task_id: taskId,
				status: 'failed',
				stdout: '',
				stderr: message,
				exit_code: 1,
				duration_ms: 0,
				updated_at: new Date().toISOString()
			}
			lastExecutionResult.value = fallbackResult
			workspaceStore.applyExecutionResult(fallbackResult)
			taskStore.applyTaskExecutionMeta(taskId, {
				updatedAt: fallbackResult.updated_at,
				latestOutput: workspaceStore.outputContent
			})
			throw error
		} finally {
			running.value = false
		}
	}

	return {
		running,
		runError,
		lastExecutionResult,
		executeCode,
		clearRunError,
		setRunError
	}
})
