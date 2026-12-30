from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, EmailStr, Field, SecretStr

from app.core.model import ApiModel

type Email = Annotated[EmailStr, AfterValidator(str.lower)]
type NewPassword = Annotated[SecretStr, Field(min_length=10, max_length=128)]
type Password = Annotated[SecretStr, Field(min_length=1, max_length=128)]


class NewAccount(ApiModel):
    email: Email
    password: NewPassword


class Credentials(ApiModel):
    email: Email
    password: Password


class Account(ApiModel):
    id: str
    email: str
    created_at: datetime


class SessionCreated(ApiModel):
    """The token is only ever sent here. It is kept in the phone's secure storage."""

    token: str
    expires_at: datetime
    account: Account


class PasswordChange(ApiModel):
    current_password: Password
    new_password: NewPassword


class AccountDeletion(ApiModel):
    password: Password
