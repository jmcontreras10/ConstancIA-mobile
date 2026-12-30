from typing import Annotated, Literal

from pydantic import AfterValidator, Field

from .values import Doc, Uuid, text

type MuscleGroup = Literal[
    "chest",
    "back",
    "shoulders",
    "biceps",
    "triceps",
    "quads",
    "hamstrings",
    "glutes",
    "calves",
    "abs",
    "cardio",
]


def _web_address(value: str) -> str:
    """The same rule as the app: http or https, and a host with at least one dot."""
    scheme, separator, rest = value.partition("://")
    host = rest.split("/")[0].split("?")[0].split("#")[0]
    if (
        scheme.lower() not in ("http", "https")
        or not separator
        or any(character.isspace() for character in value)
        or "." not in host
        or not all(host.split("."))
    ):
        raise ValueError("Not a web address")
    return value


type Link = Annotated[str, Field(max_length=500), AfterValidator(_web_address)]


class Exercise(Doc):
    id: Annotated[Uuid, Field(alias="_id")]
    name: Annotated[str, text(60)]
    description: Annotated[str, text(500)] | None = None
    muscle_group: MuscleGroup | None = None
    link: Link | None = None
