<template>
  <header class="toolbar">
    <div class="brand">
      <div class="brand-dot" aria-hidden="true"></div>
      <div>
        <h1 class="title">AI Code Assistant</h1>
        <p class="subtitle">工作台</p>
      </div>
    </div>

    <div class="actions">
      <span class="user">{{ userName }}</span>
      <button type="button" class="logout-btn" @click="$emit('logout')">退出登录</button>
    </div>
  </header>
</template>

<script setup lang="ts">
defineProps<{
  userName: string
}>()

defineEmits<{
  logout: []
}>()
</script>

<style scoped>
.toolbar {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 18px;
  border-bottom: 1px solid #dbe3ef;
  background: linear-gradient(180deg, #ffffff 0%, #f9fbff 100%);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-dot {
  width: 12px;
  height: 12px;
  border-radius: 4px;
  background: linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%);
  box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.12);
}

.title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}

.subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: #64748b;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user {
  color: #334155;
  font-size: 14px;
}

.logout-btn {
  height: 34px;
  border-radius: 10px;
  border: 1px solid #fca5a5;
  background: #fff5f5;
  color: #b91c1c;
  padding: 0 12px;
  cursor: pointer;
}

.logout-btn:hover {
  background: #ffe7e7;
}
</style>
