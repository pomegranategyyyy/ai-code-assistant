<template>
  <div class="workspace-page">
    <WorkspaceToolbar
      :user-name="authStore.user?.nickname || authStore.user?.username || '用户'"
      @logout="handleLogout"
    />

    <div class="workspace-content">
      <div class="workspace-shell">
        <div class="workspace-grid">
          <TaskSidebar class="grid-item sidebar" />
          <PromptPanel class="grid-item prompt" />
          <CodeWorkspace class="grid-item code" />
        </div>

        <AnalysisWorkbench class="analysis-section" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useTaskStore } from '@/stores/task'
import WorkspaceToolbar from '@/components/workspace/WorkspaceToolbar.vue'
import TaskSidebar from '@/components/workspace/TaskSidebar.vue'
import PromptPanel from '@/components/workspace/PromptPanel.vue'
import CodeWorkspace from '@/components/workspace/CodeWorkspace.vue'
import AnalysisWorkbench from '@/components/workspace/AnalysisWorkbench.vue'

const authStore = useAuthStore()
const taskStore = useTaskStore()

onMounted(async () => {
  await taskStore.fetchTaskList()
  if (taskStore.taskList.length > 0 && taskStore.currentTaskId == null) {
    await taskStore.selectTask(taskStore.taskList[0].id)
  }
})

async function handleLogout() {
  await authStore.logoutAction()
  window.location.replace('/login')
}
</script>

<style scoped>
.workspace-page {
  height: 100vh;
  display: grid;
  grid-template-rows: 60px 1fr;
  background: linear-gradient(180deg, #f8fbff 0%, #f2f6fc 100%);
}

.workspace-content {
  padding: 14px;
  min-height: 0;
  overflow: auto;
}

.workspace-shell {
  min-height: 100%;
  display: grid;
  grid-template-rows: minmax(460px, 1fr) minmax(300px, auto);
  gap: 14px;
}

.workspace-grid {
  display: grid;
  grid-template-columns: 280px minmax(320px, 1fr) minmax(360px, 1.1fr);
  gap: 12px;
  min-height: 0;
}

.grid-item {
  min-width: 0;
  min-height: 0;
}

.analysis-section {
  min-width: 0;
}

@media (max-width: 1280px) {
  .workspace-grid {
    grid-template-columns: 240px minmax(280px, 1fr) minmax(320px, 1fr);
  }
}

@media (max-width: 1024px) {
  .workspace-grid {
    grid-template-columns: 220px 1fr;
    grid-template-areas:
      'sidebar prompt'
      'sidebar code';
  }

  .sidebar {
    grid-area: sidebar;
  }

  .prompt {
    grid-area: prompt;
  }

  .code {
    grid-area: code;
  }
}

@media (max-width: 860px) {
  .workspace-page {
    height: auto;
    min-height: 100vh;
    grid-template-rows: 60px auto;
  }

  .workspace-shell {
    grid-template-rows: auto auto;
  }

  .workspace-grid {
    grid-template-columns: 1fr;
    grid-template-areas:
      'sidebar'
      'prompt'
      'code';
  }

  .workspace-content {
    padding: 12px;
  }
}
</style>
