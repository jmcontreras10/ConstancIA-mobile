from typing import Annotated, Literal

from pydantic import AfterValidator, Field

from .measurement import MeasurementType
from .values import Doc, Length, LoggedDay, Uuid, text


def _height(height: Length) -> Length:
    if not 50 <= height.cm <= 250:
        raise ValueError("Out of range")
    return height


class PreferredUnits(Doc):
    weight: Literal["kg", "lb"]
    length: Literal["cm", "in"]


class Profile(Doc):
    id: Annotated[Uuid, Field(alias="_id")]
    name: Annotated[str, text()]
    date_of_birth: LoggedDay
    height: Annotated[Length, AfterValidator(_height)]
    language: Literal["en", "es"]
    preferred_units: PreferredUnits
    measurements: list[MeasurementType] | None = None
    description: Annotated[str, text()] | None = None
