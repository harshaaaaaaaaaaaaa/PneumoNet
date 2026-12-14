
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

import numpy as np
import tensorflow as tf

from pathlib import Path
from PIL import Image
from threading import Lock

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = (
    BASE_DIR / "models" / "hybrid_model_11.keras"
)

IMAGE_SIZE = (320, 320)

CLASS_NAMES = {
    0: "NORMAL",
    1: "PNEUMONIA"
}

model = None
model_lock = Lock()


# Load the hybrid CNN model
def load_model():
    global model

    with model_lock:
        if model is None:

            if not MODEL_PATH.exists():
                raise FileNotFoundError(
                    f"Model not found: {MODEL_PATH}"
                )

            print("Loading PneumoNet hybrid model...")

            model = tf.keras.models.load_model(
                MODEL_PATH,
                compile=False
            )

            print("Hybrid model loaded successfully!")

    return model


# Prepare the image for both CNN branches
def preprocess_image(image: Image.Image):

    image = image.convert("RGB")

    image = image.resize(
        IMAGE_SIZE,
        Image.Resampling.BILINEAR
    )

    image_array = np.asarray(
        image,
        dtype=np.float32
    )

    image_array = np.expand_dims(
        image_array,
        axis=0
    )

    # MobileNetV2 preprocessing
    mobile_input = (
        tf.keras.applications.mobilenet_v2
        .preprocess_input(image_array.copy())
    )

    # DenseNet121 preprocessing
    dense_input = (
        tf.keras.applications.densenet
        .preprocess_input(image_array.copy())
    )

    return mobile_input, dense_input


# Generate model prediction
def predict_image(image: Image.Image):

    loaded_model = load_model()

    mobile_input, dense_input = preprocess_image(
        image
    )

    with model_lock:
        predictions = loaded_model.predict(
            [mobile_input, dense_input],
            verbose=0
        )

    predictions = predictions[0]

    if predictions.shape != (2,):
        raise ValueError("Unexpected model output shape")

    if not np.isfinite(predictions).all():
        raise ValueError("Invalid model predictions")

    predicted_index = int(
        np.argmax(predictions)
    )

    normal_score = float(predictions[0])
    pneumonia_score = float(predictions[1])

    return {
        "prediction": CLASS_NAMES[predicted_index],

        "model_score": round(
            float(predictions[predicted_index]) * 100,
            2
        ),

        "probabilities": {
            "normal": round(normal_score * 100, 2),
            "pneumonia": round(
                pneumonia_score * 100, 2
            )
        },

        "model": "MobileNetV2 + DenseNet121",

        "image_size": [320, 320],

        "research_only": True,

        "disclaimer": (
            "AI-generated research prediction. "
            "Model scores are not calibrated clinical "
            "probabilities. Not a medical diagnosis."
        )
    }
