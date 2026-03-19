<template>
  <AuthShell
    title="创建账号"
    subtitle="创建账号，开始体验 AI 辅助编程工作流"
  >
    <template #alert>
      <el-alert
        v-if="submitError"
        class="auth-error"
        type="error"
        :closable="false"
        show-icon
        :title="submitError"
      />
    </template>

    <el-form class="auth-form" :model="form" :rules="rules" ref="formRef" label-position="top" @submit.prevent>
      <el-form-item label="用户名" prop="username">
        <el-input v-model="form.username" placeholder="至少 3 位" clearable />
      </el-form-item>

      <el-form-item label="邮箱" prop="email">
        <el-input v-model="form.email" placeholder="可选" clearable />
      </el-form-item>

      <el-form-item label="手机号" prop="phone">
        <el-input v-model="form.phone" placeholder="可选" clearable />
      </el-form-item>

      <el-form-item label="昵称" prop="nickname">
        <el-input v-model="form.nickname" placeholder="可选" clearable />
      </el-form-item>

      <el-form-item label="密码" prop="password">
        <el-input v-model="form.password" type="password" show-password placeholder="至少 8 位" clearable />
      </el-form-item>

      <el-form-item label="确认密码" prop="confirmPassword">
        <el-input v-model="form.confirmPassword" type="password" show-password placeholder="请再次输入密码" clearable />
      </el-form-item>

      <el-button type="primary" :loading="loading" class="auth-submit" @click="handleRegister">
        注册
      </el-button>
    </el-form>

    <template #footer>
      已有账号？
      <router-link to="/login">去登录</router-link>
    </template>
  </AuthShell>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AuthShell from '@/components/common/AuthShell.vue'

const router = useRouter()
const authStore = useAuthStore()

const formRef = ref<FormInstance>()
const loading = ref(false)
const submitError = ref('')
const form = reactive({
  username: '',
  email: '',
  phone: '',
  nickname: '',
  password: '',
  confirmPassword: ''
})

const validateConfirmPassword = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (!value) {
    callback(new Error('请再次输入密码'))
    return
  }
  if (value !== form.password) {
    callback(new Error('两次输入的密码不一致'))
    return
  }
  callback()
}

const rules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 50, message: '用户名长度应在 3 到 50 个字符', trigger: 'blur' }
  ],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 8, message: '密码至少 8 位', trigger: 'blur' }
  ],
  confirmPassword: [{ validator: validateConfirmPassword, trigger: 'blur' }]
}

async function handleRegister() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) {
    return
  }

  loading.value = true
  submitError.value = ''
  const payload = {
    username: form.username,
    password: form.password,
    email: form.email || undefined,
    phone: form.phone || undefined,
    nickname: form.nickname || undefined
  }
  try {
    await authStore.registerAction(payload)
    ElMessage.success('注册成功，请登录')
    await router.replace('/login')
  } catch (error: any) {
    const backendMessage = error?.response?.data?.detail
    submitError.value = backendMessage || '注册失败，请稍后重试'
  } finally {
    loading.value = false
  }
}
</script>
