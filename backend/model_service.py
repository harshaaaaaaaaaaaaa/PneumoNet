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

mobile_prediction_model = None
dense_prediction_model = None

model_lock = Lock()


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


def load_prediction_models():

    global mobile_prediction_model
    global dense_prediction_model

    loaded_model = load_model()

    with model_lock:

        if mobile_prediction_model is None:

            mobile_prediction_model = tf.keras.Model(
                inputs=loaded_model.inputs[0],
                outputs=loaded_model.get_layer(
                    "global_average_pooling2d"
                ).output,
                name="mobilenet_prediction_branch"
            )

        if dense_prediction_model is None:

            dense_prediction_model = tf.keras.Model(
                inputs=loaded_model.inputs[1],
                outputs=loaded_model.get_layer(
                    "global_average_pooling2d_1"
                ).output,
                name="densenet_prediction_branch"
            )

    return (
        mobile_prediction_model,
        dense_prediction_model
    )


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

    mobile_input = (
        tf.keras.applications.mobilenet_v2
        .preprocess_input(image_array.copy())
    )

    dense_input = (
        tf.keras.applications.densenet
        .preprocess_input(image_array.copy())
    )

    return mobile_input, dense_input


def predict_image(image: Image.Image):

    loaded_model = load_model()

    mobile_model, dense_model = (
        load_prediction_models()
    )

    mobile_input, dense_input = (
        preprocess_image(image)
    )

    with model_lock:

        # Execute MobileNetV2 independently
        mobile_vector = mobile_model(
            mobile_input,
            training=False
        )

        del mobile_input

        # Execute DenseNet121 independently
        dense_vector = dense_model(
            dense_input,
            training=False
        )

        del dense_input

        # Combine the original feature vectors
        merged = loaded_model.get_layer(
            "concatenate"
        )([
            mobile_vector,
            dense_vector
        ])

        del mobile_vector
        del dense_vector

        # Original trained classification head
        hidden = loaded_model.get_layer(
            "dense"
        )(merged)

        classifier_input = loaded_model.get_layer(
            "dropout"
        )(
            hidden,
            training=False
        )

        predictions = loaded_model.get_layer(
            "dense_1"
        )(classifier_input).numpy()

    predictions = predictions[0]

    if predictions.shape != (2,):
        raise ValueError(
            "Unexpected model output shape"
        )

    if not np.isfinite(predictions).all():
        raise ValueError(
            "Invalid model predictions"
        )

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

            "normal": round(
                normal_score * 100,
                2
            ),

            "pneumonia": round(
                pneumonia_score * 100,
                2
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