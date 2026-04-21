#!/bin/bash
# Create data dir if not exists
mkdir -p ./backend/data

# Seed data if DB is empty or doesn't exist
python ./backend/seed_data.py

# Start the application
exec uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
