from typing import Annotated

from fastapi import APIRouter, Query

from app.core.auth import Session
from app.core.errors import not_implemented

from .models import ChangesPage, Push, PushResults

router = APIRouter(prefix="/sync", tags=["sync"])


@router.get("/changes")
async def pull(
    session: Session,
    documents_version: Annotated[int, Query(alias="documentsVersion")],
    after: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=500)] = 500,
) -> ChangesPage:
    """What changed after a cursor, oldest first. From 0, it restores everything."""
    raise not_implemented()


@router.post("/changes")
async def push(body: Push, session: Session) -> PushResults:
    """Saves the changes made on the phone, in order."""
    raise not_implemented()
