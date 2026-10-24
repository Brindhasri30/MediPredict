"""
MediPredict ML Service — configuration settings loaded from environment variables.
"""
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_env: str = "development"
    app_host: str = "0.0.0.0"
    app_port: int = 8000
    log_level: str = "info"
    backend_api_url: str = "http://localhost:8080/api"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
