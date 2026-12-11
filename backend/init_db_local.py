from app.db.session import engine, Base
from app.db import models  # Register ORM models with SQLAlchemy metadata.

if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    print("Database tables are ready.")
