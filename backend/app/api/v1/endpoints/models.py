from fastapi import APIRouter

router = APIRouter()


@router.get("/")
def placeholder() -> dict[str, str]:
    return {"module": "models", "status": "todo"}
