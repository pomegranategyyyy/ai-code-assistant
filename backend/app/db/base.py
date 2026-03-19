from app.db.base_class import Base

# Import all models here so Alembic can discover metadata.
from app.models.error_log import ErrorLog  # noqa: F401
from app.models.execution import Execution  # noqa: F401
from app.models.task import Task  # noqa: F401
from app.models.task_version import TaskVersion  # noqa: F401
from app.models.test_case import TestingCase  # noqa: F401
from app.models.test_result import TestingResult  # noqa: F401
from app.models.user import User  # noqa: F401
