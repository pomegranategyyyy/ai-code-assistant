<template>
  <section class="analysis-panel">
    <header class="analysis-header">
      <div>
        <h2>测试与分析</h2>
        <p>面向当前任务的测试结果、风险评估与 AI 诊断建议。</p>

        <div class="target-strip" role="note" aria-label="当前测试对象信息">
          <span class="target-item">
            <span class="target-key">任务</span>
            <strong>{{ targetInfo.taskTitle }}</strong>
          </span>
          <span class="target-item">
            <span class="target-key">版本</span>
            <strong>{{ targetInfo.versionLabel }}</strong>
          </span>
          <span class="target-item">
            <span class="target-key">语言</span>
            <strong>{{ targetInfo.language }}</strong>
          </span>
          <span class="target-item">
            <span class="target-key">最近保存</span>
            <strong>{{ targetInfo.lastSavedAtLabel }}</strong>
          </span>
        </div>
      </div>

      <div class="header-actions">
        <button type="button" class="secondary-btn" :disabled="isGenerateDisabled" @click="handleGenerateTestCases">
          {{ generateButtonLabel }}
        </button>
        <button type="button" class="primary-btn" :disabled="isTestDisabled" @click="handleRunTests">
          {{ runTestButtonLabel }}
        </button>
        <button type="button" class="ghost-btn" :disabled="isDownloadDisabled" @click="handleDownloadReport">{{ downloadReportButtonLabel }}</button>
      </div>
    </header>

    <p v-if="actionHint" class="action-hint">{{ actionHint }}</p>

    <div class="analysis-rows">
      <div class="analysis-row row-top">
        <section class="module-card module-execution">
        <div class="module-head">
          <h3>测试生成与执行</h3>
          <span class="status-badge" :class="statusToneClass(summaryView.testStatusTone)">{{ summaryView.testStatus }}</span>
        </div>
        <div class="action-list compact">
          <div class="action-item">
            <strong>测试用例生成</strong>
            <p>已生成 {{ summaryView.generatedCases }} 条候选用例，覆盖主流程与常见输入组合。</p>
          </div>
          <div class="action-item">
            <strong>一键测试</strong>
            <p>最近一次执行耗时 {{ summaryView.durationLabel }}，失败 {{ summaryView.failedCases }} 条可继续定位。</p>
          </div>
          <div class="action-item">
            <strong>报告导出</strong>
            <p v-if="summaryView.canExportReport">可导出测试摘要、失败原因与代码分析结果。</p>
            <p v-else>完成测试后可导出完整报告。</p>
          </div>
        </div>
        </section>

        <section class="module-card module-metrics">
        <div class="module-head">
          <h3>分析维度</h3>
          <span class="subtle-tag">当前结果</span>
        </div>
        <ul class="metric-list">
          <li v-for="item in analysisDimensionView" :key="item.label">
            <span>{{ item.label }}</span>
            <strong>{{ item.value }}</strong>
          </li>
        </ul>
        </section>
      </div>

      <div class="analysis-row row-middle">
        <section class="module-card module-overview">
        <div class="module-head">
          <h3>最近结果概览</h3>
          <span class="subtle-tag">摘要</span>
        </div>
        <div class="summary-grid">
          <article class="summary-item">
            <span>测试状态</span>
            <strong>{{ summaryView.testStatus }}</strong>
          </article>
          <article class="summary-item">
            <span>总用例数</span>
            <strong>{{ summaryView.totalCases }}</strong>
          </article>
          <article class="summary-item">
            <span>通过数</span>
            <strong>{{ summaryView.passedCases }}</strong>
          </article>
          <article class="summary-item">
            <span>失败数</span>
            <strong>{{ summaryView.failedCases }}</strong>
          </article>
          <article class="summary-item">
            <span>通过率</span>
            <strong>{{ summaryView.passRate }}</strong>
          </article>
          <article class="summary-item">
            <span>分析状态</span>
            <strong>{{ summaryView.analysisStatus }}</strong>
          </article>
        </div>
        <button type="button" class="link-action" :disabled="failureList.length === 0" @click="scrollToDetailSection">
          查看失败详情
        </button>
        </section>

        <section class="module-card module-diagnosis">
        <div class="module-head">
          <h3>AI 诊断结论</h3>
          <span class="subtle-tag">AI</span>
        </div>
        <p class="diagnosis-summary">{{ diagnosisView.summary }}</p>
        <ul class="diagnosis-list">
          <li v-for="item in diagnosisView.suggestions" :key="item">{{ item }}</li>
        </ul>
        </section>
      </div>

      <section ref="detailSectionRef" class="module-card module-detail-wide">
        <div class="module-head">
          <h3>结果详情</h3>
          <span class="subtle-tag">当前任务</span>
        </div>
        <div class="result-layout">
          <div class="result-column">
            <h4>测试结果</h4>
            <div class="detail-kv">
              <span>失败用例数</span>
              <strong>{{ failureList.length }}</strong>
            </div>
            <ul class="detail-list" v-if="failureList.length > 0">
              <li v-for="item in failureList" :key="item.name">
                <div class="detail-title">{{ item.name }}</div>
                <p>{{ item.reason }}</p>
              </li>
            </ul>
            <p v-else class="empty-tip">暂无失败用例。</p>
          </div>
          <div class="result-column">
            <h4>代码分析</h4>
            <div class="detail-kv">
              <span>复杂度等级</span>
              <strong>{{ codeInsightsView.complexityLevel }}</strong>
            </div>
            <div class="detail-kv">
              <span>风险点数量</span>
              <strong>{{ codeInsightsView.riskPoints }}</strong>
            </div>
            <ul class="detail-list">
              <li v-for="item in codeInsightsView.improvements" :key="item">{{ item }}</li>
            </ul>
          </div>
          <div class="result-column">
            <h4>报告导出</h4>
            <p class="export-desc">可导出：任务上下文、测试摘要、失败详情、代码分析建议。</p>
            <p class="export-status" v-if="summaryView.canExportReport">已具备导出条件。</p>
            <p class="export-status" v-else>完成测试后可导出。</p>
          </div>
        </div>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useTaskStore } from '@/stores/task'
import { useTestingStore } from '@/stores/testing'
import { useWorkspaceStore } from '@/stores/workspace'

type StatusTone = 'success' | 'warning' | 'neutral'

const taskStore = useTaskStore()
const workspaceStore = useWorkspaceStore()
const testingStore = useTestingStore()

const { currentTaskId, currentTaskDetail } = storeToRefs(taskStore)
const { language, lastSavedAt, editingCode, lastSavedVersionId, requirementText } = storeToRefs(workspaceStore)
const {
  testing,
  testingTaskId,
  generatingCases,
  generatingTaskId,
  exportingReport,
  exportingTaskId,
  testError,
  generateCaseError,
  reportHint
} =
  storeToRefs(testingStore)
const detailSectionRef = ref<HTMLElement | null>(null)

const hasTaskSelected = computed(() => currentTaskId.value != null)
const currentTestResult = computed(() => testingStore.getTaskResult(currentTaskId.value))
const currentCaseGeneration = computed(() => testingStore.getGeneratedCaseState(currentTaskId.value))

const testingStateKey = computed(() => {
  if (!hasTaskSelected.value) {
    return 'no-task'
  }
  if (testing.value && testingTaskId.value === currentTaskId.value) {
    return 'running'
  }
  if (currentTestResult.value == null) {
    return 'not-tested'
  }
  if (currentTestResult.value.status === 'failed') {
    return 'failed'
  }
  if (currentTestResult.value.status === 'completed' && currentTestResult.value.failed > 0) {
    return 'completed-with-failures'
  }
  if (currentTestResult.value.status === 'completed') {
    return 'completed-all-pass'
  }
  return 'not-tested'
})

const summaryView = computed(() => {
  const result = currentTestResult.value
  const generatedCases = currentCaseGeneration.value.generated_cases || result?.generated_cases || 0

  if (testingStateKey.value === 'no-task') {
    return {
      testStatus: '未选择任务',
      testStatusTone: 'neutral' as StatusTone,
      totalCases: 0,
      passedCases: 0,
      failedCases: 0,
      passRate: '--',
      analysisStatus: '未开始',
      durationLabel: '--',
      generatedCases,
      canExportReport: false
    }
  }

  if (testingStateKey.value === 'running') {
    return {
      testStatus: '执行中',
      testStatusTone: 'warning' as StatusTone,
      totalCases: result?.total ?? generatedCases,
      passedCases: result?.passed ?? 0,
      failedCases: result?.failed ?? 0,
      passRate: result ? toPercent(result.pass_rate) : '--',
      analysisStatus: '执行中',
      durationLabel: '--',
      generatedCases,
      canExportReport: testingStore.canExportReport(currentTaskId.value)
    }
  }

  if (result == null) {
    return {
      testStatus: '未执行',
      testStatusTone: 'neutral' as StatusTone,
      totalCases: generatedCases,
      passedCases: 0,
      failedCases: 0,
      passRate: '--',
      analysisStatus: '未执行',
      durationLabel: '--',
      generatedCases,
      canExportReport: false
    }
  }

  const testStatus =
    testingStateKey.value === 'completed-all-pass'
      ? '全部通过'
      : testingStateKey.value === 'completed-with-failures'
      ? '部分失败'
      : result.status === 'failed'
      ? '执行失败'
      : '已完成'

  const testStatusTone: StatusTone =
    testingStateKey.value === 'completed-all-pass'
      ? 'success'
      : testingStateKey.value === 'completed-with-failures' || result.status === 'failed'
      ? 'warning'
      : 'neutral'

  return {
    testStatus,
    testStatusTone,
    totalCases: result.total,
    passedCases: result.passed,
    failedCases: result.failed,
    passRate: toPercent(result.pass_rate),
    analysisStatus: toAnalysisLabel(result.analysis_status),
    durationLabel: toDurationLabel(result.duration_ms),
    generatedCases,
    canExportReport: testingStore.canExportReport(currentTaskId.value)
  }
})

const analysisDimensionView = computed(() => {
  const analysis = currentTestResult.value?.analysis
  if (!analysis) {
    const pending = hasTaskSelected.value ? '待执行' : '--'
    return [
      { label: '黑盒测试', value: pending },
      { label: '白盒测试', value: pending },
      { label: '代码覆盖率', value: '--' },
      { label: '复杂度分析', value: '--' },
      { label: '风险等级', value: '--' },
      { label: '代码改进建议', value: '--' }
    ]
  }

  return [
    { label: '黑盒测试', value: toStatusLabel(analysis.black_box_status) },
    { label: '白盒测试', value: toStatusLabel(analysis.white_box_status) },
    { label: '代码覆盖率', value: toPercent(analysis.coverage) },
    { label: '复杂度分析', value: toComplexityLabel(analysis.complexity) },
    { label: '风险等级', value: toRiskLabel(analysis.risk_level) },
    { label: '代码改进建议', value: `${analysis.suggestion_count} 条` }
  ]
})

const failureList = computed(() => {
  const result = currentTestResult.value
  const failedCases = (result?.cases ?? []).filter((item) => item.status === 'failed').map((item) => ({
    name: item.name,
    reason: item.message
  }))

  if (failedCases.length > 0) {
    return failedCases
  }

  if ((testingStateKey.value === 'failed' || testingStateKey.value === 'completed-with-failures') && testError.value) {
    return [
      {
        name: '测试执行失败',
        reason: testError.value
      }
    ]
  }

  return []
})

const diagnosisView = computed(() => {
  const analysis = currentTestResult.value?.analysis

  if (!hasTaskSelected.value) {
    return {
      summary: '请先选择任务后再执行测试分析。',
      suggestions: ['选择左侧任务并点击一键测试。']
    }
  }

  if (testingStateKey.value === 'running') {
    return {
      summary: '测试执行中，完成后将自动生成诊断结论。',
      suggestions: ['请稍候，结果将自动刷新。']
    }
  }

  if (analysis) {
    return {
      summary: analysis.summary,
      suggestions: analysis.suggestions.length > 0 ? analysis.suggestions : ['当前暂无额外建议。']
    }
  }

  if (testError.value) {
    return {
      summary: `测试执行失败：${testError.value}`,
      suggestions: ['请修复代码后重试。', '可先生成测试用例后再执行一键测试。']
    }
  }

  return {
    summary: '当前任务尚未测试，点击一键测试生成诊断结论。',
    suggestions: ['建议先生成测试用例，再执行一键测试。']
  }
})

const codeInsightsView = computed(() => {
  const analysis = currentTestResult.value?.analysis
  if (!analysis) {
    return {
      complexityLevel: '--',
      riskPoints: 0,
      improvements: hasTaskSelected.value ? ['测试完成后展示代码改进建议。'] : ['请先选择任务。']
    }
  }

  return {
    complexityLevel: toComplexityLabel(analysis.complexity),
    riskPoints: analysis.risk_points,
    improvements: analysis.improvements.length > 0 ? analysis.improvements : ['当前暂无改进建议。']
  }
})

const isGenerateDisabled = computed(
  () => !hasTaskSelected.value || generatingCases.value || (testing.value && testingTaskId.value === currentTaskId.value)
)

const isTestDisabled = computed(() => !hasTaskSelected.value || (testing.value && testingTaskId.value === currentTaskId.value))

const generateButtonLabel = computed(() =>
  generatingCases.value && generatingTaskId.value === currentTaskId.value ? '生成中...' : '生成测试用例'
)

const runTestButtonLabel = computed(() =>
  testing.value && testingTaskId.value === currentTaskId.value ? '执行中...' : '一键测试'
)

const isDownloadDisabled = computed(() => {
  return !summaryView.value.canExportReport || (exportingReport.value && exportingTaskId.value === currentTaskId.value)
})

const downloadReportButtonLabel = computed(() => {
  return exportingReport.value && exportingTaskId.value === currentTaskId.value ? '下载中...' : '下载报告'
})

const actionHint = computed(() => {
  if (generateCaseError.value) {
    return `生成失败：${generateCaseError.value}`
  }
  if (testError.value) {
    return `测试失败：${testError.value}`
  }
  if (reportHint.value) {
    return reportHint.value
  }

  const message = currentCaseGeneration.value.message
  return currentCaseGeneration.value.status === 'ready' && message !== '尚未生成测试用例' ? message : ''
})

const targetInfo = computed(() => {
  const detail = currentTaskDetail.value
  const taskTitle = detail?.title || '未选择任务'
  const savedVersionId = lastSavedVersionId.value
  let versionLabel = 'v0'

  if (savedVersionId != null) {
    const displayLabel = taskStore.getDisplayVersionLabel(savedVersionId, currentTaskId.value ?? undefined)
    versionLabel = displayLabel === 'v?' ? '版本待同步' : displayLabel
  }

  const lastSavedAtLabel = formatTime(lastSavedAt.value)

  return {
    taskTitle,
    versionLabel,
    language: language.value || detail?.language || '未知',
    lastSavedAtLabel
  }
})

async function handleGenerateTestCases() {
  if (currentTaskId.value == null) {
    return
  }

  try {
    await testingStore.generateTestCases(currentTaskId.value, {
      language: language.value,
      requirement_text: requirementText.value,
      code: editingCode.value
    })
  } catch {
    // 错误状态由 store 负责写入
  }
}

async function handleRunTests() {
  if (currentTaskId.value == null) {
    return
  }

  try {
    await testingStore.runTests(currentTaskId.value, {
      language: language.value,
      code: editingCode.value,
      version_id: lastSavedVersionId.value
    })
  } catch {
    // 错误状态由 store 负责写入
  }
}

async function handleDownloadReport() {
  await testingStore.triggerReportDownload(currentTaskId.value)
}

function scrollToDetailSection() {
  detailSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function statusToneClass(tone: StatusTone) {
  const map: Record<StatusTone, string> = {
    success: 'success',
    warning: 'warning',
    neutral: 'neutral'
  }
  return map[tone]
}

function formatTime(value: string | null) {
  if (!value) {
    return '暂无'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString()
}

function toPercent(value: number): string {
  const normalized = value <= 1 ? value * 100 : value
  return `${normalized.toFixed(1)}%`
}

function toDurationLabel(durationMs: number): string {
  if (durationMs <= 0) {
    return '--'
  }
  return `${(durationMs / 1000).toFixed(1)}s`
}

function toAnalysisLabel(status: string): string {
  if (status === 'completed') {
    return '已完成'
  }
  if (status === 'running') {
    return '执行中'
  }
  if (status === 'failed') {
    return '执行失败'
  }
  return '未执行'
}

function toStatusLabel(status: string): string {
  if (status === 'completed') {
    return '已完成'
  }
  if (status === 'running') {
    return '执行中'
  }
  if (status === 'failed') {
    return '执行失败'
  }
  return '待执行'
}

function toComplexityLabel(value: string): string {
  if (value === 'low') {
    return '低'
  }
  if (value === 'medium') {
    return '中'
  }
  if (value === 'high') {
    return '高'
  }
  return '--'
}

function toRiskLabel(value: string): string {
  if (value === 'low') {
    return '低风险'
  }
  if (value === 'medium') {
    return '中风险'
  }
  if (value === 'high') {
    return '高风险'
  }
  return '--'
}

watch(
  () => currentTaskId.value,
  async (taskId) => {
    testingStore.clearAllActionHints()

    if (taskId != null) {
      await testingStore.loadTaskTestingResult(taskId)
    }
  },
  {
    immediate: true
  }
)
</script>

<style scoped>
.analysis-panel {
  height: 100%;
  min-height: 280px;
  border: 1px solid #dbe3ef;
  border-radius: 16px;
  background: linear-gradient(180deg, #ffffff 0%, #fbfdff 100%);
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
  padding: 18px;
  display: grid;
  grid-template-rows: auto 1fr;
  gap: 16px;
}

.analysis-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.analysis-header h2 {
  margin: 0;
  font-size: 18px;
  color: #0f172a;
}

.analysis-header p {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 13px;
  line-height: 1.6;
  max-width: 680px;
}

.target-strip {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.target-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid #dbe3ef;
  border-radius: 999px;
  background: #f8fafc;
  padding: 3px 10px;
  font-size: 12px;
}

.target-key {
  color: #64748b;
}

.target-item strong {
  color: #0f172a;
  font-weight: 600;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.primary-btn,
.secondary-btn,
.ghost-btn {
  height: 38px;
  padding: 0 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.primary-btn {
  border: none;
  background: #2563eb;
  color: #ffffff;
}

.primary-btn:hover {
  background: #1d4ed8;
}

.secondary-btn {
  border: 1px solid #99f6e4;
  background: #f0fdfa;
  color: #0f766e;
}

.secondary-btn:hover {
  background: #ccfbf1;
}

.ghost-btn {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
}

.ghost-btn:hover {
  background: #f8fafc;
}

.ghost-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.analysis-rows {
  display: grid;
  gap: 14px;
  min-height: 0;
}

.action-hint {
  margin: -2px 0 0;
  font-size: 12px;
  color: #475569;
}

.analysis-row {
  display: grid;
  gap: 14px;
  align-items: stretch;
}

.analysis-row > .module-card {
  height: 100%;
}

.row-top {
  grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr);
}

.row-middle {
  grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr);
}

.module-card {
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: #ffffff;
  padding: 14px;
  display: grid;
  gap: 12px;
  align-content: start;
}

.module-detail-wide {
  width: 100%;
}

.module-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.module-head h3 {
  margin: 0;
  font-size: 15px;
  color: #0f172a;
}

.status-badge,
.subtle-tag {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.status-badge.pending {
  background: #eff6ff;
  color: #1d4ed8;
}

.status-badge.success {
  background: #ecfdf5;
  color: #047857;
}

.status-badge.warning {
  background: #fff7ed;
  color: #c2410c;
}

.status-badge.neutral {
  background: #f1f5f9;
  color: #475569;
}

.subtle-tag {
  background: #f1f5f9;
  color: #475569;
}

.action-list {
  display: grid;
  gap: 10px;
}

.action-list.compact {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.module-execution .action-item {
  padding: 10px;
}

.module-execution .action-item p {
  line-height: 1.5;
}

.action-item {
  border: 1px dashed #dbe3ef;
  border-radius: 12px;
  padding: 12px;
  background: #fafcff;
}

.action-item strong {
  display: block;
  margin-bottom: 6px;
  font-size: 14px;
  color: #0f172a;
}

.action-item p {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #64748b;
}

.metric-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}

.metric-list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  border-bottom: 1px dashed #e2e8f0;
  padding-bottom: 6px;
  font-size: 13px;
}

.module-metrics {
  gap: 10px;
}

.metric-list li:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.metric-list span {
  color: #475569;
}

.metric-list strong {
  color: #0f172a;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.summary-item {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #f8fafc;
  padding: 10px;
  display: grid;
  gap: 6px;
}

.summary-item span {
  font-size: 12px;
  color: #64748b;
}

.summary-item strong {
  font-size: 15px;
  color: #0f172a;
}

.link-action {
  margin-top: 4px;
  justify-self: flex-start;
  border: none;
  background: transparent;
  color: #2563eb;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
}

.link-action:disabled {
  color: #94a3b8;
  cursor: not-allowed;
}

.diagnosis-summary {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #1e293b;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px;
}

.diagnosis-list {
  margin: 0;
  padding-left: 18px;
  color: #475569;
  font-size: 13px;
  line-height: 1.6;
}

.diagnosis-list li + li {
  margin-top: 6px;
}

.result-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) minmax(0, 0.75fr);
  gap: 12px;
  width: 100%;
}

.result-column {
  border: 1px dashed #dbe3ef;
  border-radius: 12px;
  background: #fafcff;
  padding: 12px;
}

.result-column h4 {
  margin: 0 0 10px;
  font-size: 14px;
  color: #0f172a;
}

.detail-kv {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  border-bottom: 1px dashed #dbe3ef;
  padding-bottom: 8px;
  margin-bottom: 8px;
  font-size: 13px;
}

.detail-kv span {
  color: #475569;
}

.detail-kv strong {
  color: #0f172a;
}

.detail-list {
  margin: 0;
  padding-left: 18px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.65;
}

.detail-list li + li {
  margin-top: 6px;
}

.detail-title {
  color: #0f172a;
  font-weight: 600;
}

.detail-list p {
  margin: 4px 0 0;
}

.empty-tip {
  margin: 0;
  color: #64748b;
  font-size: 13px;
}

.export-desc,
.export-status {
  margin: 0 0 8px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.6;
}

@media (max-width: 1180px) {
  .row-top,
  .row-middle {
    grid-template-columns: 1fr;
  }

  .action-list.compact {
    grid-template-columns: 1fr;
  }

  .summary-grid {
    grid-template-columns: 1fr 1fr;
  }

  .result-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 860px) {
  .analysis-panel {
    padding: 14px;
  }

  .analysis-header {
    grid-template-columns: 1fr;
    display: grid;
  }

  .header-actions {
    justify-content: flex-start;
  }

  .summary-grid {
    grid-template-columns: 1fr;
  }
}
</style>
