from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List, Literal
from decimal import Decimal

class UserBase(BaseModel):
    username: str

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class RecordBase(BaseModel):
    type: Literal["收入", "支出"]
    category: str = Field(..., min_length=1)
    amount: Decimal = Field(..., gt=0)
    note: Optional[str] = None
    plan_id: Optional[int] = None

class RecordCreate(RecordBase):
    pass

class RecordUpdate(BaseModel):
    type: Optional[Literal["收入", "支出"]] = None
    category: Optional[str] = Field(None, min_length=1)
    amount: Optional[Decimal] = Field(None, gt=0)
    note: Optional[str] = None
    plan_id: Optional[int] = None

class Record(RecordBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True

class SavingPlanBase(BaseModel):
    title: str = Field(..., min_length=1)
    target_amount: Decimal = Field(..., gt=0)
    current_amount: Decimal = Field(Decimal("0.0"), ge=0)
    deadline: Optional[datetime] = None

class SavingPlanCreate(SavingPlanBase):
    pass

class DepositRequest(BaseModel):
    amount: Decimal = Field(..., gt=0)

class SavingPlan(SavingPlanBase):
    id: int
    user_id: int
    is_completed: bool
    created_at: datetime

    class Config:
        from_attributes = True

class MonthlyStats(BaseModel):
    month: str
    income: Decimal
    expense: Decimal

class CategoryStats(BaseModel):
    category: str
    amount: Decimal

class StatsData(BaseModel):
    monthly: List[MonthlyStats]
    by_category: List[CategoryStats]

class DashboardData(BaseModel):
    total_income: Decimal
    total_expense: Decimal
    balance: Decimal
    recent_records: List[Record]
