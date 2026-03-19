from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings


def _build_connect_args(database_url: str) -> dict[str, bool]:
	if database_url.startswith("sqlite"):
		return {"check_same_thread": False}
	return {}


engine = create_engine(
	settings.DATABASE_URL,
	pool_pre_ping=True,
	connect_args=_build_connect_args(settings.DATABASE_URL),
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, class_=Session)


def get_db() -> Generator[Session, None, None]:
	db = SessionLocal()
	try:
		yield db
	finally:
		db.close()
