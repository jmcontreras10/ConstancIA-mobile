from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Read from the environment. Every private value is given there, never in the code."""

    mongo_url: str = "mongodb://localhost:27017/?replicaSet=rs0"
    mongo_database: str = "constancia"


settings = Settings()
