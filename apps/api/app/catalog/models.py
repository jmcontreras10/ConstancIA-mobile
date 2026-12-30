from typing import Annotated, Literal

from pydantic import Field, StringConstraints

from app.core.model import ApiModel
from app.documents.exercise import Link, MuscleGroup

type CatalogId = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$")]
type Language = Literal["en", "es"]

type Equipment = Literal[
    "barbell", "dumbbell", "machine", "cable", "bench", "rack", "pull-up-bar", "box", "rope"
]
type Movement = Literal[
    "horizontal-push",
    "vertical-push",
    "chest-fly",
    "horizontal-pull",
    "vertical-pull",
    "shoulder-raise",
    "rear-delt",
    "elbow-flexion",
    "elbow-extension",
    "squat",
    "lunge",
    "hinge",
    "knee-extension",
    "knee-flexion",
    "hip-extension",
    "hip-abduction",
    "calf-raise",
    "core-flexion",
    "core-stability",
    "core-rotation",
    "cardio",
]


class Name(ApiModel):
    en: Annotated[str, Field(min_length=1, max_length=60)]
    es: Annotated[str, Field(min_length=1, max_length=60)]


class Description(ApiModel):
    en: Annotated[str, Field(min_length=1, max_length=500)]
    es: Annotated[str, Field(min_length=1, max_length=500)]


class CatalogExercise(ApiModel):
    id: Annotated[CatalogId, Field(alias="_id")]
    name: Name
    description: Description
    muscle_group: MuscleGroup
    movement: Movement
    equipment: list[Equipment]
    """Everything it needs. Empty when it needs nothing."""
    timed: bool | None = None
    link: Link | None = None


class Catalog(ApiModel):
    version: Annotated[int, Field(gt=0)]
    exercises: list[CatalogExercise]
