import base64
from io import BytesIO

import numpy as np
import tensorflow as tf
from PIL import Image

from backend.model_service import (
    load_model,
    preprocess_image,
    model_lock,
    CLASS_NAMES,
    IMAGE_SIZE,
)

grad_model = None


def load_gradcam_model():
    global grad_model

    model = load_model()

    with model_lock:
        if grad_model is None:
            grad_model = tf.keras.Model(
                inputs=model.inputs,
                outputs=[
                    model.get_layer("out_relu").output,
                    model.get_layer("relu").output,
                    model.get_layer("dense_1").input,
                ],
            )

    return grad_model


def calculate_heatmap(features, gradients):
    if gradients is None:
        raise ValueError("Gradients are unavailable")

    weights = tf.reduce_mean(
        gradients, axis=(1, 2), keepdims=True
    )

    heatmap = tf.reduce_sum(
        features * weights, axis=-1
    )[0]

    heatmap = tf.maximum(heatmap, 0)

    heatmap = heatmap.numpy()

    if not np.isfinite(heatmap).all():
        raise ValueError("Invalid Grad-CAM values")

    return heatmap


def normalize_heatmap(heatmap):
    maximum = np.max(heatmap)

    if maximum > 0:
        return heatmap / maximum

    return np.zeros_like(heatmap)


def create_overlay(image, heatmap):
    original = np.asarray(
        image.convert("RGB").resize(
            IMAGE_SIZE,
            Image.Resampling.BILINEAR
        ),
        dtype=np.float32
    )

    heatmap_image = Image.fromarray(
        np.uint8(np.clip(heatmap, 0, 1) * 255)
    )

    heatmap_image = heatmap_image.resize(
        IMAGE_SIZE,
        Image.Resampling.BILINEAR
    )

    values = np.asarray(
        heatmap_image, dtype=np.float32
    ) / 255.0

    # Generate a JET-style color map
    red = np.clip(
        1.5 - np.abs(4 * values - 3), 0, 1
    )

    green = np.clip(
        1.5 - np.abs(4 * values - 2), 0, 1
    )

    blue = np.clip(
        1.5 - np.abs(4 * values - 1), 0, 1
    )

    colored = np.stack(
        [red, green, blue], axis=-1
    ) * 255

    alpha = 0.5 * values[..., np.newaxis]

    overlay = np.clip(
        original * (1 - alpha) + colored * alpha,
        0,
        255
    ).astype(np.uint8)

    return Image.fromarray(overlay)


def encode_image(image):
    buffer = BytesIO()
    image.save(buffer, format="PNG")

    encoded = base64.b64encode(
        buffer.getvalue()
    ).decode("utf-8")

    return f"data:image/png;base64,{encoded}"


def generate_gradcam(image):
    model = load_model()
    cam_model = load_gradcam_model()

    mobile_input, dense_input = preprocess_image(image)

    mobile_input = tf.convert_to_tensor(mobile_input)
    dense_input = tf.convert_to_tensor(dense_input)

    with model_lock:
        with tf.GradientTape() as tape:
            tape.watch([mobile_input, dense_input])

            mobile_features, dense_features, classifier_input = (
                cam_model(
                    [mobile_input, dense_input],
                    training=False
                )
            )

            classifier = model.get_layer("dense_1")

            # Use pre-softmax logits to avoid
            # saturated softmax gradients.
            logits = tf.matmul(
                classifier_input,
                classifier.kernel
            )

            if classifier.use_bias:
                logits = logits + classifier.bias

            probabilities = tf.nn.softmax(logits)

            predicted_index = int(
                tf.argmax(probabilities[0]).numpy()
            )

            class_score = logits[:, predicted_index]

        mobile_gradients, dense_gradients = tape.gradient(
            class_score,
            [mobile_features, dense_features]
        )

    mobile_raw = calculate_heatmap(
        mobile_features,
        mobile_gradients
    )

    dense_raw = calculate_heatmap(
        dense_features,
        dense_gradients
    )

    mobile_heatmap = normalize_heatmap(mobile_raw)
    dense_heatmap = normalize_heatmap(dense_raw)

    # Equal-weight visualization of both branches.
    combined_heatmap = (
        mobile_heatmap + dense_heatmap
    ) / 2.0

    return {
        "success": True,
        "prediction": CLASS_NAMES[predicted_index],
        "method": "Grad-CAM",
        "target": "Predicted class logit",

        "mobilenet_heatmap": encode_image(
            create_overlay(image, mobile_heatmap)
        ),

        "densenet_heatmap": encode_image(
            create_overlay(image, dense_heatmap)
        ),

        "combined_heatmap": encode_image(
            create_overlay(image, combined_heatmap)
        ),

        "activation_available": {
            "mobilenet": bool(np.max(mobile_raw) > 0),
            "densenet": bool(np.max(dense_raw) > 0)
        },

        "research_only": True,

        "disclaimer": (
            "Grad-CAM visualizes model influences, "
            "not confirmed disease locations. "
            "Not a medical diagnosis."
        )
    }
