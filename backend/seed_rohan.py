import os
import json
import random
from datetime import datetime, timedelta
from dotenv import load_dotenv
from supabase import create_client

# Load environment variables
load_dotenv()

url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_SERVICE_KEY")

if not url or not key:
    print("Error: SUPABASE_URL or SUPABASE_SERVICE_KEY not found in .env")
    exit(1)

supabase = create_client(url, key)

def seed_rohan():
    email = "rohan@genai.tutor"
    name = "Rohan"
    
    print(f"Checking if user {name} ({email}) exists...")
    
    # Check if user exists
    try:
        response = supabase.table("users").select("*").eq("email", email).execute()
        user = None
        if response.data:
            user = response.data[0]
            print(f"User found: {user['id']}")
        else:
            print("User not found. Creating...")
            response = supabase.table("users").insert({"email": email, "name": name}).execute()
            if response.data:
                user = response.data[0]
                print(f"User created: {user['id']}")
            else:
                print("Failed to create user.")
                return

        user_id = user['id']
        
        # Generate sample quiz data
        print("Seeding quiz results...")
        
        topics = ["Python Basics", "Data Structures", "Algorithms", "Web Development", "Database Design"]
        
        # clear existing quizzes for clean state if needed, or just append. Let's append.
        
        for i in range(5):
            topic = topics[i]
            score = random.randint(3, 5) # Score out of 5
            total = 5
            
            quiz_items = []
            for q in range(total):
                quiz_items.append({
                    "question": f"Sample question {q+1} for {topic}",
                    "options": ["Option A", "Option B", "Option C", "Option D"],
                    "answer_index": 0
                })
            
            # Create a timestamp from the past
            days_ago = 5 - i
            created_at = (datetime.now() - timedelta(days=days_ago)).isoformat()
            
            data = {
                "user_id": user_id,
                "items_json": json.dumps(quiz_items), # Store as JSON string if your DB expects it, or dict if JSONB
                "score": score,
                # Note: Supabase might handle created_at automatically, but for history we might want to force it if possible.
                # If the table definition allows inserting created_at, we can do it. 
                # Otherwise they will all look like they happened now.
                # Let's try to just insert the main data first.
            }
            
            # Check if your table allows 'created_at' override or if it's auto-generated.
            # Usually it's default now(). We'll just insert and let it be 'now' for simplicity 
            # unless we really need historical graphs. 
            # For the graph to look nice, we might want to manually update the created_at after insert if possible,
            # or just accept they are all today. 
            # Let's try to insert 'created_at' if the schema allows.
            
            try:
                # Try inserting with created_at
                data["created_at"] = created_at
                supabase.table("quizzes").insert(data).execute()
                print(f"Added quiz for {topic}: Score {score}/{total}")
            except Exception as e:
                # Fallback without created_at
                print(f"Could not insert with custom timestamp, retrying without: {e}")
                del data["created_at"]
                supabase.table("quizzes").insert(data).execute()
                print(f"Added quiz for {topic}: Score {score}/{total} (Timestamp: Now)")

        print("Seeding complete!")

    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    seed_rohan()
