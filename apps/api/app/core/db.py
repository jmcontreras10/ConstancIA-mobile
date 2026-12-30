from typing import Annotated, Any

from fastapi import Depends, Request
from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase

type Database = AsyncDatabase[dict[str, Any]]
type Client = AsyncMongoClient[dict[str, Any]]


def connect(url: str) -> Client:
    # Dates come back with their time zone, so they can be compared with the current time.
    return AsyncMongoClient(url, tz_aware=True, serverSelectionTimeoutMS=5000)


def get_database(request: Request) -> Database:
    database: Database = request.app.state.database
    return database


type Db = Annotated[Database, Depends(get_database)]
