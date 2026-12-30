from typing import Annotated, ClassVar, Literal, Self

from pydantic import Field, model_validator

from .values import Doc, Instant, LoggedDay, Reference, Reps, Seconds, Uuid, Weight, text


class WorkoutSet(Doc):
    reps: Reps | None = None
    seconds: Seconds | None = None
    weight: Weight | None = None
    round: Annotated[int, Field(ge=1)] | None = None

    @model_validator(mode="after")
    def _is_possible(self) -> Self:
        if (self.reps is None) == (self.seconds is None):
            raise ValueError("A set has reps or a time")
        if self.weight and self.weight.kg > 1000:
            raise ValueError("Out of range")
        return self


class WorkoutExercise(Doc):
    exercise_id: Reference
    per_side: bool
    comment: Annotated[str, text(500)] | None = None
    replaces_exercise_id: Reference | None = None
    superset_id: Reference | None = None
    sets: Annotated[list[WorkoutSet], Field(min_length=1)]


class Workout(Doc):
    """Only finished ones: the one in progress never leaves the phone."""

    can_be_null: ClassVar[frozenset[str]] = frozenset({"planId", "sessionId"})

    id: Annotated[Uuid, Field(alias="_id")]
    date: LoggedDay
    status: Literal["finished"]
    started_at: Instant | None = None
    finished_at: Instant | None = None
    plan_id: str | None
    session_id: str | None
    name: Annotated[str, text(60)] | None = None
    note: Annotated[str, text(500)] | None = None
    exercises: Annotated[list[WorkoutExercise], Field(min_length=1)]

    @model_validator(mode="after")
    def _is_possible(self) -> Self:
        if (self.plan_id is None) != (self.session_id is None):
            raise ValueError("A plan and its session go together")
        if len({each.exercise_id for each in self.exercises}) != len(self.exercises):
            raise ValueError("Repeated")
        return self
