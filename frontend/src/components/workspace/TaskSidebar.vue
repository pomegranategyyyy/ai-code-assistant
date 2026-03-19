<template>
  <aside class="panel sidebar">
    <div class="panel-header">
      <h2>任务历史</h2>
      <button type="button" class="primary-btn" :disabled="taskStore.taskListLoading" @click="handleCreateTask">新建任务</button>
    </div>

    <div v-if="taskStore.taskListLoading" class="state-block">任务列表加载中...</div>

    <div v-else-if="taskStore.taskListError" class="state-block state-error">
      {{ taskStore.taskListError }}
    </div>

    <div v-else-if="!taskStore.hasTasks" class="state-block">暂无任务，点击上方按钮创建一个新任务。</div>

    <ul v-else class="task-list">
      <li
        v-for="task in taskStore.taskList"
        :key="task.id"
        :class="['task-item', { active: task.id === taskStore.currentTaskId }]"
        @click="taskStore.selectTask(task.id)"
      >
        <p class="task-title">{{ task.title }}</p>
        <p class="task-meta">{{ task.language }} · {{ formatUpdatedAt(task.updated_at) }}</p>
        <div class="task-actions">
          <span class="task-status">{{ task.status }}</span>
          <button
            type="button"
            class="delete-btn"
            :disabled="taskStore.deletingTaskId === task.id"
            @click.stop="taskStore.deleteTask(task.id)"
          >
            {{ taskStore.deletingTaskId === task.id ? '删除中...' : '删除' }}
          </button>
        </div>
      </li>
    </ul>
  </aside>
</template>

<script setup lang="ts">
import { useTaskStore } from '@/stores/task'

const taskStore = useTaskStore()

function formatUpdatedAt(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

async function handleCreateTask() {
  const nextIndex = taskStore.taskList.length + 1
  await taskStore.createTask({
    title: `新建任务 ${nextIndex}`,
    requirement_text: '请在这里描述你的代码需求，后续将接入真实任务创建流程。',
    language: 'Python',
    model_provider: 'qwen',
    model_name: 'qwen-plus'
  })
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

.sidebar {
  padding: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-header h2 {
  margin: 0;
  font-size: 16px;
  color: #0f172a;
}

.primary-btn {
  height: 32px;
  padding: 0 12px;
  border: none;
  border-radius: 10px;
  background: #2563eb;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}

.primary-btn:hover {
  background: #1d4ed8;
}

.task-list {
  margin: 0;
  padding: 0;
  list-style: none;
  overflow: auto;
  display: grid;
  gap: 10px;
}

.state-block {
  min-height: 120px;
  border: 1px dashed #dbe3ef;
  border-radius: 10px;
  padding: 16px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.6;
  background: #f8fbff;
}

.state-error {
  color: #b91c1c;
  border-color: #fecaca;
  background: #fff5f5;
}

.task-item {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 12px;
  cursor: pointer;
  background: #fff;
  transition: all 0.2s ease;
}

.task-item:hover {
  border-color: #93c5fd;
  box-shadow: 0 6px 12px rgba(37, 99, 235, 0.1);
}

.task-item.active {
  border-color: #2563eb;
  background: #eff6ff;
}

.task-title {
  margin: 0;
  font-size: 14px;
  color: #0f172a;
}

.task-meta {
  margin: 6px 0 0;
  font-size: 12px;
  color: #64748b;
}

.task-status {
  display: inline-flex;
  margin-top: 8px;
  padding: 2px 8px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #475569;
  font-size: 11px;
  font-weight: 600;
}

.task-actions {
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.delete-btn {
  height: 24px;
  border: 1px solid #fecaca;
  border-radius: 8px;
  background: #fff5f5;
  color: #b91c1c;
  font-size: 11px;
  font-weight: 600;
  padding: 0 8px;
  cursor: pointer;
}

.delete-btn:hover {
  background: #ffe4e6;
}

.delete-btn:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}
</style>
