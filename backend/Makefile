.PHONY: install run test init-db clean

install:
	python -m pip install -r requirements.txt

run:
	python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

test:
	python -m pytest tests

init-db:
	python init_db_local.py

clean:
	python -c "import pathlib, shutil; [shutil.rmtree(path, ignore_errors=True) for path in pathlib.Path('.').rglob('__pycache__')]; shutil.rmtree('.pytest_cache', ignore_errors=True)"
