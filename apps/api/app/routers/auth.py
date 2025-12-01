# app/routers/auth.py
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from passlib.context import CryptContext

from ..db import get_db, Base, engine
from ..models import User
from ..schemas import UserCreate, UserLogin, UserOut, Token, MeResponse
from ..security import create_access_token, get_current_user
from ..utils.activity_log import log_activity

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

router = APIRouter(prefix="/auth", tags=["auth"])

# ensure tables exist
Base.metadata.create_all(bind=engine)


@router.post("/register", response_model=UserOut)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    exists = db.query(User).filter(User.email == payload.email).first()
    if exists:
        raise HTTPException(status_code=400, detail="Email already registered")

    # First user = admin, others = member
    user_count = db.query(User).count()

    user = User(
        email=payload.email,
        hashed_password=pwd_context.hash(payload.password),
        role="admin" if user_count == 0 else "member",
    )
    db.add(user)
    db.flush()  # get user.id without committing yet

    log_activity(
        db,
        actor=user,
        action="auth.register",
        target_type="user",
        target_id=user.id,
        summary=f"User {user.email} registered",
    )

    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=Token)
def login_json(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not pwd_context.verify(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    user.last_login_at = datetime.now(timezone.utc)

    log_activity(
        db,
        actor=user,
        action="auth.login_json",
        target_type="user",
        target_id=user.id,
        summary="User logged in via JSON login",
    )

    db.commit()
    db.refresh(user)

    access_token = create_access_token({"sub": str(user.id)})
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/token", response_model=Token)
def login_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    # Swagger sends "username" — we treat it as email
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not pwd_context.verify(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    user.last_login_at = datetime.now(timezone.utc)

    log_activity(
        db,
        actor=user,
        action="auth.login_token",
        target_type="user",
        target_id=user.id,
        summary="User logged in via Swagger /token",
    )

    db.commit()
    db.refresh(user)

    access_token = create_access_token({"sub": str(user.id)})
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=MeResponse)
def read_me(current_user: User = Depends(get_current_user)):
    return MeResponse(
        id=current_user.id,
        email=current_user.email,
        role=current_user.role,
        is_active=current_user.is_active,
        created_at=current_user.created_at,
        last_login_at=current_user.last_login_at,
    )
