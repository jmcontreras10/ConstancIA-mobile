from collections.abc import AsyncIterator
from uuid import uuid4

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import settings
from app.core.db import Database, connect
from app.main import app


@pytest.fixture
async def db() -> AsyncIterator[Database]:
    """An empty database for each test, deleted at the end."""
    async with connect(settings.mongo_url) as client:
        name = f"test_{uuid4().hex}"
        yield client[name]
        await client.drop_database(name)


@pytest.fixture
async def api(db: Database) -> AsyncIterator[AsyncClient]:
    app.state.database = db
    transport = ASGITransport(app, raise_app_exceptions=False)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client
