from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import Base, TimestampMixin

if TYPE_CHECKING:
	from app.models.task import Task
	from app.models.task_version import TaskVersion


class Execution(Base, TimestampMixin):
	__tablename__ = "executions"

	id: Mapped[int] = mapped_column(primary_key=True, index=True)
	task_id: Mapped[int] = mapped_column(ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False)
	version_id: Mapped[int | None] = mapped_column(
		ForeignKey("task_versions.id", ondelete="SET NULL"),
		nullable=True,
	)
	status: Mapped[str] = mapped_column(nullable=False, default="pending")
	stdout: Mapped[str | None] = mapped_column(Text, nullable=True)
	stderr: Mapped[str | None] = mapped_column(Text, nullable=True)
	exit_code: Mapped[int | None] = mapped_column(nullable=True)
	duration_ms: Mapped[int | None] = mapped_column(nullable=True)

	task: Mapped["Task"] = relationship(back_populates="executions")
	version: Mapped["TaskVersion | None"] = relationship(back_populates="executions")
