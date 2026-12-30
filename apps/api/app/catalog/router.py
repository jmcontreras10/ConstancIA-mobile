from typing import Annotated

from fastapi import APIRouter, Header

from app.core.errors import not_implemented

from .models import Catalog

router = APIRouter(tags=["catalog"])


@router.get(
    "/catalog",
    response_model_exclude_none=True,
    responses={304: {"description": "The phone already has the latest one"}},
)
async def get_catalog(if_none_match: Annotated[str | None, Header()] = None) -> Catalog:
    """The whole catalog, without logging in. Its `ETag` is the version in quotes, as in `"2"`."""
    raise not_implemented()
