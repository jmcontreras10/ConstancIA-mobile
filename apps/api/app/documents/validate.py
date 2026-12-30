from typing import Any

from pydantic import BaseModel

from app.sync.models import Collection

from .daily_log import DailyLog
from .exercise import Exercise
from .measurement import MeasurementDay
from .plan import plan_adapter
from .profile import Profile
from .workout import Workout

_models: dict[str, type[BaseModel]] = {
    "profile": Profile,
    "exercises": Exercise,
    "dailyLogs": DailyLog,
    "measurements": MeasurementDay,
    "workouts": Workout,
}


def validate_document(collection: Collection, doc: dict[str, Any]) -> dict[str, Any]:
    """The document, ready to save. Raises `ValidationError` if the app would refuse it too."""
    if collection == "plans":
        valid: BaseModel = plan_adapter.validate_python(doc)
    else:
        valid = _models[collection].model_validate(doc)
    # Only what was sent, so nothing that was left out comes back as null.
    return valid.model_dump(by_alias=True, exclude_unset=True)
