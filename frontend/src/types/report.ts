export interface ReportUrlPayload {
  task_id: number
  mode: 'url'
  download_url: string
  file_name: string
  expires_at?: string | null
}

export interface ReportApiEnvelope<T> {
  code: number
  message: string
  data: T
}

export type ReportDownloadResult =
  | {
      mode: 'blob'
      fileName: string
      mimeType: string
      blob: Blob
    }
  | {
      mode: 'url'
      fileName: string
      url: string
    }
