from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import AwareDatetime, Field

from app.core.model import ApiModel

DOCUMENTS_VERSION = 1
"""Raised when the shape of the documents changes in a way older apps cannot read."""

type Collection = Literal["profile", "exercises", "plans", "dailyLogs", "measurements", "workouts"]
type Document = dict[str, Any]
type Seq = Annotated[int, Field(ge=0)]


class RemoteChange(ApiModel):
    """The latest version of one document on the server."""

    collection: Collection
    id: str
    seq: Seq
    edited_at: datetime
    doc: Document | None
    """Null when the document was deleted."""


class ChangesPage(ApiModel):
    changes: list[RemoteChange]
    cursor: Seq
    """Sent as `after` the next time."""
    has_more: bool


class LocalChange(ApiModel):
    collection: Collection
    id: Annotated[str, Field(min_length=1, max_length=64)]
    base_seq: Seq
    """The version this change was made on. 0 when the phone never saw one."""
    edited_at: AwareDatetime
    doc: Document | None
    """Null to delete the document."""


class Push(ApiModel):
    documents_version: int
    changes: Annotated[list[LocalChange], Field(min_length=1, max_length=100)]


class Applied(ApiModel):
    status: Literal["applied"] = "applied"
    seq: Seq


class Conflict(ApiModel):
    """Nothing was saved. The phone merges both and sends the result."""

    status: Literal["conflict"] = "conflict"
    current: RemoteChange
    """Its id is different when another document already has the same day, for example."""


class Rejected(ApiModel):
    """Never valid, so sending it again does not help."""

    status: Literal["rejected"] = "rejected"
    reason: Literal["invalid_document", "cannot_delete", "plan_locked"]


type ChangeResult = Annotated[Applied | Conflict | Rejected, Field(discriminator="status")]


class PushResults(ApiModel):
    results: list[ChangeResult]
    """One for each change, in the same order."""
