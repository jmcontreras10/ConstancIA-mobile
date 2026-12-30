from typing import Annotated, ClassVar, Literal, Self

from pydantic import Discriminator, Field, TypeAdapter, model_validator

from .values import (
    BodyWeight,
    Doc,
    Kcal,
    PlanDay,
    ProteinG,
    Reference,
    Reps,
    Seconds,
    SleepMinutes,
    Uuid,
    text,
)

type Sets = Annotated[int, Field(ge=1, le=50)]
type Name = Annotated[str, text(60)]


class RepRange(Doc):
    min: Reps
    max: Reps

    @model_validator(mode="after")
    def _in_order(self) -> Self:
        if self.min >= self.max:
            raise ValueError("Not a range")
        return self


class _PlanExercise(Doc):
    exercise_id: Reference
    superset_id: Reference | None = None


class Classic(_PlanExercise):
    method: Literal["classic"]
    sets: Sets
    reps: Reps | RepRange


class CustomSet(Doc):
    reps: Reps | RepRange
    drop: Literal[True] | None = None


class Custom(_PlanExercise):
    method: Literal["custom"]
    sets: Annotated[list[CustomSet], Field(min_length=1, max_length=50)]

    @model_validator(mode="after")
    def _starts_without_drop(self) -> Self:
        if self.sets[0].drop:
            raise ValueError("A drop follows another set")
        return self


class Timed(_PlanExercise):
    method: Literal["time"]
    sets: Sets
    seconds: Seconds


type PlanExercise = Annotated[Classic | Custom | Timed, Discriminator("method")]


class _Session(Doc):
    id: Annotated[Uuid, Field(alias="_id")]
    exercises: list[PlanExercise]

    @model_validator(mode="after")
    def _none_repeated(self) -> Self:
        if len({each.exercise_id for each in self.exercises}) != len(self.exercises):
            raise ValueError("Repeated")
        return self


class DraftSession(_Session):
    name: Name | None = None


class LockedSession(_Session):
    name: Name
    exercises: Annotated[list[PlanExercise], Field(min_length=1)]


def _check_range(low: int | None, high: int | None) -> None:
    if low is None and high is None:
        raise ValueError("Empty")
    if low is not None and high is not None and low >= high:
        raise ValueError("Not a range")


class WeightGoal(Doc):
    start: BodyWeight
    target: BodyWeight

    @model_validator(mode="after")
    def _is_a_change(self) -> Self:
        same_unit = self.start.unit == self.target.unit
        if self.start.value == self.target.value if same_unit else self.start.kg == self.target.kg:
            raise ValueError("Nothing to reach")
        return self


class SleepGoal(Doc):
    min: SleepMinutes
    max: SleepMinutes | None = None

    @model_validator(mode="after")
    def _in_order(self) -> Self:
        _check_range(self.min, self.max)
        return self


class ProteinGoal(Doc):
    min: ProteinG
    max: ProteinG | None = None

    @model_validator(mode="after")
    def _in_order(self) -> Self:
        _check_range(self.min, self.max)
        return self


class KcalGoal(Doc):
    min: Kcal | None = None
    max: Kcal | None = None

    @model_validator(mode="after")
    def _in_order(self) -> Self:
        _check_range(self.min, self.max)
        return self


class PlanGoals(Doc):
    weight: WeightGoal | None = None
    sleep_minutes: SleepGoal | None = None
    kcal: KcalGoal | None = None
    protein_g: ProteinGoal | None = None


class Draft(Doc):
    id: Annotated[Uuid, Field(alias="_id")]
    status: Literal["draft"]
    name: Name | None = None
    start_date: PlanDay | None = None
    estimated_end_date: PlanDay | None = None
    goals: PlanGoals | None = None
    sessions: list[DraftSession]


class LockedPlan(Doc):
    can_be_null: ClassVar[frozenset[str]] = frozenset({"endDate"})

    id: Annotated[Uuid, Field(alias="_id")]
    status: Literal["scheduled", "active", "finished", "canceled"]
    name: Name
    start_date: PlanDay
    estimated_end_date: PlanDay
    end_date: PlanDay | None
    goals: PlanGoals | None = None
    sessions: Annotated[list[LockedSession], Field(min_length=1)]

    @model_validator(mode="after")
    def _is_possible(self) -> Self:
        if self.estimated_end_date < self.start_date:
            raise ValueError("It ends before it starts")
        if (self.end_date is None) != (self.status in ("scheduled", "active")):
            raise ValueError("Only a closed plan has an end date")
        return self


type Plan = Annotated[Draft | LockedPlan, Discriminator("status")]
plan_adapter: TypeAdapter[Draft | LockedPlan] = TypeAdapter(Plan)
