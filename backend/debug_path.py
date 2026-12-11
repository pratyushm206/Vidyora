import os
import json

DATA_FILE = "data/student_data.json"

print(f"CWD: {os.getcwd()}")
print(f"Checking if {DATA_FILE} exists...")

if os.path.exists(DATA_FILE):
    print("File exists.")
    try:
        with open(DATA_FILE, "r") as f:
            data = json.load(f)
            print("JSON loaded successfully.")
    except Exception as e:
        print(f"Error loading JSON: {e}")
else:
    print("File NOT found.")
    # Try to list directories to see where we are
    print("Listing current directory:")
    print(os.listdir("."))
    if os.path.exists("backend"):
        print("Listing backend:")
        print(os.listdir("backend"))
