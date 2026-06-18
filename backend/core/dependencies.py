import uuid

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy.orm import Session

from core.exceptions import ForbiddenError, UnauthorizedError
from core.security import decode_token
from database import get_db
from models.user import User

bearer_scheme = HTTPBearer(auto_error=False)


def _extract_user_id(credentials: HTTPAuthorizationCredentials | None) -> str:
    if credentials is None:
        raise UnauthorizedError("Authorization header missing.")
    try:
        payload = decode_token(credentials.credentials)
    except JWTError:
        raise UnauthorizedError("Invalid or expired token.")
    if payload.get("type") != "access":
        raise UnauthorizedError("Not an access token.")
    user_id = payload.get("sub")
    if not user_id:
        raise UnauthorizedError("Token subject missing.")
    return user_id


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    user_id = _extract_user_id(credentials)
    user = db.get(User, uuid.UUID(user_id))
    if user is None or not user.is_active:
        raise UnauthorizedError("User not found or inactive.")
    return user


def get_current_superuser(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.is_superuser:
        raise ForbiddenError("Superuser access required.")
    return current_user
