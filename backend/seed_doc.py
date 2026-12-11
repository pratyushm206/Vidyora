from app.db.session import engine, Base, SessionLocal
from app.db.models import User, Document
from datetime import datetime

def seed_doc():
    db = SessionLocal()
    email = "rohan@genai.tutor"
    user = db.query(User).filter(User.email == email).first()
    
    if user:
        if db.query(Document).filter(Document.user_id == user.id).count() == 0:
            print("Seeding sample document...")
            doc = Document(
                user_id=user.id,
                filename="Getting Started Guide.pdf",
                source="Welcome to Vidyora! This is a sample document.",
                created_at=datetime.utcnow()
            )
            db.add(doc)
            db.commit()
            print("Sample document seeded.")
        else:
             print("Documents already exist.")
    else:
        print("User not found.")
    
    db.close()

if __name__ == "__main__":
    seed_doc()
