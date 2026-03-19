from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import Base, TimestampMixin

if TYPE_CHECKING:
	from app.models.test_result import TestingResult


class TestingCase(Base, TimestampMixin):
	__tablename__ = "testing_cases"

	id: Mapped[int] = mapped_column(primary_key=True, index=True)
	testing_result_id: Mapped[int] = mapped_column(
		ForeignKey("testing_results.id", ondelete="CASCADE"),
		nullable=False,
	)
	case_name: Mapped[str] = mapped_column(nullable=False)
	case_status: Mapped[str] = mapped_column(nullable=False, default="pending")
	case_message: Mapped[str | None] = mapped_column(Text, nullable=True)

	testing_result: Mapped["TestingResult"] = relationship(back_populates="cases")
