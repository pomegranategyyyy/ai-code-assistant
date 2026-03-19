export interface GenerateCodePayload {
  requirement_text: string
  language: string
  model_provider: string
  model_name: string
}

export interface GenerationResult {
  task_id: number
  version_id?: number | null
  status: string
  generated_code: string
  updated_at: string
}

export interface GenerationApiEnvelope {
  code: number
  message: string
  data: GenerationResult
}
