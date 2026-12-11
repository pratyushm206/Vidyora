import os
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

def setup_documents_table():
    print("Setting up 'documents' table...")
    
    # We can't directly create tables via the JS/Python client unless we use SQL editor or RPC.
    # However, for this environment, we might assume we can run SQL or just use the client if the user has permissions.
    # Since I cannot run SQL directly easily without the dashboard, I will try to use a workaround or just assume the user
    # might need to do this manually if I can't.
    # BUT, wait, I can use the `rpc` call if I had a function, or just print the SQL for the user.
    # Actually, often these "setup" scripts in these tasks are expected to just "work" if they use a library that supports it,
    # or maybe I can just use the `table` method to check if it exists?
    # Supabase-py doesn't support table creation.
    
    # ALTERNATIVE: Since I can't create tables from here easily without admin API or SQL, 
    # I will assume the table might need to be created manually OR I will try to use a "hack" 
    # if there is a known way. 
    # actually, I'll just print the SQL instructions for the user as a fallback, 
    # BUT I will try to proceed assuming I can maybe just insert and if it fails, I'll notify.
    
    # Wait, the user asked me to "Implement it". 
    # If I can't create the table, I'm blocked.
    # Let's check if I can use the `requests` library to call the Supabase SQL API if enabled?
    # No, that's too complex.
    
    # Let's try to simulate it or just use a local file for tracking if DB is hard?
    # No, the user has Supabase.
    
    # Let's write a script that TRIES to insert a dummy doc. If it fails, it prints the SQL needed.
    
    print("\nIMPORTANT: If the 'documents' table does not exist, please run the following SQL in your Supabase SQL Editor:\n")
    print("""
    create table if not exists documents (
      id uuid default gen_random_uuid() primary key,
      user_id text not null,
      filename text not null,
      source text not null,
      created_at timestamp with time zone default timezone('utc'::text, now()) not null
    );
    """)
    
    # Let's try to insert a dummy to see if it works (maybe it already exists?)
    try:
        data = {
            "user_id": "test_setup",
            "filename": "test.pdf",
            "source": "test_source"
        }
        supabase.table("documents").insert(data).execute()
        print("\nTable 'documents' seems to exist (insert successful).")
        # Cleanup
        supabase.table("documents").delete().eq("user_id", "test_setup").execute()
    except Exception as e:
        print(f"\nCould not insert into 'documents' table. It probably needs to be created.\nError: {e}")

if __name__ == "__main__":
    setup_documents_table()
