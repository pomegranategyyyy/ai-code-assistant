from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.task import Task


class ErrorLog(Base, TimestampMixin):
    __tablename__ = "error_logs"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    task_id: Mapped[int | None] = mapped_column(
        ForeignKey("tasks.id", ondelete="SET NULL"),
        nullable=True,
    )
    source: Mapped[str] = mapped_column(nullable=False)
    error_type: Mapped[str | None] = mapped_column(nullable=True)
    message: Mapped[str] = mapped_column(Text, nullable=False)

    task: Mapped["Task | None"] = relationship(back_populates="error_logs")