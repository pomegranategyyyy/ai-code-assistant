from typing import TYPE_CHECKING

from sqlalchemy import Float, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import Base, TimestampMixin

if TYPE_CHECKING:
	from app.models.task import Task
	from app.models.task_version import TaskVersion
	from app.models.test_case import TestingCase


class TestingResult(Base, TimestampMixin):
	__tablename__ = "testing_results"

	id: Mapped[int] = mapped_column(primary_key=True, index=True)
	task_id: Mapped[int] = mapped_column(ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False)
	version_id: Mapped[int | None] = mapped_column(
		ForeignKey("task_versions.id", ondelete="SET NULL"),
		nullable=True,
	)
	status: Mapped[str] = mapped_column(nullable=False, default="pending")
	total_cases: Mapped[int] = mapped_column(nullable=False, default=0)
	passed_cases: Mapped[int] = mapped_column(nullable=False, default=0)
	failed_cases: Mapped[int] = mapped_column(nullable=False, default=0)
	pass_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
	duration_ms: Mapped[int | None] = mapped_column(nullable=True)
	analysis_status: Mapped[str | None] = mapped_column(nullable=True)
	summary: Mapped[str | None] = mapped_column(Text, nullable=True)

	task: Mapped["Task"] = relationship(back_populates="testing_results")
	version: Mapped["TaskVersion | None"] = relationship(back_populates="testing_results")
	cases: Mapped[list["TestingCase"]] = relationship(
		back_populates="testing_result",
		cascade="all, delete-orphan",
	)
