FROM python:3.11-slim-bookworm

WORKDIR /app

RUN apt-get update && apt-get install -y \
    libgl1 \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1
ENV YOLO_CONFIG_DIR=/tmp/Ultralytics

COPY requirements.txt .

RUN pip install --no-cache-dir --upgrade pip

RUN pip install --no-cache-dir \
    torch==2.15.0 torchvision==0.29.2 \
    --index-url https://download.pytorch.org/whl/cpu

RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# EXPOSE 7860

# CMD ["python", "-m", "uvicorn", "ml_server:app", "--host", "0.0.0.0", "--port", "7860"]
EXPOSE 10000
CMD ["sh", "-c", "python -m uvicorn ml_server:app --host 0.0.0.0 --port ${PORT:-10000}"]