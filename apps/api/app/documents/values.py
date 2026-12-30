"""The small types the documents share. Each one matches a Zod schema of the app."""

from datetime import UTC, date, datetime, timedelta
from typing import Annotated, Any, ClassVar, Literal

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)
from pydantic.alias_generators import to_camel

OLDEST_DAY = "1900-01-01"
LATEST_PLAN_DAY = "2100-12-31"
KG_PER_LB = 0.45359237
CM_PER_IN = 2.54


class Doc(BaseModel):
    """Strict, so the server never saves something the app would refuse."""

    model_config = ConfigDict(
        alias_generator=to_camel, populate_by_name=True, extra="forbid", strict=True
    )
    can_be_null: ClassVar[frozenset[str]] = frozenset()

    @model_validator(mode="before")
    @classmethod
    def _missing_is_left_out(cls, data: Any) -> Any:
        if isinstance(data, dict):
            nulls = {key for key, value in data.items() if value is None}
            if nulls - cls.can_be_null:
                raise ValueError("What is missing is left out, not null")
        return data


def _calendar_day(value: str) -> str:
    date.fromisoformat(value)
    return value


def _not_future(value: str) -> str:
    # The phone uses its local day, which can be one ahead of UTC.
    if not OLDEST_DAY <= value <= (datetime.now(UTC).date() + timedelta(days=1)).isoformat():
        raise ValueError("Out of range")
    return value


def _plan_day(value: str) -> str:
    if not OLDEST_DAY <= value <= LATEST_PLAN_DAY:
        raise ValueError("Out of range")
    return value


def _instant(value: str) -> str:
    datetime.fromisoformat(value)
    return value


type Day = Annotated[
    str, StringConstraints(pattern=r"^\d{4}-\d{2}-\d{2}$"), AfterValidator(_calendar_day)
]
type LoggedDay = Annotated[Day, AfterValidator(_not_future)]
type PlanDay = Annotated[Day, AfterValidator(_plan_day)]
type Instant = Annotated[
    str,
    StringConstraints(pattern=r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$"),
    AfterValidator(_instant),
]
type Uuid = Annotated[
    str,
    StringConstraints(
        pattern=r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"
    ),
]
type Reference = Annotated[str, Field(min_length=1)]
type Positive = Annotated[float, Field(gt=0, allow_inf_nan=False)]


class Weight(Doc):
    value: Positive
    unit: Literal["kg", "lb"]

    @property
    def kg(self) -> float:
        return self.value * (KG_PER_LB if self.unit == "lb" else 1)


class Length(Doc):
    value: Positive
    unit: Literal["cm", "in"]

    @property
    def cm(self) -> float:
        return self.value * (CM_PER_IN if self.unit == "in" else 1)


def _body_weight(weight: Weight) -> Weight:
    if not 20 <= weight.kg <= 400:
        raise ValueError("Out of range")
    return weight


type BodyWeight = Annotated[Weight, AfterValidator(_body_weight)]
type SleepMinutes = Annotated[int, Field(ge=1, le=24 * 60)]
type Kcal = Annotated[int, Field(ge=0, le=20000)]
type ProteinG = Annotated[int, Field(ge=0, le=1000)]
type Steps = Annotated[int, Field(ge=0, le=200000)]
type Reps = Annotated[int, Field(ge=1, le=1000)]
type Seconds = Annotated[int, Field(ge=1, le=24 * 60 * 60)]


def text(limit: int | None = None) -> Any:
    return StringConstraints(strip_whitespace=True, min_length=1, max_length=limit)
