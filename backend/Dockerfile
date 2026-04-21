FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt ./backend/
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY . ./backend/

RUN chmod +x ./backend/start.sh

ENV PYTHONPATH=/app

CMD ["./backend/start.sh"]
