from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import Response

from app.schemas.report import ReportDownloadMeta, ReportEnvelope

router = APIRouter()


def _build_report_filename(task_id: int, file_format: Literal["txt", "json"]) -> str:
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    return f"task-{task_id}-testing-report-{timestamp}.{file_format}"


def _build_report_text(task_id: int) -> str:
    now = datetime.now(timezone.utc).isoformat()
    lines = [
        "AI Code Assistant Testing Report",
        f"task_id: {task_id}",
        f"generated_at: {now}",
        "",
        "summary:",
        "- report endpoint is integrated and ready for frontend download flow",
        "- this report file can be replaced by real persisted test analytics later"
    ]
    return "\n".join(lines)


@router.get("/", response_model=dict[str, str])
def placeholder() -> dict[str, str]:
    return {"module": "reports", "status": "ready"}


@router.get("/tasks/{task_id}/download")
def download_task_report(
    request: Request,
    task_id: int,
    response_mode: Literal["blob", "url"] = Query(default="blob"),
    file_format: Literal["txt", "json"] = Query(default="txt")
):
    if task_id <= 0:
        raise HTTPException(status_code=400, detail="Invalid task id")

    filename = _build_report_filename(task_id, file_format)

    if response_mode == "url":
        relative_url = f"/api/v1/reports/tasks/{task_id}/download?response_mode=blob&file_format={file_format}"
        return ReportEnvelope(
            code=0,
            message="ok",
            data=ReportDownloadMeta(
                task_id=task_id,
                mode="url",
                download_url=str(request.base_url).rstrip("/") + relative_url,
                file_name=filename
            )
        )

    content = _build_report_text(task_id)
    if file_format == "json":
        media_type = "application/json; charset=utf-8"
        payload = (
            "{\n"
            f"  \"task_id\": {task_id},\n"
            f"  \"generated_at\": \"{datetime.now(timezone.utc).isoformat()}\",\n"
            "  \"summary\": \"Report download endpoint integrated\"\n"
            "}\n"
        )
        body = payload.encode("utf-8")
    else:
        media_type = "text/plain; charset=utf-8"
        body = content.encode("utf-8")

    headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
    return Response(content=body, media_type=media_type, headers=headers)
