from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI
from pydantic import BaseModel

from .accounts.router import router as accounts
from .ai.router import router as ai
from .catalog.router import router as catalog
from .core.config import settings
from .core.db import Db, connect
from .core.errors import ErrorResponse, add_error_handlers
from .sync.router import router as sync


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    async with connect(settings.mongo_url) as client:
        app.state.database = client[settings.mongo_database]
        yield


errors: dict[int | str, dict[str, Any]] = {
    "4XX": {"model": ErrorResponse},
    # Named apart, or FastAPI documents its own shape for it.
    422: {"model": ErrorResponse},
    "5XX": {"model": ErrorResponse},
}
app = FastAPI(title="ConstancIA API", version="1", lifespan=lifespan, responses=errors)
add_error_handlers(app)


class Health(BaseModel):
    status: str = "ok"


@app.get("/health", tags=["health"])
async def health(db: Db) -> Health:
    """Answers only if the database does too."""
    await db.command("ping")
    return Health()


for router in (accounts, sync, catalog, ai):
    app.include_router(router, prefix="/v1")
