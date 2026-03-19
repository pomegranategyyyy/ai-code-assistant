<template>
  <section class="panel prompt-panel">
    <header class="panel-header">
      <h2>需求输入</h2>
      <p>描述你想生成的代码功能、约束和目标</p>
    </header>

    <div v-if="generateMessage" class="generate-alert">{{ generateMessage }}</div>

    <section class="history-preview" aria-label="需求历史预留区">
      <div class="history-head">
        <h3>本任务需求迭代（占位）</h3>
        <span class="history-more">待接真实多轮接口</span>
      </div>

      <ul class="history-list">
        <li v-for="item in requirementHistoryPreview" :key="item.id" class="history-item">
          <div class="history-item-head">
            <span class="history-type">{{ item.type }}</span>
          </div>
          <p>{{ item.summary }}</p>
        </li>
      </ul>
    </section>

    <div class="field-row field-row-inline">
      <label class="field-label" for="language">语言</label>
      <select id="language" :value="language" class="field-control" @change="handleLanguageChange">
        <option v-for="item in languageOptions" :key="item" :value="item">{{ item }}</option>
      </select>
    </div>

    <div class="field-row field-row-inline">
      <label class="field-label" for="model">模型</label>
      <select id="model" v-model="model" class="field-control">
        <option v-for="item in modelOptions" :key="item" :value="item">{{ item }}</option>
      </select>
    </div>

    <div class="field-row field-grow">
      <label class="field-label" for="prompt">需求描述</label>
      <textarea
        id="prompt"
        v-model="requirementText"
        class="field-control textarea"
        placeholder="请输入你的需求，例如：用 Python 实现一个带异常处理的冒泡排序"
      ></textarea>
    </div>

    <div class="action-row">
      <button type="button" class="primary-btn" :disabled="isGenerateDisabled" @click="handleGenerate">
        {{ generationStore.generating ? '生成中...' : '生成代码' }}
      </button>
      <button type="button" class="secondary-btn" @click="clearPrompt">清空</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useGenerationStore } from '@/stores/generation'
import { useTaskStore } from '@/stores/task'
import { useWorkspaceStore } from '@/stores/workspace'

interface RequirementHistoryItem {
  id: number
  type: '初始需求' | '追加需求' | '占位'
  summary: string
}

const languageOptions = ['Python', 'JavaScript', 'Java']
const modelOptions = ['通义千问 Plus', '文心一言 4.0', 'DeepSeek Chat']

const workspaceStore = useWorkspaceStore()
const taskStore = useTaskStore()
const generationStore = useGenerationStore()
const { requirementText, language, modelProvider, modelName } = storeToRefs(workspaceStore)
const { currentTaskDetail, currentTaskId } = storeToRefs(taskStore)

const generateMessage = computed(() => generationStore.generateError)

const requirementHistoryPreview = computed<RequirementHistoryItem[]>(() => {
  if (currentTaskId.value == null) {
    return [
      {
        id: -1,
        type: '占位',
        summary: '请先在左侧选择任务，需求迭代记录将按当前任务展示。'
      }
    ]
  }

  const baseRequirement = currentTaskDetail.value?.requirement_text?.trim() || requirementText.value.trim()
  const items: RequirementHistoryItem[] = [
    {
      id: Number(`${currentTaskId.value}01`),
      type: '初始需求',
      summary: baseRequirement || '当前任务初始需求待补充（占位）'
    },
    {
      id: Number(`${currentTaskId.value}02`),
      type: '追加需求',
      summary: '追加需求占位：后续将接入真实多轮需求记录。'
    }
  ]

  if (requirementText.value.trim() && requirementText.value.trim() !== baseRequirement) {
    items.push({
      id: Number(`${currentTaskId.value}03`),
      type: '追加需求',
      summary: `当前编辑草稿：${requirementText.value.trim()}`
    })
  }

  return items
})

const isGenerateDisabled = computed(() => {
  return generationStore.generating || taskStore.currentTaskId == null || !requirementText.value.trim()
})

const model = computed({
  get() {
    const current = `${modelProvider.value}:${modelName.value}`
    const matched = modelMap[current]
    return matched ?? modelOptions[0]
  },
  set(value: string) {
    const next = reverseModelMap[value]
    if (next) {
      modelProvider.value = next.provider
      modelName.value = next.name
    }
  }
})

const modelMap: Record<string, string> = {
  'qwen:qwen-plus': '通义千问 Plus',
  'wenxin:ernie-4.0': '文心一言 4.0',
  'deepseek:deepseek-chat': 'DeepSeek Chat'
}

const reverseModelMap: Record<string, { provider: string; name: string }> = {
  '通义千问 Plus': { provider: 'qwen', name: 'qwen-plus' },
  '文心一言 4.0': { provider: 'wenxin', name: 'ernie-4.0' },
  'DeepSeek Chat': { provider: 'deepseek', name: 'deepseek-chat' }
}

function clearPrompt() {
  workspaceStore.setRequirementText('')
  generationStore.clearGenerateError()
}

function handleLanguageChange(event: Event) {
  const target = event.target as HTMLSelectElement
  workspaceStore.setLanguage(target.value)
}

async function handleGenerate() {
  generationStore.clearGenerateError()

  if (taskStore.currentTaskId == null) {
    generationStore.setGenerateError('请先在左侧选择或创建一个任务，再执行代码生成。')
    return
  }

  try {
    await generationStore.generateCode(taskStore.currentTaskId, {
      requirement_text: requirementText.value,
      language: language.value,
      model_provider: modelProvider.value,
      model_name: modelName.value
    })
  } catch {
    // 错误状态已由 store 处理
  }
}
</script>

<style scoped>
.panel {
  height: 100%;
  border: 1px solid #dbe3ef;
  border-radius: 14px;
  background: #ffffff;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
}

.prompt-panel {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.panel-header {
  display: grid;
  gap: 6px;
}

.panel-header h2 {
  margin: 0;
  font-size: 16px;
  color: #0f172a;
}

.panel-header p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
  line-height: 1.5;
}

.history-preview {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: linear-gradient(180deg, #fbfdff 0%, #f8fbff 100%);
  padding: 10px;
}

.generate-alert {
  border: 1px solid #fecaca;
  border-radius: 10px;
  background: #fff5f5;
  color: #b91c1c;
  font-size: 12px;
  line-height: 1.5;
  padding: 8px 10px;
}

.history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.history-head h3 {
  margin: 0;
  font-size: 13px;
  color: #334155;
}

.history-more {
  font-size: 12px;
  color: #64748b;
}

.history-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 6px;
}

.history-item {
  border: 1px dashed #dbe3ef;
  border-radius: 8px;
  background: #ffffff;
  padding: 6px 8px;
}

.history-item-head {
  margin-bottom: 4px;
}

.history-type {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 8px;
  border-radius: 999px;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 11px;
  font-weight: 600;
}

.history-item p {
  margin: 0;
  font-size: 12px;
  color: #475569;
  line-height: 1.45;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.field-row {
  display: grid;
  gap: 6px;
}

.field-row-inline {
  grid-template-columns: 64px 1fr;
  align-items: center;
}

.field-grow {
  flex: 1;
}

.field-label {
  font-size: 13px;
  color: #334155;
  font-weight: 600;
}

.field-control {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  min-height: 40px;
  padding: 8px 10px;
  font-size: 14px;
  color: #0f172a;
  background: #fff;
}

.field-control:focus {
  outline: none;
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.textarea {
  resize: none;
  min-height: 180px;
  height: 100%;
  line-height: 1.6;
}

.action-row {
  display: flex;
  gap: 10px;
}

.primary-btn {
  height: 42px;
  border: none;
  border-radius: 10px;
  background: #2563eb;
  color: #fff;
  font-weight: 600;
  cursor: pointer;
  flex: 1;
}

.primary-btn:hover {
  background: #1d4ed8;
}

.primary-btn:disabled {
  cursor: not-allowed;
  opacity: 0.72;
  background: #93c5fd;
}

.secondary-btn {
  height: 42px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #fff;
  color: #334155;
  font-weight: 600;
  cursor: pointer;
  padding: 0 16px;
}

.secondary-btn:hover {
  border-color: #94a3b8;
  background: #f8fafc;
}

@media (max-width: 860px) {
  .field-row-inline {
    grid-template-columns: 1fr;
  }

  .action-row {
    flex-direction: column;
  }
}
</style>
