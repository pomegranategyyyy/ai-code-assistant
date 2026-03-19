import { defineStore } from 'pinia'
import { ref } from 'vue'
import { generateCodeApi } from '@/api/generation'
import { useTaskStore } from '@/stores/task'
import { useWorkspaceStore } from '@/stores/workspace'
import type { GenerateCodePayload } from '@/types/generation'

export const useGenerationStore = defineStore('generation', () => {
  const generating = ref(false)
  const generateError = ref('')

  function clearGenerateError() {
    generateError.value = ''
  }

  function setGenerateError(message: string) {
    generateError.value = message
  }

  async function generateCode(taskId: number, payload: GenerateCodePayload) {
    const workspaceStore = useWorkspaceStore()
    const taskStore = useTaskStore()

    generating.value = true
    clearGenerateError()

    try {
      const result = await generateCodeApi(taskId, payload)
      workspaceStore.applyGenerationResult(result)
      workspaceStore.outputContent = '代码已生成，请查看右侧编辑区。'
      taskStore.applyTaskGenerationMeta(result.task_id, {
        status: result.status,
        updatedAt: result.updated_at,
        generatedCode: result.generated_code,
        requirementText: payload.requirement_text,
        language: payload.language,
        modelProvider: payload.model_provider,
        modelName: payload.model_name
      })
      return result
    } catch (error) {
      const message = error instanceof Error ? error.message : '代码生成失败'
      setGenerateError(message)
      throw error
    } finally {
      generating.value = false
    }
  }

  return {
    generating,
    generateError,
    generateCode,
    clearGenerateError,
    setGenerateError
  }
})
