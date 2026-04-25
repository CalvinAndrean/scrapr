FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for scrapling/playwright
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    wget \
    gnupg \
    && rm -rf /var/lib/apt/lists/*

# Install Playwright browsers and dependencies
RUN pip install --no-cache-dir playwright && \
    playwright install-deps && \
    playwright install chromium

# Copy requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source
COPY src/ ./src/

# Create volume for downloads (optional)
VOLUME /data

ENV OPENROUTER_API_KEY=${OPENROUTER_API_KEY:-}

CMD ["uvicorn", "src.app:app", "--host", "0.0.0.0", "--port", "8000"]
