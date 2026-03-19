from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import Base, TimestampMixin, UpdatedAtMixin

if TYPE_CHECKING:
	from app.models.execution import Execution
	from app.models.task import Task
	from app.models.test_result import TestingResult


class TaskVersion(Base, TimestampMixin, UpdatedAtMixin):
	__tablename__ = "task_versions"
	__table_args__ = (
		UniqueConstraint("task_id", "version_index", name="uq_task_versions_task_id_version_index"),
	)

	id: Mapped[int] = mapped_column(primary_key=True, index=True)
	task_id: Mapped[int] = mapped_column(ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False)
	version_index: Mapped[int] = mapped_column(nullable=False, default=1)
	source: Mapped[str | None] = mapped_column(nullable=True)
	note: Mapped[str | None] = mapped_column(Text, nullable=True)
	code_snapshot: Mapped[str | None] = mapped_column(Text, nullable=True)

	task: Mapped["Task"] = relationship(back_populates="versions", foreign_keys=[task_id])
	executions: Mapped[list["Execution"]] = relationship(back_populates="version")
	testing_results: Mapped[list["TestingResult"]] = relationship(back_populates="version")
