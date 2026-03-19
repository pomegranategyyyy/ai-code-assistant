from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import create_access_token, get_password_hash, verify_password
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserCreate, UserPublic
from app.schemas.auth import LoginRequest, LoginResponse, Token

class AuthService:
    def __init__(self, db: Session):
        self.user_repo = UserRepository(db)

    def register(self, user_create: UserCreate) -> UserPublic:
        # 检查用户名是否已存在
        if self.user_repo.get_by_username(user_create.username):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already registered",
            )
        # 检查邮箱是否已存在
        if user_create.email and self.user_repo.get_by_email(user_create.email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )
        # 检查电话是否已存在
        if user_create.phone and self.user_repo.get_by_phone(user_create.phone):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Phone number already registered",
            )

        password_hash = get_password_hash(user_create.password)
        new_user = self.user_repo.create(user_create, password_hash)
        return UserPublic.from_orm(new_user)

    def login(self, login_request: LoginRequest) -> LoginResponse:
        user = self.user_repo.get_by_username(login_request.username)
        if not user or not verify_password(login_request.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect username or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # 更新最后登录时间
        self.user_repo.update(user, {"last_login_at": datetime.now(timezone.utc)})

        access_token = create_access_token(subject=user.id)
        
        return LoginResponse(
            token=Token(access_token=access_token, token_type="bearer"),
            user=UserPublic.from_orm(user)
        )
