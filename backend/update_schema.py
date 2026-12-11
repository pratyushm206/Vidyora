import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

# Parse Supabase connection string or construct it
# Assuming SUPABASE_URL and KEY are for API, we need DB connection string.
# Often it's DATABASE_URL in .env
db_url = os.environ.get("DATABASE_URL")

if not db_url:
    # Fallback: try to construct from parts if available, or ask user.
    # But usually for these projects DATABASE_URL is standard.
    # If not found, I might have to use the supabase client to run SQL via RPC if enabled,
    # or just use the existing 'users' table and store everything in a JSON column if I can't alter schema.
    # Let's check .env content first (I can't see it directly, but I can check if it exists).
    # I'll assume DATABASE_URL exists for now.
    print("DATABASE_URL not found in .env")
    exit(1)

conn = psycopg2.connect(db_url)
cur = conn.cursor()

sql = """
CREATE TABLE IF NOT EXISTS public.student_profiles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    grade TEXT,
    subjects JSONB,
    exam_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id)
);

CREATE TABLE IF NOT EXISTS public.study_plans (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    plan_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_plans ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Allow all access to student_profiles" ON public.student_profiles FOR ALL USING (true);
CREATE POLICY "Allow all access to study_plans" ON public.study_plans FOR ALL USING (true);
"""

try:
    cur.execute(sql)
    conn.commit()
    print("Schema updated successfully.")
except Exception as e:
    print(f"Error updating schema: {e}")
    conn.rollback()
finally:
    cur.close()
    conn.close()
