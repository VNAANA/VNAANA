from pydantic import BaseModel, ConfigDict


class ProviderStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_enabled: bool