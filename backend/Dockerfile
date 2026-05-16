FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for pymysql and cryptography
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libc-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . /app/backend
ENV PYTHONPATH=/app

# Run the app. Seeding should be done carefully manually or via a separate job if needed.
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
