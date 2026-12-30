from typing import Annotated, Literal, Self

from pydantic import Field, model_validator

from .values import Doc, Length, LoggedDay, Uuid

type MeasurementType = Literal[
    "neck", "shoulders", "chest", "biceps", "forearm", "waist", "hips", "thigh", "calf"
]
WITH_SIDES = {"biceps", "forearm", "thigh", "calf"}


class Measurement(Doc):
    type: MeasurementType
    side: Literal["right", "left"] | None = None
    size: Length

    @model_validator(mode="after")
    def _is_possible(self) -> Self:
        if (self.type in WITH_SIDES) != (self.side is not None):
            raise ValueError("The side does not fit")
        if not 10 <= self.size.cm <= 250:
            raise ValueError("Out of range")
        return self


class MeasurementDay(Doc):
    id: Annotated[Uuid, Field(alias="_id")]
    date: LoggedDay
    values: Annotated[list[Measurement], Field(min_length=1)]

    @model_validator(mode="after")
    def _none_repeated(self) -> Self:
        if len({(each.type, each.side) for each in self.values}) != len(self.values):
            raise ValueError("Repeated")
        return self
