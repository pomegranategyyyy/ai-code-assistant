<template>
	<AuthShell
		title="欢迎登录"
		subtitle="登录后继续使用智能代码生成与执行功能"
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
				<el-input v-model="form.username" placeholder="请输入用户名" clearable />
			</el-form-item>

			<el-form-item label="密码" prop="password">
				<el-input v-model="form.password" type="password" show-password placeholder="请输入密码" clearable />
			</el-form-item>

			<el-button type="primary" :loading="loading" class="auth-submit" @click="handleLogin">
				登录
			</el-button>
		</el-form>

		<template #footer>
			还没有账号？
			<router-link to="/register">立即注册</router-link>
		</template>
	</AuthShell>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AuthShell from '@/components/common/AuthShell.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const formRef = ref<FormInstance>()
const loading = ref(false)
const submitError = ref('')
const form = reactive({
	username: '',
	password: ''
})

const rules: FormRules = {
	username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
	password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

async function handleLogin() {
	const valid = await formRef.value?.validate().catch(() => false)
	if (!valid) {
		return
	}

	loading.value = true
	submitError.value = ''
	try {
		await authStore.loginAction(form)
		ElMessage.success('登录成功')
		const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/workspace'
		await router.replace(redirect)
	} catch (error: any) {
		const backendMessage = error?.response?.data?.detail
		submitError.value = backendMessage || '登录失败，请检查用户名和密码'
	} finally {
		loading.value = false
	}
}
</script>
