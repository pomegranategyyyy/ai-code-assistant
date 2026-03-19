from fastapi import APIRouter
from app.api.v1.endpoints import auth, models, tasks, executions, reports

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(models.router, prefix="/models", tags=["models"])
api_router.include_router(tasks.router, prefix="/tasks", tags=["tasks"])
api_router.include_router(executions.router, prefix="/executions", tags=["executions"])
api_router.include_router(reports.router, prefix="/reports", tags=["reports"])
