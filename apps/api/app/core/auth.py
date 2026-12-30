from datetime import UTC, datetime
from hashlib import sha256
from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from .db import Db
from .errors import ApiError

_bearer = HTTPBearer(auto_error=False, description="The token received when logging in")


class CurrentSession(BaseModel):
    """Who is asking. Every area gets the account from here, never from the request body."""

    account_id: str
    token_hash: str


def hash_token(token: str) -> str:
    """Only this is stored. The token is random and long, so it needs no slow hash."""
    return sha256(token.encode()).hexdigest()


async def get_current_session(
    db: Db, credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]
) -> CurrentSession:
    if credentials:
        token_hash = hash_token(credentials.credentials)
        session = await db.sessions.find_one(
            {"_id": token_hash, "expiresAt": {"$gt": datetime.now(UTC)}}
        )
        if session:
            return CurrentSession(account_id=session["accountId"], token_hash=token_hash)
    raise ApiError(401, "unauthorized", "Log in first", {"WWW-Authenticate": "Bearer"})


type Session = Annotated[CurrentSession, Depends(get_current_session)]
