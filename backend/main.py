
import os
import json
import logging

from io import BytesIO
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

from PIL import Image, UnidentifiedImageError

from backend.model_service import load_model, predict_image
from backend.gradcam_service import generate_gradcam

BASE_DIR = Path(__file__).resolve().parent

MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 20_000_000

Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS

ALLOWED_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp"
}

ALLOWED_FORMATS = {
    "JPEG",
    "PNG",
    "WEBP"
}

logger = logging.getLogger(__name__)


# Load model when server starts
@asynccontextmanager
async def lifespan(app: FastAPI):

    await run_in_threadpool(load_model)

    print("PneumoNet API is ready!")

    yield


# Initialize FastAPI
app = FastAPI(
    title="PneumoNet API",
    description=(
        "Hybrid CNN-based pneumonia classification "
        "for research purposes only."
    ),
    version="1.0.0",
    lifespan=lifespan
)



# Single-process resource guard. Global limit avoids trusting spoofable IP headers.
import asyncio
import time
from collections import deque
from starlette.responses import JSONResponse

class InferenceGuard:
    def __init__(self, app):
        self.app = app
        self.active = False
        self.requests = deque()

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        async def secure_send(message):
            if message["type"] == "http.response.start":
                message["headers"] = list(message.get("headers", [])) + [
                    (b"x-content-type-options", b"nosniff"),
                    (b"cache-control", b"no-store"),
                    (b"referrer-policy", b"no-referrer"),
                ]
            await send(message)

        async def reject(status, detail, headers=None):
            await JSONResponse({"detail": detail}, status_code=status,
                               headers=headers)(scope, receive, secure_send)

        if scope["method"] != "POST" or scope["path"].rstrip("/") not in {"/predict", "/gradcam"}:
            return await self.app(scope, receive, secure_send)

        now = time.monotonic()
        while self.requests and now - self.requests[0] >= 60:
            self.requests.popleft()
        if self.active or len(self.requests) >= 12:
            return await reject(429, "Server busy. Please retry shortly.",
                                {"Retry-After": "10"})

        self.active = True
        self.requests.append(now)
        try:
            limit = MAX_FILE_SIZE + 65536
            body = bytearray()
            deadline = time.monotonic() + 30
            while True:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    return await reject(408, "Upload timed out.")
                try:
                    message = await asyncio.wait_for(receive(), timeout=remaining)
                except asyncio.TimeoutError:
                    return await reject(408, "Upload timed out.")
                if message["type"] == "http.disconnect":
                    return
                chunk = message.get("body", b"")
                if len(body) + len(chunk) > limit:
                    return await reject(413, "Request body is too large.")
                body.extend(chunk)
                if not message.get("more_body", False):
                    break
            sent = False
            async def replay():
                nonlocal sent
                if not sent:
                    sent = True
                    return {"type": "http.request", "body": bytes(body), "more_body": False}
                return await receive()
            await self.app(scope, replay, secure_send)
        finally:
            self.active = False

# Register before CORS so CORS also covers guard-generated errors.
app.add_middleware(InferenceGuard)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "https://harshaaaaaaaaaaaaa.github.io"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"]
)


# Root endpoint
@app.get("/")
def root():

    return {
        "application": "PneumoNet",
        "version": "1.0.0",
        "status": "running",
        "research_only": True,
        "documentation": "/docs"
    }


# Health check endpoint
@app.get("/health")
def health():

    return {
        "status": "healthy",
        "model_loaded": True,
        "model": "MobileNetV2 + DenseNet121",
        "research_only": True
    }


# Model information endpoint
@app.get("/model-info")
def model_info():

    return {
        "name": "PneumoNet Hybrid CNN",
        "architecture": [
            "MobileNetV2",
            "DenseNet121"
        ],
        "input_shape": [320, 320, 3],
        "number_of_inputs": 2,
        "output_classes": [
            "NORMAL",
            "PNEUMONIA"
        ],
        "total_parameters": 9886082,
        "activation": "softmax",
        "preprocessing": "model_specific",
        "research_only": True
    }


# Model evaluation metrics
@app.get("/metrics")
def metrics():

    results_path = (
        BASE_DIR / "evaluation_results.json"
    )

    if not results_path.exists():

        raise HTTPException(
            status_code=404,
            detail="Evaluation results not found."
        )

    with open(
        results_path,
        "r",
        encoding="utf-8"
    ) as file:

        return json.load(file)


# Image prediction endpoint
@app.post("/predict")
async def predict(file: UploadFile = File(...)):

    try:

        # Validate content type
        if file.content_type not in ALLOWED_TYPES:

            raise HTTPException(
                status_code=415,
                detail="Only JPEG, PNG and WEBP images are supported."
            )

        # Limit uploaded image size
        contents = await file.read(
            MAX_FILE_SIZE + 1
        )

        if len(contents) > MAX_FILE_SIZE:

            raise HTTPException(
                status_code=413,
                detail="Image must not exceed 10 MB."
            )

        if not contents:

            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty."
            )

        # Validate and decode image
        with Image.open(BytesIO(contents)) as img:

            if img.format not in ALLOWED_FORMATS:

                raise HTTPException(
                    status_code=415,
                    detail="Unsupported image format."
                )

            if img.width * img.height > MAX_IMAGE_PIXELS:

                raise HTTPException(
                    status_code=413,
                    detail="Image resolution is too large."
                )

            img.verify()

        with Image.open(BytesIO(contents)) as img:

            image = img.convert("RGB")

        # Run hybrid CNN prediction
        result = await run_in_threadpool(
            predict_image,
            image
        )

        return {
            "success": True,
            **result
        }

    except HTTPException:

        raise

    except Image.DecompressionBombError:

        raise HTTPException(
            status_code=413,
            detail="Image resolution is too large."
        )

    except (UnidentifiedImageError, OSError):

        raise HTTPException(
            status_code=400,
            detail="Invalid or corrupted image."
        )

    except Exception:

        logger.error("Prediction failed.")

        raise HTTPException(
            status_code=500,
            detail="Prediction failed."
        )

    finally:

        await file.close()


# Grad-CAM endpoint
@app.post("/gradcam")
async def gradcam(file: UploadFile = File(...)):

    try:

        # Validate content type
        if file.content_type not in ALLOWED_TYPES:

            raise HTTPException(
                status_code=415,
                detail="Only JPEG, PNG and WEBP images are supported."
            )

        # Limit uploaded image size
        contents = await file.read(
            MAX_FILE_SIZE + 1
        )

        if len(contents) > MAX_FILE_SIZE:

            raise HTTPException(
                status_code=413,
                detail="Image must not exceed 10 MB."
            )

        if not contents:

            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty."
            )

        # Validate and decode image
        with Image.open(BytesIO(contents)) as img:

            if img.format not in ALLOWED_FORMATS:

                raise HTTPException(
                    status_code=415,
                    detail="Unsupported image format."
                )

            if img.width * img.height > MAX_IMAGE_PIXELS:

                raise HTTPException(
                    status_code=413,
                    detail="Image resolution is too large."
                )

            img.verify()

        with Image.open(BytesIO(contents)) as img:

            image = img.convert("RGB")

        # Generate Grad-CAM overlays
        result = await run_in_threadpool(
            generate_gradcam,
            image
        )

        return {
            "success": True,
            **result
        }

    except HTTPException:

        raise

    except Image.DecompressionBombError:

        raise HTTPException(
            status_code=413,
            detail="Image resolution is too large."
        )

    except (UnidentifiedImageError, OSError):

        raise HTTPException(
            status_code=400,
            detail="Invalid or corrupted image."
        )

    except Exception:

        logger.error("Grad-CAM generation failed.")

        raise HTTPException(
            status_code=500,
            detail="Grad-CAM generation failed."
        )

    finally:

        await file.close()
