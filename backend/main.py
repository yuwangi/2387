from fastapi import FastAPI, Depends, HTTPException, status, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
from jose import jwt, JWTError
from . import models, schemas, crud
from .database import SessionLocal, engine, get_db

import time
import logging
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

SECRET_KEY = os.getenv("SECRET_KEY", "fallback_secret_key_change_me")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 60 * 24 * 7))

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="无法验证凭据",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    user = crud.get_user_by_username(db, username=username)
    if user is None:
        raise credentials_exception
    return user

# Create tables with retry
def init_db():
    max_retries = 10
    for i in range(max_retries):
        try:
            models.Base.metadata.create_all(bind=engine)
            logger.info("数据库表创建成功。")
            return
        except Exception as e:
            logger.warning(f"数据库未准备好，正在重试 ({i+1}/{max_retries})... 错误: {e}")
            time.sleep(5)
    logger.error("多次重试后仍无法创建表。")

init_db()

app = FastAPI(title="攒钱小本本 API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Auth endpoints
@app.post("/api/register", response_model=schemas.User)
def register_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = crud.get_user_by_username(db, username=user.username)
    if db_user:
        raise HTTPException(status_code=400, detail="用户名已被注册")
    return crud.create_user(db=db, user=user)

@app.post("/api/login", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = crud.get_user_by_username(db, username=form_data.username)
    if not user or not crud.verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户名或密码错误",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

# Business endpoints
@app.get("/api/dashboard", response_model=schemas.DashboardData)
def read_dashboard(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return crud.get_dashboard_data(db, user_id=current_user.id)

@app.get("/api/stats", response_model=schemas.StatsData)
def read_stats(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return crud.get_stats(db, user_id=current_user.id)

@app.get("/api/records", response_model=List[schemas.Record])
def read_records(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return crud.get_records(db, user_id=current_user.id, skip=skip, limit=limit)

@app.post("/api/records", response_model=schemas.Record)
def create_record(record: schemas.RecordCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return crud.create_record(db=db, record=record, user_id=current_user.id)

@app.put("/api/records/{record_id}", response_model=schemas.Record)
def update_record(record_id: int, record_update: schemas.RecordUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    record = crud.update_record(db, record_id, current_user.id, record_update)
    if not record:
        raise HTTPException(status_code=404, detail="记录未找到或无权限")
    return record

@app.delete("/api/records/{record_id}")
def delete_record(record_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    success = crud.delete_record(db, record_id, user_id=current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="记录未找到或无权限")
    return {"status": "success"}

@app.get("/api/plans", response_model=List[schemas.SavingPlan])
def read_plans(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return crud.get_plans(db, user_id=current_user.id)

@app.post("/api/plans", response_model=schemas.SavingPlan)
def create_plan(plan: schemas.SavingPlanCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return crud.create_plan(db=db, plan=plan, user_id=current_user.id)

@app.put("/api/plans/{plan_id}/deposit", response_model=schemas.SavingPlan)
def deposit_to_plan(plan_id: int, deposit: schemas.DepositRequest, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    plan = crud.update_plan_amount(db, plan_id, current_user.id, deposit.amount)
    if not plan:
        raise HTTPException(status_code=404, detail="计划未找到或无权限")
    return plan

@app.delete("/api/plans/{plan_id}")
def delete_plan(plan_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    success = crud.delete_plan(db, plan_id, user_id=current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="计划未找到或无权限")
    return {"status": "success"}
