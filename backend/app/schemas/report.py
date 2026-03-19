from pydantic import BaseModel, Field


class ReportDownloadMeta(BaseModel):
	task_id: int = Field(..., description="Task ID")
	mode: str = Field(..., description="Response mode: blob or url")
	download_url: str | None = Field(default=None, description="Download URL when mode=url")
	file_name: str = Field(..., description="Report file name")
	expires_at: str | None = Field(default=None, description="Optional url expiration time")


class ReportEnvelope(BaseModel):
	code: int = 0
	message: str = "ok"
	data: ReportDownloadMeta
