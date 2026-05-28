FROM python:3.11-slim

WORKDIR /app

# Install dependencies first (cached layer)
COPY fuzzy/service/requirements.txt requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Copy the whole fuzzy package so `from fuzzy.engine import ...` resolves
COPY fuzzy/ fuzzy/

EXPOSE 8002

CMD ["uvicorn", "fuzzy.service.main:app", "--host", "0.0.0.0", "--port", "8002"]
