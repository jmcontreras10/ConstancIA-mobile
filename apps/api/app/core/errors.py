from typing import Literal

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel

type ErrorCode = Literal[
    "invalid_request",
    "unauthorized",
    "wrong_credentials",
    "email_taken",
    "too_many_attempts",
    "app_outdated",
    "cursor_invalid",
    "not_found",
    "not_implemented",
    "server_error",
]


class ErrorBody(BaseModel):
    code: ErrorCode
    """For developers, in English. The app shows its own text, chosen by the code."""
    message: str


class ErrorResponse(BaseModel):
    error: ErrorBody


class ApiError(Exception):
    def __init__(
        self, status: int, code: ErrorCode, message: str, headers: dict[str, str] | None = None
    ) -> None:
        super().__init__(message)
        self.status, self.code, self.message, self.headers = status, code, message, headers


def not_implemented() -> ApiError:
    return ApiError(501, "not_implemented", "This is not built yet")


def _response(
    status: int, code: ErrorCode, message: str, headers: dict[str, str] | None = None
) -> JSONResponse:
    body = ErrorResponse(error=ErrorBody(code=code, message=message))
    return JSONResponse(body.model_dump(), status, headers)


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def known(_: Request, error: ApiError) -> JSONResponse:
        return _response(error.status, error.code, error.message, error.headers)

    @app.exception_handler(RequestValidationError)
    async def invalid(_: Request, error: RequestValidationError) -> JSONResponse:
        # Only where the problem is. The value could be a password or personal data.
        places = [".".join(str(part) for part in each["loc"]) for each in error.errors()]
        return _response(422, "invalid_request", f"Not valid: {', '.join(places)}")

    @app.exception_handler(404)
    async def missing(_: Request, __: Exception) -> JSONResponse:
        return _response(404, "not_found", "There is nothing at this address")

    @app.exception_handler(Exception)
    async def unexpected(_: Request, __: Exception) -> JSONResponse:
        return _response(500, "server_error", "Something failed on the server")
