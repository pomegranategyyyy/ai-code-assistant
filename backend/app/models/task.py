from typing import TYPE_CHECKING

from sqlalchemy import Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import Base, TimestampMixin, UpdatedAtMixin

if TYPE_CHECKING:
	from app.models.error_log import ErrorLog
	from app.models.execution import Execution
	from app.models.task_version import TaskVersion
	from app.models.test_result import TestingResult


class Task(Base, TimestampMixin, UpdatedAtMixin):
	__tablename__ = "tasks"

	id: Mapped[int] = mapped_column(primary_key=True, index=True)
	title: Mapped[str] = mapped_column(nullable=False)
	requirement_text: Mapped[str | None] = mapped_column(Text, nullable=True)
	language: Mapped[str | None] = mapped_column(nullable=True)
	model_provider: Mapped[str | None] = mapped_column(nullable=True)
	model_name: Mapped[str | None] = mapped_column(nullable=True)
	status: Mapped[str] = mapped_column(nullable=False, default="draft")
	latest_version_id: Mapped[int | None] = mapped_column(nullable=True)
	latest_code: Mapped[str | None] = mapped_column(Text, nullable=True)
	latest_output: Mapped[str | None] = mapped_column(Text, nullable=True)

	versions: Mapped[list["TaskVersion"]] = relationship(
		back_populates="task",
		cascade="all, delete-orphan",
		foreign_keys="TaskVersion.task_id",
	)
	executions: Mapped[list["Execution"]] = relationship(
		back_populates="task",
		cascade="all, delete-orphan",
	)
	testing_results: Mapped[list["TestingResult"]] = relationship(
		back_populates="task",
		cascade="all, delete-orphan",
	)
	error_logs: Mapped[list["ErrorLog"]] = relationship(
		back_populates="task",
		cascade="all, delete-orphan",
	)
