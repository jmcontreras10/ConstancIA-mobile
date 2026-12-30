from datetime import UTC, datetime, timedelta

from httpx import AsyncClient

from app.core.auth import hash_token
from app.core.db import Database


async def test_health_reaches_the_database(api: AsyncClient) -> None:
    response = await api.get("/health")
    assert (response.status_code, response.json()) == (200, {"status": "ok"})


async def test_an_unknown_address_uses_the_same_error_shape(api: AsyncClient) -> None:
    response = await api.get("/nothing")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


async def test_an_invalid_request_never_repeats_what_was_sent(api: AsyncClient) -> None:
    response = await api.post("/v1/accounts", json={"email": "a@example.com", "password": "short"})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "invalid_request"
    assert "short" not in response.text


async def test_only_a_current_session_gets_in(api: AsyncClient, db: Database) -> None:
    now = datetime.now(UTC)
    for token, expires in (("good", now + timedelta(days=1)), ("old", now - timedelta(days=1))):
        await db.sessions.insert_one(
            {"_id": hash_token(token), "accountId": "a1", "expiresAt": expires}
        )

    async def status(token: str | None) -> int:
        headers = {"Authorization": f"Bearer {token}"} if token else {}
        return (await api.get("/v1/account", headers=headers)).status_code

    assert await status(None) == 401
    assert await status("invented") == 401
    assert await status("old") == 401
    # Past the door, where nothing is built yet.
    assert await status("good") == 501


async def test_a_transaction_saves_everything_or_nothing(db: Database) -> None:
    async with db.client.start_session() as session:
        async with await session.start_transaction():
            await db.things.insert_one({"_id": "1"}, session=session)
            await session.abort_transaction()
    assert await db.things.count_documents({}) == 0
