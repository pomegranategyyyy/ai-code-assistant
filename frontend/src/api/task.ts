import request from '@/utils/request'
import type { ApiEnvelope, CreateTaskPayload, TaskDetail, TaskListItem } from '@/types/task'

const mockTaskDetails: TaskDetail[] = [
	{
		id: 1,
		title: '冒泡排序算法实现',
		requirement_text: '请使用 Python 实现一个带输入校验与异常处理的冒泡排序函数，并输出排序结果。',
		language: 'Python',
		model_provider: 'qwen',
		model_name: 'qwen-plus',
		status: 'draft',
		latest_version_id: 101,
		created_at: '2026-03-17T09:20:00+08:00',
		updated_at: '2026-03-17T10:21:00+08:00',
		latest_code: 'def bubble_sort(numbers):\n    if not isinstance(numbers, list):\n        raise TypeError("numbers must be a list")\n\n    items = numbers[:]\n    for i in range(len(items)):\n        for j in range(0, len(items) - i - 1):\n            if items[j] > items[j + 1]:\n                items[j], items[j + 1] = items[j + 1], items[j]\n    return items\n',
		latest_output: '最近一次运行输出将在这里展示。\n\n当前任务处于草稿状态，尚未触发真实运行。'
	},
	{
		id: 2,
		title: '待办清单小程序',
		requirement_text: '使用 JavaScript 编写一个待办事项管理模块，支持新增、完成与本地缓存。',
		language: 'JavaScript',
		model_provider: 'wenxin',
		model_name: 'ernie-4.0',
		status: 'generated',
		latest_version_id: 102,
		created_at: '2026-03-17T08:20:00+08:00',
		updated_at: '2026-03-17T09:03:00+08:00',
		latest_code: 'export function createTodoStore() {\n  return {\n    items: [],\n    add(item) {\n      this.items.push({ text: item, done: false })\n    }\n  }\n}\n',
		latest_output: '输出面板占位：待办应用最近一次运行结果将展示于此。'
	},
	{
		id: 3,
		title: '学生成绩统计工具',
		requirement_text: '用 Java 实现一个学生成绩统计工具，输出平均分、最高分和班级排名。',
		language: 'Java',
		model_provider: 'deepseek',
		model_name: 'deepseek-chat',
		status: 'draft',
		latest_version_id: 103,
		created_at: '2026-03-16T17:10:00+08:00',
		updated_at: '2026-03-16T18:42:00+08:00',
		latest_code: 'public class ScoreAnalyzer {\n    public static void main(String[] args) {\n        System.out.println("Score analyzer placeholder");\n    }\n}\n',
		latest_output: '输出面板占位：Java 代码运行日志将在这里展示。'
	}
]

let mockSeed = 1000

function unwrapApiEnvelope<T>(payload: T | ApiEnvelope<T> | { items?: T }): T {
	if (payload && typeof payload === 'object' && 'data' in payload) {
		return payload.data
	}
	return payload as T
}

function toTaskList(items: TaskDetail[]): TaskListItem[] {
	return items.map((item) => ({
		id: item.id,
		title: item.title,
		language: item.language,
		model_provider: item.model_provider,
		status: item.status,
		updated_at: item.updated_at
	}))
}

export async function fetchTaskListApi(): Promise<TaskListItem[]> {
	try {
		const response = await request.get('/tasks')
		const data = unwrapApiEnvelope<TaskListItem[] | { items: TaskListItem[] }>(response.data)
		if (Array.isArray(data)) {
			return data
		}
		if (data && Array.isArray(data.items)) {
			return data.items
		}
		return []
	} catch {
		return toTaskList(mockTaskDetails)
	}
}

export async function fetchTaskDetailApi(taskId: number): Promise<TaskDetail> {
	try {
		const response = await request.get(`/tasks/${taskId}`)
		return unwrapApiEnvelope<TaskDetail>(response.data)
	} catch {
		const matched = mockTaskDetails.find((item) => item.id === taskId)
		if (matched) {
			return matched
		}
		throw new Error('任务不存在')
	}
}

export async function createTaskApi(payload: CreateTaskPayload): Promise<TaskDetail> {
	try {
		const response = await request.post('/tasks', payload)
		const data = unwrapApiEnvelope<Partial<TaskDetail> & { id?: number }>(response.data)
		return {
			id: data.id ?? Date.now(),
			title: data.title ?? payload.title,
			requirement_text: data.requirement_text ?? payload.requirement_text,
			language: data.language ?? payload.language,
			model_provider: data.model_provider ?? payload.model_provider,
			model_name: data.model_name ?? payload.model_name,
			status: data.status ?? 'draft',
			latest_version_id: data.latest_version_id ?? null,
			created_at: data.created_at ?? new Date().toISOString(),
			updated_at: data.updated_at ?? new Date().toISOString(),
			latest_code: data.latest_code ?? '// 新建任务后，代码将在这里展示\n',
			latest_output: data.latest_output ?? '输出面板占位：新建任务尚未运行。'
		}
	} catch {
		mockSeed += 1
		const created: TaskDetail = {
			id: mockSeed,
			title: payload.title,
			requirement_text: payload.requirement_text,
			language: payload.language,
			model_provider: payload.model_provider,
			model_name: payload.model_name,
			status: 'draft',
			latest_version_id: null,
			created_at: new Date().toISOString(),
			updated_at: new Date().toISOString(),
			latest_code: '// 新建任务代码占位\n// 后续会在这里接入真实版本数据\n',
			latest_output: '输出面板占位：这是一个新建任务，尚未产生真实运行结果。'
		}
		mockTaskDetails.unshift(created)
		return created
	}
}

export async function deleteTaskApi(taskId: number): Promise<void> {
	try {
		await request.delete(`/tasks/${taskId}`)
	} catch {
		const index = mockTaskDetails.findIndex((item) => item.id === taskId)
		if (index >= 0) {
			mockTaskDetails.splice(index, 1)
			return
		}
		throw new Error('任务删除失败')
	}
}
