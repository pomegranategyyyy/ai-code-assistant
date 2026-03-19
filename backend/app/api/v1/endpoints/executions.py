from fastapi import APIRouter

router = APIRouter()


@router.get("/")
def placeholder() -> dict[str, str]:
    return {"module": "executions", "status": "todo"}
