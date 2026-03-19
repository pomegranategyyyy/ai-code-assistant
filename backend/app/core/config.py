from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    APP_NAME: str = "AI Code Assistant"
    APP_ENV: str = "development"

    SECRET_KEY: str = "a_very_long_and_secret_key_that_should_be_in_env_file"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7

    DATABASE_URL: str = "sqlite:///./ai_code_assistant.db"


settings = Settings()

