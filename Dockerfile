# Vigil scoring API: works on Hugging Face Spaces (Docker SDK), Render, Fly, Railway.
FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY vigil/ vigil/
COPY api/ api/
COPY artifacts/ artifacts/
ENV PORT=7860 VIGIL_CORS=*
EXPOSE 7860
CMD ["sh", "-c", "uvicorn api.main:app --host 0.0.0.0 --port ${PORT}"]
