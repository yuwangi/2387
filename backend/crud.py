from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from dateutil.relativedelta import relativedelta
from . import models, schemas
import bcrypt
from decimal import Decimal

def get_password_hash(password: str) -> str:
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    password_bytes = plain_password.encode('utf-8')
    hashed_bytes = hashed_password.encode('utf-8')
    return bcrypt.checkpw(password_bytes, hashed_bytes)

def get_user_by_username(db: Session, username: str):
    return db.query(models.User).filter(models.User.username == username).first()

def create_user(db: Session, user: schemas.UserCreate):
    db_user = models.User(
        username=user.username,
        password_hash=get_password_hash(user.password)
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def get_records(db: Session, user_id: int, skip: int = 0, limit: int = 100):
    return db.query(models.Record).filter(models.Record.user_id == user_id).order_by(models.Record.created_at.desc()).offset(skip).limit(limit).all()

def create_record(db: Session, record: schemas.RecordCreate, user_id: int):
    # Spending cannot be linked to saving plans
    if record.type == "支出":
        record.plan_id = None
        
    db_record = models.Record(**record.model_dump(), user_id=user_id)
    db.add(db_record)
    
    # Only update saving plan for income records
    if record.type == "收入" and record.plan_id:
        plan = db.query(models.SavingPlan).filter(models.SavingPlan.id == record.plan_id, models.SavingPlan.user_id == user_id).first()
        if plan:
            plan.current_amount += record.amount
            if plan.current_amount >= plan.target_amount:
                plan.is_completed = True
                
    db.commit()
    db.refresh(db_record)
    return db_record

def update_record(db: Session, record_id: int, user_id: int, record_update: schemas.RecordUpdate):
    db_record = db.query(models.Record).filter(models.Record.id == record_id, models.Record.user_id == user_id).first()
    if db_record:
        old_plan_id = db_record.plan_id
        old_amount = db_record.amount
        
        update_data = record_update.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_record, key, value)
            
        # Handle plan amount updates
        if old_plan_id:
            old_plan = db.query(models.SavingPlan).filter(models.SavingPlan.id == old_plan_id).first()
            if old_plan:
                old_plan.current_amount -= old_amount
                if old_plan.current_amount < old_plan.target_amount:
                    old_plan.is_completed = False
                    
        new_plan_id = db_record.plan_id
        if new_plan_id:
            new_plan = db.query(models.SavingPlan).filter(models.SavingPlan.id == new_plan_id).first()
            if new_plan:
                new_plan.current_amount += db_record.amount
                if new_plan.current_amount >= new_plan.target_amount:
                    new_plan.is_completed = True
                    
        db.commit()
        db.refresh(db_record)
        return db_record
    return None

def delete_record(db: Session, record_id: int, user_id: int):
    db_record = db.query(models.Record).filter(models.Record.id == record_id, models.Record.user_id == user_id).first()
    if db_record:
        if db_record.plan_id:
            plan = db.query(models.SavingPlan).filter(models.SavingPlan.id == db_record.plan_id).first()
            if plan:
                plan.current_amount -= db_record.amount
                if plan.current_amount < plan.target_amount:
                    plan.is_completed = False

        db.delete(db_record)
        db.commit()
        return True
    return False

def get_plans(db: Session, user_id: int):
    return db.query(models.SavingPlan).filter(models.SavingPlan.user_id == user_id).all()

def create_plan(db: Session, plan: schemas.SavingPlanCreate, user_id: int):
    db_plan = models.SavingPlan(**plan.model_dump(), user_id=user_id)
    db.add(db_plan)
    db.commit()
    db.refresh(db_plan)
    return db_plan

def update_plan_amount(db: Session, plan_id: int, user_id: int, amount: Decimal):
    db_plan = db.query(models.SavingPlan).filter(models.SavingPlan.id == plan_id, models.SavingPlan.user_id == user_id).first()
    if db_plan:
        db_plan.current_amount += amount
        if db_plan.current_amount >= db_plan.target_amount:
            db_plan.is_completed = True
        db.commit()
        db.refresh(db_plan)
        return db_plan
    return None

def delete_plan(db: Session, plan_id: int, user_id: int):
    db_plan = db.query(models.SavingPlan).filter(models.SavingPlan.id == plan_id, models.SavingPlan.user_id == user_id).first()
    if db_plan:
        db.delete(db_plan)
        db.commit()
        return True
    return False

def get_dashboard_data(db: Session, user_id: int):
    now = datetime.now()
    start_of_month = datetime(now.year, now.month, 1)
    
    all_records = db.query(models.Record).filter(models.Record.user_id == user_id).all()
    
    total_income = sum(r.amount for r in all_records if r.type == "收入" and r.created_at >= start_of_month)
    total_expense = sum(r.amount for r in all_records if r.type == "支出" and r.created_at >= start_of_month)
    balance = sum(r.amount for r in all_records if r.type == "收入") - sum(r.amount for r in all_records if r.type == "支出")
    
    recent = db.query(models.Record).filter(models.Record.user_id == user_id).order_by(models.Record.created_at.desc()).limit(5).all()
    
    return {
        "total_income": total_income,
        "total_expense": total_expense,
        "balance": balance,
        "recent_records": recent
    }

def get_stats(db: Session, user_id: int):
    now = datetime.now()
    six_months_ago = now - relativedelta(months=5)
    start_date = datetime(six_months_ago.year, six_months_ago.month, 1)
    
    # 获取最近6个月的所有记录
    records = db.query(models.Record).filter(
        models.Record.user_id == user_id,
        models.Record.created_at >= start_date
    ).all()
    
    # 1. 月度收支统计
    monthly_data = {}
    for i in range(6):
        d = now - relativedelta(months=i)
        month_str = d.strftime("%Y-%m")
        monthly_data[month_str] = {"income": 0, "expense": 0}
        
    for r in records:
        month_str = r.created_at.strftime("%Y-%m")
        if month_str in monthly_data:
            if r.type == "收入":
                monthly_data[month_str]["income"] += r.amount
            else:
                monthly_data[month_str]["expense"] += r.amount
                
    monthly_list = [
        {"month": k, "income": v["income"], "expense": v["expense"]}
        for k, v in sorted(monthly_data.items())
    ]
    
    # 2. 本月分类支出统计
    start_of_current_month = datetime(now.year, now.month, 1)
    current_month_expenses = [r for r in records if r.type == "支出" and r.created_at >= start_of_current_month]
    
    category_data = {}
    for r in current_month_expenses:
        category_data[r.category] = category_data.get(r.category, 0) + r.amount
        
    category_list = [
        {"category": k, "amount": v}
        for k, v in sorted(category_data.items(), key=lambda item: item[1], reverse=True)
    ]
    
    return {
        "monthly": monthly_list,
        "by_category": category_list
    }
