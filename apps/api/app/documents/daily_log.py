from typing import Annotated, Self

from pydantic import Field, model_validator

from .values import BodyWeight, Doc, Kcal, LoggedDay, ProteinG, SleepMinutes, Steps, Uuid


class Nutrition(Doc):
    kcal: Kcal | None = None
    protein_g: ProteinG | None = None

    @model_validator(mode="after")
    def _has_one(self) -> Self:
        if self.kcal is None and self.protein_g is None:
            raise ValueError("Empty")
        return self


class DailyLog(Doc):
    id: Annotated[Uuid, Field(alias="_id")]
    date: LoggedDay
    weight: BodyWeight | None = None
    sleep_minutes: SleepMinutes | None = None
    nutrition: Nutrition | None = None
    steps: Steps | None = None
