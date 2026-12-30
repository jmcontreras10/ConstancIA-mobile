from fastapi import APIRouter

from app.core.auth import Session
from app.core.errors import not_implemented

from .models import Alternatives, AlternativesRequest, Coaching, CoachingRequest, Usage

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/exercise-alternatives")
async def suggest_alternatives(body: AlternativesRequest, session: Session) -> Alternatives:
    """What to do when a machine is taken. Only exercises of the catalog."""
    raise not_implemented()


@router.post("/coaching")
async def coach(body: CoachingRequest, session: Session) -> Coaching:
    """What the last weeks show and what to try next. Never medical advice."""
    raise not_implemented()


@router.get("/usage")
async def get_usage(session: Session) -> Usage:
    """What this account used today."""
    raise not_implemented()
