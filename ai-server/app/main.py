"""Mohitly food server: meal photos and food search, all on this computer.

Run (from E:\\Mohitly\\ai-server):
    .venv\\Scripts\\python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
"""
from __future__ import annotations

import base64
import binascii
import io
import logging
import os
import time
from contextlib import asynccontextmanager
from pathlib import Path

# Keep downloaded models with the project (E:), not in the user profile on C:.
os.environ.setdefault("HF_HOME", str(Path(__file__).resolve().parent.parent / ".models"))
os.environ.setdefault("HF_HUB_OFFLINE", "1")  # models are already downloaded; never fetch at runtime
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")

from fastapi import FastAPI, HTTPException, Query  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from PIL import Image, UnidentifiedImageError  # noqa: E402
from pydantic import BaseModel, Field  # noqa: E402

from .foods import search  # noqa: E402

log = logging.getLogger("mohitly")
vision = None


@asynccontextmanager
async def lifespan(_: FastAPI):
    global vision
    from .vision import MealVision

    log.warning("Loading food models (first start takes ~20 s)...")
    vision = MealVision()
    # One throw-away run so the first real photo doesn't pay for kernel and memory setup.
    t = time.perf_counter()
    vision.analyze(Image.new("RGB", (1280, 960), (200, 170, 120)))
    log.warning("Food models ready (warm-up %.1f s).", time.perf_counter() - t)
    yield


app = FastAPI(title="Mohitly food server", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

MAX_B64 = 7_000_000


class AnalyzeIn(BaseModel):
    imageBase64: str = Field(max_length=MAX_B64)
    mediaType: str = "image/jpeg"
    width: int | None = None
    height: int | None = None
    mealType: str | None = None
    userHint: str | None = None


@app.get("/health")
def health():
    return {"ok": True, "ready": vision is not None}


@app.post("/api/meals/analyze")
def analyze(body: AnalyzeIn):
    if body.mediaType not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(400, "Send a JPEG, PNG or WebP photo")
    try:
        img = Image.open(io.BytesIO(base64.b64decode(body.imageBase64, validate=True)))
        img.load()
    except (binascii.Error, UnidentifiedImageError, OSError):
        raise HTTPException(400, "That photo could not be read")
    if vision is None:
        raise HTTPException(503, "The food models are still loading. Try again in a few seconds.")
    t = time.perf_counter()
    result = vision.analyze(img)
    ms = round((time.perf_counter() - t) * 1000)
    log.warning("Photo %sx%s read in %d ms, %d dishes.", img.width, img.height, ms, len(result["items"]))
    result["serverMs"] = ms
    return result


@app.get("/api/foods/search")
def foods_search(q: str = Query(min_length=1, max_length=60), limit: int = Query(20, ge=1, le=50)):
    return {"results": search(q, limit), "source": "Indian Nutrient Databank (INDB)"}
