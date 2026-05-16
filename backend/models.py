from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey, Numeric
from sqlalchemy.sql import func
from .database import Base
import enum

class RecordType(enum.Enum):
    EXPENSE = "支出"
    INCOME = "收入"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Record(Base):
    __tablename__ = "records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type = Column(String(20), nullable=False)  # "收入" or "支出"
    category = Column(String(50), nullable=False)
    amount = Column(Numeric(10, 2), nullable=False)
    note = Column(String(255))
    plan_id = Column(Integer, ForeignKey("saving_plans.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class SavingPlan(Base):
    __tablename__ = "saving_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(100), nullable=False)
    target_amount = Column(Numeric(10, 2), nullable=False)
    current_amount = Column(Numeric(10, 2), default=0.0)
    deadline = Column(DateTime)
    is_completed = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
