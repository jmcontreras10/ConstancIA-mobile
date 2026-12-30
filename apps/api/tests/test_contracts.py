import json
from pathlib import Path
from typing import Any

import pytest
from pydantic import ValidationError

from app.documents.validate import validate_document
from app.main import app

CONTRACTS = Path("/contracts")
FILES = sorted((CONTRACTS / "documents").glob("*.json"))


def examples(kind: str) -> list[Any]:
    return [
        pytest.param(file.stem, each["doc"], id=f"{file.stem}: {each['why']}")
        for file in FILES
        for each in json.loads(file.read_text())[kind]
    ]


@pytest.mark.parametrize(("collection", "doc"), examples("valid"))
def test_accepts_what_the_app_saves(collection: Any, doc: dict[str, Any]) -> None:
    assert validate_document(collection, doc) == doc


@pytest.mark.parametrize(("collection", "doc"), examples("invalid"))
def test_refuses_what_the_app_refuses(collection: Any, doc: dict[str, Any]) -> None:
    with pytest.raises(ValidationError):
        validate_document(collection, doc)


def test_the_published_contract_is_the_one_in_the_code() -> None:
    published = json.loads((CONTRACTS / "openapi.json").read_text())
    assert published == app.openapi(), "Run ./dev contracts"
