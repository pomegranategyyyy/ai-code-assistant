from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.services.auth_service import AuthService
from app.schemas.user import UserCreate, UserPublic
from app.schemas.auth import LoginRequest, LoginResponse
from app.db.session import get_db
from app.repositories.user_repository import UserRepository
from app.core.security import decode_token
from app.models.user import User

router = APIRouter()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> UserPublic:
    payload = decode_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user_id = payload["sub"]
    user_repo = UserRepository(db)
    user = user_repo.db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return UserPublic.from_orm(user)


@router.post("/register", response_model=UserPublic, status_code=status.HTTP_201_CREATED)
def register_user(user_in: UserCreate, db: Session = Depends(get_db)):
    """
    用户注册
    """
    auth_service = AuthService(db)
    return auth_service.register(user_in)

@router.post("/login", response_model=LoginResponse)
def login_for_access_token(form_data: LoginRequest, db: Session = Depends(get_db)):
    """
    用户登录获取 Token
    """
    auth_service = AuthService(db)
    return auth_service.login(form_data)

@router.get("/me", response_model=UserPublic)
def read_users_me(current_user: UserPublic = Depends(get_current_user)):
    """
    获取当前用户信息
    """
    return current_user

@router.post("/logout")
def logout():
    """
    用户登出
    """
    # 在纯 JWT 方案中，后端通常无状态。登出操作主要由前端负责删除 token。
    # 此处返回成功，为未来引入基于数据库的会话管理（黑名单机制）预留接口。
    return {"message": "Logout successful"}

