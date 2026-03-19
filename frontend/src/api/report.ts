import { isAxiosError } from 'axios'
import request from '@/utils/request'
import type { ReportApiEnvelope, ReportDownloadResult, ReportUrlPayload } from '@/types/report'

function parseContentDispositionFileName(contentDisposition: string | undefined): string | null {
  if (!contentDisposition) {
    return null
  }

  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition)
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1])
    } catch {
      return utf8Match[1]
    }
  }

  const plainMatch = /filename="?([^";]+)"?/i.exec(contentDisposition)
  if (plainMatch?.[1]) {
    return plainMatch[1]
  }

  return null
}

function unwrapEnvelope<T>(payload: T | ReportApiEnvelope<T>): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return payload.data
  }
  return payload as T
}

function normalizeUrlResult(payload: unknown): { url: string; fileName: string } {
  const unwrapped = unwrapEnvelope(payload as ReportUrlPayload | ReportApiEnvelope<ReportUrlPayload>)
  if (!unwrapped || typeof unwrapped !== 'object') {
    throw new Error('报告接口返回结构异常：缺少对象数据')
  }

  const source = unwrapped as unknown as Record<string, unknown>
  const url = typeof source.download_url === 'string' ? source.download_url : typeof source.url === 'string' ? source.url : ''
  if (!url) {
    throw new Error('报告接口返回结构异常：缺少下载地址')
  }

  const fileName =
    (typeof source.file_name === 'string' && source.file_name) ||
    (typeof source.filename === 'string' && source.filename) ||
    `task-report-${Date.now()}.txt`

  return {
    url,
    fileName
  }
}

function buildMockReportBlob(taskId: number): ReportDownloadResult {
  const content = [
    'AI Code Assistant Report',
    `task_id: ${taskId}`,
    `generated_at: ${new Date().toISOString()}`,
    'source: frontend mock fallback',
    'summary: report endpoint is temporarily unavailable'
  ].join('\n')

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  return {
    mode: 'blob',
    fileName: `task-${taskId}-testing-report.txt`,
    mimeType: 'text/plain;charset=utf-8',
    blob
  }
}

export async function downloadTaskReportApi(taskId: number): Promise<ReportDownloadResult> {
  try {
    const response = await request.get(`/reports/tasks/${taskId}/download`, {
      params: { response_mode: 'blob', file_format: 'txt' },
      responseType: 'blob'
    })

    const mimeType = response.headers['content-type'] ?? 'application/octet-stream'
    const fromHeader = parseContentDispositionFileName(response.headers['content-disposition'])
    const fallbackName = `task-${taskId}-testing-report.txt`

    if (mimeType.includes('application/json')) {
      const text = await response.data.text()
      const parsed = JSON.parse(text)
      const normalized = normalizeUrlResult(parsed)
      return {
        mode: 'url',
        url: normalized.url,
        fileName: normalized.fileName
      }
    }

    return {
      mode: 'blob',
      fileName: fromHeader ?? fallbackName,
      mimeType,
      blob: response.data as Blob
    }
  } catch (error) {
    if (!isAxiosError(error)) {
      throw error
    }

    return buildMockReportBlob(taskId)
  }
}

export function triggerReportDownload(result: ReportDownloadResult) {
  const link = document.createElement('a')
  link.style.display = 'none'
  link.download = result.fileName

  let revokeUrl: string | null = null

  if (result.mode === 'blob') {
    const objectUrl = URL.createObjectURL(result.blob)
    revokeUrl = objectUrl
    link.href = objectUrl
  } else {
    link.href = result.url
  }

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  if (revokeUrl) {
    setTimeout(() => {
      URL.revokeObjectURL(revokeUrl as string)
    }, 0)
  }
}
