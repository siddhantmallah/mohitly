# Mohitly food server for a Hugging Face Space (Docker SDK, free CPU hardware).
FROM python:3.12-slim

# Spaces run the container as user 1000.
RUN useradd -m -u 1000 user
USER user
ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/home/user/app/.models \
    HF_HUB_DISABLE_TELEMETRY=1
WORKDIR /home/user/app

# CPU-only PyTorch (the default Linux wheel bundles CUDA and is several GB bigger).
COPY --chown=user requirements.txt .
RUN pip install --no-cache-dir --user torch --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir --user -r requirements.txt

# Bake the models into the image so the server never downloads at run time.
COPY --chown=user scripts/download_models.py scripts/
RUN python scripts/download_models.py

COPY --chown=user app ./app
COPY --chown=user data/foods.json data/dishes.json ./data/

ENV HF_HUB_OFFLINE=1
EXPOSE 7860
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
