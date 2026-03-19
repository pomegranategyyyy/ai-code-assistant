import request from '@/utils/request'
import type { LoginRequest, LoginResponse, RegisterRequest, UserPublic } from '@/types/auth'

export async function register(payload: RegisterRequest): Promise<UserPublic> {
	const { data } = await request.post<UserPublic>('/auth/register', payload)
	return data
}

export async function login(payload: LoginRequest): Promise<LoginResponse> {
	const { data } = await request.post<LoginResponse>('/auth/login', payload)
	return data
}

export async function getCurrentUser(): Promise<UserPublic> {
	const { data } = await request.get<UserPublic>('/auth/me')
	return data
}

export async function logout(): Promise<void> {
	await request.post('/auth/logout')
}
