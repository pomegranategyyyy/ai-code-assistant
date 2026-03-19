<template>
  <section class="panel code-panel">
    <div class="panel-header">
      <h2>代码工作区</h2>
      <div class="panel-actions">
        <button type="button" class="ghost-btn" :disabled="isRunDisabled" @click="handleRunCode">
          {{ executionStore.running ? '运行中...' : '运行代码' }}
        </button>
        <button type="button" class="ghost-btn" :disabled="isSaveDisabled" @click="handleSaveTask">
          {{ savingVersion ? '保存中...' : '保存任务' }}
        </button>
      </div>
    </div>

    <p v-if="saveHint" class="save-hint">{{ saveHint }}</p>
    <p class="mode-hint" :class="{ warning: needsSave && !isViewingHistoryVersion }">{{ editingModeHint }}</p>

    <section v-if="taskStore.currentTaskId != null" class="version-history">
      <div class="version-history-head">
        <h3>版本历史</h3>
        <span v-if="versionListLoading" class="version-hint">加载中...</span>
        <span v-else-if="versionListError" class="version-hint error">{{ versionListError }}</span>
      </div>

      <p v-if="isViewingHistoryVersion" class="history-tip">
        正在查看历史版本 {{ selectedVersionLabel }} 快照。当前为只读预览，无法运行或保存，请先返回最新版本。
      </p>

      <p v-if="versionListLoading" class="version-empty">正在加载版本历史...</p>

      <div v-else-if="versionListError && versionList.length === 0" class="version-empty error">
        <span>版本历史加载失败，请重试。</span>
        <button type="button" class="link-btn" @click="handleReloadVersions">重新加载</button>
      </div>

      <div v-else-if="versionListError && versionList.length > 0" class="version-inline-error">
        <span>版本历史部分更新失败，已展示本地缓存。</span>
        <button type="button" class="link-btn" @click="handleReloadVersions">重新加载</button>
      </div>

      <p v-else-if="versionList.length === 0" class="version-empty">
        当前任务尚未保存正式版本。点击“保存任务”后可查看版本历史。
      </p>

      <ul v-else class="version-list">
        <li v-for="item in versionList" :key="item.id" :class="{ selected: item.id === selectedVersionId }">
          <button type="button" class="version-item" @click="handleSelectVersion(item.id)">
            <div class="version-main">
              <span class="version-label">v{{ item.display_version_number }}</span>
              <span v-if="item.id === currentVersionId" class="version-badge latest">最新</span>
              <span v-if="item.id === selectedVersionId" class="version-badge selected">已选中</span>
            </div>
            <div class="version-meta">{{ formatVersionSource(item.source) }} · {{ formatVersionTime(item.created_at) }}</div>
            <div v-if="item.note" class="version-note">备注：{{ item.note }}</div>
          </button>
        </li>
      </ul>

      <div v-if="isViewingHistoryVersion && currentVersionId != null" class="version-actions">
        <button type="button" class="link-btn" @click="handleBackToLatest">返回最新版本</button>
      </div>
    </section>

    <div class="code-editor-shell">
      <CodeEditor
        v-model:value="editorValue"
        class="code-editor"
        :language="editorLanguage"
        theme="vs"
        :options="resolvedEditorOptions"
      />
    </div>

    <OutputPanel
      :content="outputText"
      :status="outputStatus"
      :stdout="outputStdout"
      :stderr="outputStderr"
      :exit-code="outputExitCode"
      :duration-ms="outputDurationMs"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { CodeEditor } from 'monaco-editor-vue3'
import { useExecutionStore } from '@/stores/execution'
import { useTaskStore } from '@/stores/task'
import { useWorkspaceStore } from '@/stores/workspace'
import type { VersionSource } from '@/types/version'
import OutputPanel from './OutputPanel.vue'

const workspaceStore = useWorkspaceStore()
const taskStore = useTaskStore()
const executionStore = useExecutionStore()

const {
  editingCode,
  previewCode,
  isViewingHistoryVersion,
  outputContent: outputText,
  outputStatus,
  outputStdout,
  outputStderr,
  outputExitCode,
  outputDurationMs,
  editingModeHint,
  needsSave,
  language
} = storeToRefs(workspaceStore)

const { running } = storeToRefs(executionStore)
const { savingVersion, versionList, versionListLoading, versionListError, selectedVersionId, currentVersionId } =
  storeToRefs(taskStore)
const saveHint = ref('')
let saveHintTimer: ReturnType<typeof setTimeout> | null = null

const editorOptions = {
  automaticLayout: true,
  fontSize: 13,
  lineHeight: 22,
  minimap: { enabled: false },
  smoothScrolling: true,
  scrollBeyondLastLine: false,
  tabSize: 2,
  wordWrap: 'bounded',
  fontFamily: "Consolas, 'Cascadia Code', 'JetBrains Mono', Menlo, Monaco, 'Courier New', monospace"
}

const resolvedEditorOptions = computed(() => ({
  ...editorOptions,
  readOnly: isViewingHistoryVersion.value
}))

const editorValue = computed({
  get() {
    if (isViewingHistoryVersion.value && previewCode.value != null) {
      return previewCode.value
    }
    return editingCode.value
  },
  set(value: string) {
    if (isViewingHistoryVersion.value) {
      return
    }
    editingCode.value = value
  }
})

const editorLanguage = computed(() => {
  const value = language.value.trim().toLowerCase()
  const map: Record<string, string> = {
    python: 'python',
    javascript: 'javascript',
    java: 'java'
  }
  return map[value] ?? 'plaintext'
})

const isRunDisabled = computed(() => running.value || isViewingHistoryVersion.value)
const isSaveDisabled = computed(
  () => !needsSave.value || taskStore.currentTaskId == null || savingVersion.value || isViewingHistoryVersion.value
)

const selectedVersionLabel = computed(() => {
  const selectedId = selectedVersionId.value
  if (selectedId == null) {
    return 'v?'
  }
  return taskStore.getDisplayVersionLabel(selectedId)
})

async function handleRunCode() {
  executionStore.clearRunError()

  if (taskStore.currentTaskId == null) {
    const message = '请先在左侧选择一个任务，再执行代码运行。'
    executionStore.setRunError(message)
    workspaceStore.applyRunPrecheckError(message)
    return
  }

  if (!editorValue.value.trim()) {
    const message = '当前代码为空，请先输入代码后再运行。'
    executionStore.setRunError(message)
    workspaceStore.applyRunPrecheckError(message)
    return
  }

  try {
    await executionStore.executeCode(taskStore.currentTaskId, {
      language: language.value,
      code: editorValue.value
    })
  } catch {
    // 失败状态已由 execution store 写入 workspace store
  }
}

async function handleSaveTask() {
  clearSaveHint()

  try {
    const result = await taskStore.saveCurrentTaskVersion('')
    if (result) {
      showSaveHint('保存成功', 1500)
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : '保存失败'
    showSaveHint(`保存失败：${message}`, 2500)
  }
}

async function handleSelectVersion(versionId: number) {
  try {
    await taskStore.selectVersion(versionId)
  } catch (error) {
    const message = error instanceof Error ? error.message : '版本加载失败'
    showSaveHint(`版本加载失败：${message}`, 2500)
  }
}

async function handleBackToLatest() {
  if (currentVersionId.value == null) {
    workspaceStore.exitHistoryVersionPreview()
    showSaveHint('已返回草稿编辑态', 1500)
    return
  }
  await handleSelectVersion(currentVersionId.value)
  if (!isViewingHistoryVersion.value) {
    showSaveHint('已返回最新版本，恢复草稿编辑态', 1500)
  }
}

async function handleReloadVersions() {
  if (taskStore.currentTaskId == null) {
    return
  }
  await taskStore.loadTaskVersions(taskStore.currentTaskId)
}

function clearSaveHint() {
  saveHint.value = ''
  if (saveHintTimer != null) {
    clearTimeout(saveHintTimer)
    saveHintTimer = null
  }
}

function showSaveHint(message: string, durationMs: number) {
  clearSaveHint()
  saveHint.value = message
  saveHintTimer = setTimeout(() => {
    saveHint.value = ''
    saveHintTimer = null
  }, durationMs)
}

watch(
  () => taskStore.currentTaskId,
  () => {
    clearSaveHint()
  }
)

onBeforeUnmount(() => {
  clearSaveHint()
})

function formatVersionTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString()
}

function formatVersionSource(source: VersionSource) {
  if (source === 'manual-save') {
    return '手动保存'
  }
  return '生成'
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

.code-panel {
  padding: 16px;
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 12px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.panel-header h2 {
  margin: 0;
  font-size: 16px;
  color: #0f172a;
}

.panel-actions {
  display: flex;
  gap: 8px;
}

.save-hint {
  margin: 0;
  font-size: 12px;
  color: #0f766e;
}

.mode-hint {
  margin: 0;
  font-size: 12px;
  color: #1d4ed8;
}

.mode-hint.warning {
  color: #b45309;
}

.version-history {
  border: 1px solid #dbe3ef;
  border-radius: 10px;
  background: #f8fafc;
  padding: 10px;
  display: grid;
  gap: 8px;
}

.version-history-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.version-history-head h3 {
  margin: 0;
  font-size: 12px;
  color: #334155;
}

.version-hint {
  font-size: 12px;
  color: #64748b;
}

.version-hint.error {
  color: #b91c1c;
}

.history-tip,
.version-empty {
  margin: 0;
  font-size: 12px;
  color: #475569;
}

.version-empty.error {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  color: #b91c1c;
}

.version-inline-error {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  color: #b91c1c;
  font-size: 12px;
}

.history-tip {
  color: #1d4ed8;
}

.version-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 8px;
}

.version-item {
  width: 100%;
  text-align: left;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  border-radius: 10px;
  padding: 8px 10px;
  display: grid;
  gap: 4px;
  cursor: pointer;
}

.version-item:hover {
  background: #eff6ff;
}

.version-list li.selected .version-item {
  border-color: #60a5fa;
  background: #eff6ff;
}

.version-main {
  display: flex;
  align-items: center;
  gap: 6px;
}

.version-label {
  font-size: 12px;
  font-weight: 700;
  color: #1d4ed8;
}

.version-badge {
  font-size: 11px;
  border-radius: 999px;
  padding: 1px 6px;
  font-weight: 600;
}

.version-badge.latest {
  background: #dcfce7;
  color: #15803d;
}

.version-badge.selected {
  background: #dbeafe;
  color: #1d4ed8;
}

.version-meta {
  font-size: 12px;
  color: #64748b;
}

.version-note {
  font-size: 12px;
  color: #475569;
}

.version-actions {
  display: flex;
  justify-content: flex-end;
}

.link-btn {
  border: none;
  background: transparent;
  color: #2563eb;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
}

.ghost-btn {
  height: 34px;
  border-radius: 10px;
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1d4ed8;
  padding: 0 12px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

.ghost-btn:hover {
  background: #dbeafe;
}

.ghost-btn:disabled {
  cursor: not-allowed;
  opacity: 0.72;
  background: #e2e8f0;
  border-color: #cbd5e1;
  color: #64748b;
}

.code-editor-shell {
  width: 100%;
  min-height: 280px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  overflow: hidden;
  background: #f8fafc;
}

.code-editor {
  height: 100%;
  min-height: 280px;
}

.code-editor-shell:focus-within {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.code-editor-shell :deep(.monaco-editor),
.code-editor-shell :deep(.monaco-editor .overflow-guard) {
  border-radius: 12px;
}

.code-editor-shell :deep(.monaco-editor .view-lines) {
  font-family: Consolas, 'Cascadia Code', 'JetBrains Mono', Menlo, Monaco, 'Courier New', monospace;
}
</style>
