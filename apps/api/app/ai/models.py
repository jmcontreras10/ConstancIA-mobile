from datetime import datetime
from typing import Annotated, Literal

from pydantic import Field

from app.catalog.models import CatalogId, Language
from app.core.model import ApiModel
from app.documents.exercise import MuscleGroup
from app.documents.values import Day

type Source = Literal["ai", "rule"]
type FallbackReason = Literal["user_limit", "total_limit", "unavailable", "disabled"]
type Amount = Annotated[float, Field(ge=0, allow_inf_nan=False)]
type Count = Annotated[int, Field(ge=0)]


class Answer(ApiModel):
    source: Source
    fallback_reason: FallbackReason | None = None
    """Why the rule answered. Null when the AI did."""


class AlternativesRequest(ApiModel):
    exercise_id: CatalogId | None = None
    """Left out when it is one the user created. Its name is never sent."""
    muscle_group: MuscleGroup
    exclude_ids: Annotated[list[CatalogId], Field(max_length=100)] = []
    """The ones already in the workout."""
    language: Language


class Alternative(ApiModel):
    exercise_id: CatalogId
    reason: Annotated[str, Field(max_length=160)] | None = None
    """Written by the AI, in the language of the request. Null when the rule chose."""


class Alternatives(Answer):
    alternatives: Annotated[list[Alternative], Field(max_length=3)]


class Week(ApiModel):
    """The averages of one week, as Progress shows them. What was not logged is left out."""

    start: Day
    workouts: Count
    planned_workouts: Count | None = None
    total_load_kg: Amount | None = None
    body_weight_kg: Amount | None = None
    sleep_minutes: Amount | None = None
    kcal: Amount | None = None
    protein_g: Amount | None = None
    steps: Amount | None = None


class ExerciseWeek(ApiModel):
    start: Day
    sets: Count
    best_weight_kg: Amount | None = None
    best_reps: Count | None = None


class ExerciseTrend(ApiModel):
    exercise_id: CatalogId | None = None
    """Left out when it is one the user created."""
    muscle_group: MuscleGroup | None = None
    weeks: Annotated[list[ExerciseWeek], Field(max_length=12)]


class Goals(ApiModel):
    weight_target_kg: Amount | None = None
    sleep_minutes_min: Amount | None = None
    protein_g_min: Amount | None = None
    kcal_min: Amount | None = None
    kcal_max: Amount | None = None


class CoachingRequest(ApiModel):
    """Only numbers calculated on the phone: no name, date of birth, notes or photos."""

    language: Language
    weeks: Annotated[list[Week], Field(min_length=1, max_length=12)]
    exercises: Annotated[list[ExerciseTrend], Field(max_length=10)] = []
    goals: Goals | None = None


type Metric = Literal[
    "workouts", "load", "exercise", "body_weight", "sleep", "kcal", "protein", "steps"
]
type RuleCode = Literal[
    "not_enough_data",
    "workouts_below_plan",
    "load_up",
    "load_down",
    "exercise_stalled",
    "sleep_below_goal",
    "protein_below_goal",
    "keep_going",
]


class CoachingItem(ApiModel):
    kind: Literal["observation", "suggestion"]
    metric: Metric | None = None
    exercise_index: Count | None = None
    """Its place in the `exercises` of the request, when it is about one."""
    text: Annotated[str, Field(max_length=300)] | None = None
    """Written by the AI, in the language of the request."""
    code: RuleCode | None = None
    """From the rule. The app has the text for each one, in its translation files."""


class Coaching(Answer):
    items: Annotated[list[CoachingItem], Field(max_length=6)]


class Allowance(ApiModel):
    used: Count
    limit: Count


class Usage(ApiModel):
    alternatives: Allowance
    coaching: Allowance
    resets_at: datetime
