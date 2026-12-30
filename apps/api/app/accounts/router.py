from fastapi import APIRouter

from app.core.auth import Session
from app.core.errors import not_implemented

from .models import (
    Account,
    AccountDeletion,
    Credentials,
    NewAccount,
    PasswordChange,
    SessionCreated,
)

router = APIRouter(tags=["accounts"])


@router.post("/accounts", status_code=201)
async def create_account(body: NewAccount) -> SessionCreated:
    """Creates an account and logs in."""
    raise not_implemented()


@router.post("/sessions", status_code=201)
async def log_in(body: Credentials) -> SessionCreated:
    raise not_implemented()


@router.delete("/sessions/current", status_code=204)
async def log_out(session: Session) -> None:
    """Ends this session only. The data stays on the phone and on the server."""
    raise not_implemented()


@router.get("/account")
async def get_account(session: Session) -> Account:
    raise not_implemented()


@router.post("/account/password", status_code=204)
async def change_password(body: PasswordChange, session: Session) -> None:
    """Ends every other session."""
    raise not_implemented()


@router.post("/account/deletion", status_code=204)
async def delete_account(body: AccountDeletion, session: Session) -> None:
    """Deletes the account and everything the server has of it, at once and for good."""
    raise not_implemented()
