import axios, { AxiosError } from 'axios'

const request = axios.create({
	baseURL: '/api/v1',
	timeout: 15000
})

request.interceptors.request.use((config) => {
	const token = localStorage.getItem('access_token')
	if (token) {
		config.headers = config.headers ?? {}
		config.headers.Authorization = `Bearer ${token}`
	}
	return config
})

request.interceptors.response.use(
	(response) => response,
	(error: AxiosError<{ detail?: string }>) => {
		if (error.response?.status === 401) {
			localStorage.removeItem('access_token')
			localStorage.removeItem('auth_user')
			const currentPath = window.location.pathname
			if (currentPath !== '/login' && currentPath !== '/register') {
				window.location.replace('/login')
			}
		}
		return Promise.reject(error)
	}
)

export default request
