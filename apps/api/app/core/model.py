from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class ApiModel(BaseModel):
    """What travels between the app and the server: camelCase, and nothing unexpected."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")
