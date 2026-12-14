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

mobile_grad_model = None
dense_grad_model = None


# Load independent CNN feature extractors
def load_gradcam_model():
    global mobile_grad_model, dense_grad_model

    model = load_model()

    with model_lock:

        if mobile_grad_model is None:
            mobile_grad_model = tf.keras.Model(
                inputs=model.inputs[0],
                outputs=model.get_layer("out_relu").output,
                name="mobilenet_feature_extractor"
            )

        if dense_grad_model is None:
            dense_grad_model = tf.keras.Model(
                inputs=model.inputs[1],
                outputs=model.get_layer("relu").output,
                name="densenet_feature_extractor"
            )

    return mobile_grad_model, dense_grad_model


# Calculate Grad-CAM heatmap
def calculate_heatmap(features, gradients):

    if gradients is None:
        raise ValueError("Gradients are unavailable")

    weights = tf.reduce_mean(
        gradients,
        axis=(1, 2),
        keepdims=True
    )

    heatmap = tf.reduce_sum(
        features * weights,
        axis=-1
    )[0]

    heatmap = tf.maximum(heatmap, 0).numpy()

    if not np.isfinite(heatmap).all():
        raise ValueError("Invalid Grad-CAM values")

    return heatmap


# Normalize heatmap
def normalize_heatmap(heatmap):

    maximum = np.max(heatmap)

    if maximum > 0:
        return heatmap / maximum

    return np.zeros_like(heatmap)


# Overlay heatmap on original X-ray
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
        heatmap_image,
        dtype=np.float32
    ) / 255.0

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
        [red, green, blue],
        axis=-1
    ) * 255

    alpha = 0.5 * values[..., np.newaxis]

    overlay = np.clip(
        original * (1 - alpha) + colored * alpha,
        0,
        255
    ).astype(np.uint8)

    return Image.fromarray(overlay)


# Convert image into Base64 PNG
def encode_image(image):

    with BytesIO() as buffer:

        image.save(buffer, format="PNG")

        encoded = base64.b64encode(
            buffer.getvalue()
        ).decode("utf-8")

    return f"data:image/png;base64,{encoded}"


# Generate optimized Grad-CAM
def generate_gradcam(image):

    model = load_model()

    mobile_cam_model, dense_cam_model = (
        load_gradcam_model()
    )

    mobile_input, dense_input = preprocess_image(image)

    mobile_input = tf.convert_to_tensor(mobile_input)
    dense_input = tf.convert_to_tensor(dense_input)

    with model_lock:

        # STEP 1: Sequential CNN feature extraction

        # MobileNetV2 feature extraction
        mobile_features = mobile_cam_model(
            mobile_input,
            training=False
        )

        mobile_features = tf.stop_gradient(
            mobile_features
        )

        # DenseNet121 feature extraction
        dense_features = dense_cam_model(
            dense_input,
            training=False
        )

        dense_features = tf.stop_gradient(
            dense_features
        )

        # Retrieve original trained classifier layers

        mobile_pooling = model.get_layer(
            "global_average_pooling2d"
        )

        dense_pooling = model.get_layer(
            "global_average_pooling2d_1"
        )

        concatenate = model.get_layer("concatenate")
        hidden_layer = model.get_layer("dense")
        dropout_layer = model.get_layer("dropout")
        classifier = model.get_layer("dense_1")

        # STEP 2: Track only classifier gradients

        with tf.GradientTape(
            watch_accessed_variables=False
        ) as tape:

            tape.watch([
                mobile_features,
                dense_features
            ])

            mobile_vector = mobile_pooling(
                mobile_features
            )

            dense_vector = dense_pooling(
                dense_features
            )

            merged = concatenate([
                mobile_vector,
                dense_vector
            ])

            hidden = hidden_layer(merged)

            classifier_input = dropout_layer(
                hidden,
                training=False
            )

            # Calculate pre-softmax logits

            logits = tf.matmul(
                classifier_input,
                classifier.kernel
            )

            if classifier.use_bias:
                logits = logits + classifier.bias

            predicted_index = int(
                tf.argmax(logits[0]).numpy()
            )

            class_score = logits[:, predicted_index]

        # STEP 3: Calculate gradients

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

        # Release intermediate tensor references

        del mobile_features
        del dense_features
        del mobile_gradients
        del dense_gradients
        del mobile_input
        del dense_input
        del tape

    # STEP 4: Normalize and combine heatmaps

    mobile_heatmap = normalize_heatmap(mobile_raw)

    dense_heatmap = normalize_heatmap(dense_raw)

    combined_heatmap = (
        mobile_heatmap + dense_heatmap
    ) / 2.0

    # STEP 5: Return existing frontend response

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