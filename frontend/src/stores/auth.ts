import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getCurrentUser, login, logout, register } from '@/api/auth'
import type { LoginRequest, RegisterRequest, UserPublic } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
	const token = ref<string>(localStorage.getItem('access_token') || '')
	const user = ref<UserPublic | null>(null)
	const initialized = ref(false)

	const isAuthenticated = computed(() => Boolean(token.value))

	function setSession(nextToken: string, nextUser: UserPublic | null) {
		token.value = nextToken
		user.value = nextUser
		if (nextToken) {
			localStorage.setItem('access_token', nextToken)
		} else {
			localStorage.removeItem('access_token')
		}
		if (nextUser) {
			localStorage.setItem('auth_user', JSON.stringify(nextUser))
		} else {
			localStorage.removeItem('auth_user')
		}
	}

	async function initSession() {
		if (initialized.value) {
			return
		}

		const cachedUser = localStorage.getItem('auth_user')
		if (cachedUser && !user.value) {
			try {
				user.value = JSON.parse(cachedUser) as UserPublic
			} catch {
				localStorage.removeItem('auth_user')
			}
		}

		if (!token.value) {
			initialized.value = true
			return
		}

		try {
			user.value = await getCurrentUser()
			localStorage.setItem('auth_user', JSON.stringify(user.value))
		} catch {
			setSession('', null)
		} finally {
			initialized.value = true
		}
	}

	async function loginAction(payload: LoginRequest) {
		const result = await login(payload)
		setSession(result.token.access_token, result.user)
	}

	async function registerAction(payload: RegisterRequest) {
		await register(payload)
	}

	async function logoutAction() {
		try {
			if (token.value) {
				await logout()
			}
		} finally {
			setSession('', null)
		}
	}

	return {
		token,
		user,
		initialized,
		isAuthenticated,
		initSession,
		loginAction,
		registerAction,
		logoutAction
	}
})
