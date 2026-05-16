from .database import SessionLocal, engine, Base
from . import models
from datetime import datetime, timedelta
import time

def seed_data():
    # Wait for database and ensure tables are created
    max_retries = 10
    for i in range(max_retries):
        try:
            # Create all tables
            Base.metadata.create_all(bind=engine)
            db = SessionLocal()
            # Try to query to confirm table exists
            existing = db.query(models.Record).first()
            if existing:
                print("数据已存在，跳过种子数据注入。")
                db.close()
                return
            # Tables exist and are empty, proceed to seed
            break
        except Exception as e:
            print(f"Database not ready, retrying ({i+1}/{max_retries})... Error: {e}")
            time.sleep(5)
            if i == max_retries - 1:
                print("多次重试后仍无法连接数据库。")
                return


    # Remove weak test account seeding
    # User accounts should be created through the app
    db.close()
    return

    # Seed Records
    records = [
        models.Record(user_id=test_user.id, type="支出", category="餐饮", amount=25.5, note="午餐排骨饭"),
        models.Record(user_id=test_user.id, type="支出", category="交通", amount=5.0, note="地铁出行"),
        models.Record(user_id=test_user.id, type="收入", category="工资", amount=8000.0, note="1月工资"),
        models.Record(user_id=test_user.id, type="支出", category="购物", amount=199.0, note="买了一本技术书"),
        models.Record(user_id=test_user.id, type="支出", category="娱乐", amount=45.0, note="电影票"),
    ]
    db.add_all(records)

    # Seed Saving Plans
    plans = [
        models.SavingPlan(user_id=test_user.id, title="换个新手机", target_amount=6000.0, current_amount=1200.0, deadline=datetime.now() + timedelta(days=90)),
        models.SavingPlan(user_id=test_user.id, title="去大理旅游", target_amount=3000.0, current_amount=800.0, deadline=datetime.now() + timedelta(days=120)),
    ]
    db.add_all(plans)

    db.commit()
    db.close()
    print("种子数据创建成功。")

if __name__ == "__main__":
    seed_data()
