export interface UserPublic {
	id: number
	username: string
	nickname: string | null
	avatar_url: string | null
}

export interface RegisterRequest {
	username: string
	password: string
	email?: string
	phone?: string
	nickname?: string
}

export interface LoginRequest {
	username: string
	password: string
}

export interface TokenPayload {
	access_token: string
	token_type: string
}

export interface LoginResponse {
	token: TokenPayload
	user: UserPublic
}
