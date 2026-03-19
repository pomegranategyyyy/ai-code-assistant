<template>
  <section class="output-panel">
    <div class="output-header">
      <span>输出面板</span>
      <span class="status-badge" :class="statusClass">{{ displayStatus }}</span>
    </div>

    <div class="output-meta">
      <span class="meta-item">exit_code: {{ displayExitCode }}</span>
      <span class="meta-item">duration_ms: {{ displayDurationMs }}</span>
    </div>

    <div v-if="isRunning" class="running-tip" role="status" aria-live="polite">
      <span class="running-dot" aria-hidden="true"></span>
      <span>正在运行代码，请稍候...</span>
    </div>

    <div v-if="isEmpty" class="empty-state">暂无输出。点击“运行代码”后会在这里显示执行结果。</div>

    <div v-else class="output-sections">
      <section v-if="stdout" class="output-block">
        <h4>stdout</h4>
        <pre class="output-content">{{ stdout }}</pre>
      </section>

      <section v-if="stderr" class="output-block error-block">
        <h4>stderr</h4>
        <pre class="output-content">{{ stderr }}</pre>
      </section>

      <section v-if="!stdout && !stderr && content" class="output-block">
        <h4>message</h4>
        <pre class="output-content">{{ content }}</pre>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  content: string
  status?: string
  stdout?: string
  stderr?: string
  exitCode?: number | null
  durationMs?: number | null
}>()

const displayStatus = computed(() => props.status ?? 'idle')
const displayExitCode = computed(() => (props.exitCode == null ? '-' : String(props.exitCode)))
const displayDurationMs = computed(() => (props.durationMs == null ? '-' : String(props.durationMs)))
const isRunning = computed(() => displayStatus.value === 'running')

const statusClass = computed(() => {
  if (displayStatus.value === 'running') {
    return 'is-running'
  }
  if (displayStatus.value === 'success') {
    return 'is-success'
  }
  if (displayStatus.value === 'failed') {
    return 'is-failed'
  }
  return 'is-idle'
})

const isEmpty = computed(() => {
  if (isRunning.value) {
    return false
  }
  return !props.stdout && !props.stderr && !props.content
})
</script>

<style scoped>
.output-panel {
  min-height: 140px;
  border: 1px solid #dbe3ef;
  border-radius: 12px;
  background: #f8fbff;
  overflow: hidden;
}

.output-header {
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  border-bottom: 1px solid #e2e8f0;
  background: #f1f5f9;
  color: #334155;
  font-size: 13px;
  font-weight: 600;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 22px;
  min-width: 68px;
  border-radius: 999px;
  padding: 0 10px;
  font-size: 11px;
  font-weight: 700;
}

.status-badge.is-idle {
  background: #e2e8f0;
  color: #475569;
}

.status-badge.is-running {
  background: #dbeafe;
  color: #1d4ed8;
}

.status-badge.is-success {
  background: #dcfce7;
  color: #166534;
}

.status-badge.is-failed {
  background: #fee2e2;
  color: #991b1b;
}

.output-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}

.running-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid #dbeafe;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 13px;
  font-weight: 600;
}

.running-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #2563eb;
  animation: pulse 1s ease-in-out infinite;
}

.meta-item {
  display: inline-flex;
  align-items: center;
  height: 24px;
  border-radius: 999px;
  border: 1px solid #dbe3ef;
  background: #ffffff;
  color: #475569;
  font-size: 12px;
  padding: 0 10px;
}

.empty-state {
  padding: 14px 12px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.5;
}

.output-sections {
  display: grid;
  gap: 10px;
  padding: 12px;
}

.output-block {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  overflow: hidden;
  background: #ffffff;
}

.output-block h4 {
  margin: 0;
  height: 30px;
  display: flex;
  align-items: center;
  padding: 0 10px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #334155;
  font-size: 12px;
  font-weight: 700;
}

.error-block h4 {
  background: #fff1f2;
  color: #9f1239;
  border-bottom-color: #fecdd3;
}

.output-content {
  margin: 0;
  padding: 10px;
  color: #475569;
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-wrap;
  max-height: 180px;
  overflow: auto;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.45;
    transform: scale(0.85);
  }
}
</style>
