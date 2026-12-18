
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

import random
import numpy as np
import tensorflow as tf
from pathlib import Path
from PIL import Image

# File paths
BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "models" / "hybrid_model_11.keras"

IMAGE_SIZE = (320, 320)
SAMPLES_PER_CLASS = 30
BATCH_SIZE = 4

SUPPORTED_EXTENSIONS = (".jpg", ".jpeg", ".png")
CLASS_NAMES = ("NORMAL", "PNEUMONIA")

random.seed(42)


def dataset_root():
    configured = os.environ.get("PNEUMONET_DATASET_PATH", "")
    configured = configured.strip().strip('"').strip("'")

    if configured:
        return Path(configured).expanduser()

    return BASE_DIR.parent / "chest_xray"


def configuration_help(split):
    default_path = BASE_DIR.parent / "chest_xray"

    return (
        "Set PNEUMONET_DATASET_PATH to the dataset root that contains "
        "the 'train' and 'test' folders. Each split must contain NORMAL "
        "and PNEUMONIA directories with .jpg, .jpeg, or .png images.\n"
        f"This script uses the '{split}' split.\n"
        f"If PNEUMONET_DATASET_PATH is not set, the default is: {default_path}\n"
        "Windows (Command Prompt):\n"
        "  set PNEUMONET_DATASET_PATH=C:\\path\\to\\chest_xray\n"
        "Windows (PowerShell):\n"
        "  $env:PNEUMONET_DATASET_PATH = 'C:\\path\\to\\chest_xray'\n"
        "Linux and macOS:\n"
        "  export PNEUMONET_DATASET_PATH=/path/to/chest_xray"
    )


def supported_images(folder):
    try:
        entries = list(folder.iterdir())
    except OSError as exc:
        raise OSError(f"Cannot read directory: {folder} ({exc})") from exc

    return sorted(
        path for path in entries
        if path.is_file() and path.suffix.lower() in SUPPORTED_EXTENSIONS
    )


def validate_split(root, split):
    problems = []
    class_files = {}
    split_dir = root / split

    if not root.exists():
        problems.append(f"Dataset root does not exist: {root}")
    elif not root.is_dir():
        problems.append(f"Dataset root is not a directory: {root}")
    elif not split_dir.exists():
        problems.append(f"Split directory does not exist: {split_dir}")
    elif not split_dir.is_dir():
        problems.append(f"Split path is not a directory: {split_dir}")
    else:
        for class_name in CLASS_NAMES:
            class_dir = split_dir / class_name

            if not class_dir.exists():
                problems.append(f"Class directory does not exist: {class_dir}")
                continue

            if not class_dir.is_dir():
                problems.append(f"Class path is not a directory: {class_dir}")
                continue

            try:
                images = supported_images(class_dir)
            except OSError as exc:
                problems.append(str(exc))
                continue

            if not images:
                problems.append(
                    "No supported images (.jpg, .jpeg, .png) in: "
                    f"{class_dir}"
                )
                continue

            class_files[class_name] = images

    if problems:
        details = "\n".join(f"- {item}" for item in problems)
        raise SystemExit(
            "Dataset validation failed.\n"
            f"Dataset root: {root}\n"
            f"{details}\n\n"
            f"{configuration_help(split)}"
        )

    return class_files


DATASET_ROOT = dataset_root()
class_files = validate_split(DATASET_ROOT, "train")

print(f"Dataset root: {DATASET_ROOT}")
print("Using split: train")

# Load hybrid model
print("Loading hybrid model...")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("Model loaded successfully!")
print("Input shapes:", model.input_shape)
print("Output shape:", model.output_shape)

# Select balanced training samples
images = []
labels = []

for label, class_name in enumerate(
    ["NORMAL", "PNEUMONIA"]
):
    files = class_files[class_name]

    selected = random.sample(
        files,
        min(SAMPLES_PER_CLASS, len(files))
    )

    for file in selected:
        with Image.open(file) as img:
            img = img.convert("RGB")
            img = img.resize(
                IMAGE_SIZE,
                Image.Resampling.BILINEAR
            )

            images.append(
                np.asarray(img, dtype=np.float32)
            )
            labels.append(label)

X = np.array(images, dtype=np.float32)
y = np.array(labels)

print("\nSelected images:", len(X))
print("Image shape:", X.shape)

# Different preprocessing methods
def preprocess(images, method):

    if method == "rescale":
        return [
            images / 255.0,
            images / 255.0
        ]

    elif method == "model_specific":
        mobile = (
            tf.keras.applications.mobilenet_v2
            .preprocess_input(images.copy())
        )

        dense = (
            tf.keras.applications.densenet
            .preprocess_input(images.copy())
        )

        return [mobile, dense]

    elif method == "raw":
        return [
            images.copy(),
            images.copy()
        ]

    elif method == "minus_one_to_one":
        normalized = images / 127.5 - 1.0

        return [normalized, normalized]

    else:
        raise ValueError("Unknown method")


methods = [
    "rescale",
    "model_specific",
    "raw",
    "minus_one_to_one"
]

results = []

# Evaluate preprocessing configurations
for method in methods:

    print("\n" + "=" * 50)
    print("Testing method:", method)
    print("=" * 50)

    inputs = preprocess(X, method)

    predictions = model.predict(
        inputs,
        batch_size=BATCH_SIZE,
        verbose=1
    )

    if not np.isfinite(predictions).all():
        print("Invalid model outputs. Skipping.")
        continue

    predicted_classes = np.argmax(
        predictions,
        axis=1
    )

    # Check both possible class mappings
    for reversed_mapping in [False, True]:

        mapped = (
            1 - predicted_classes
            if reversed_mapping
            else predicted_classes
        )

        accuracy = np.mean(mapped == y)

        normal_accuracy = np.mean(
            mapped[y == 0] == 0
        )

        pneumonia_accuracy = np.mean(
            mapped[y == 1] == 1
        )

        mapping = (
            "0=PNEUMONIA, 1=NORMAL"
            if reversed_mapping
            else "0=NORMAL, 1=PNEUMONIA"
        )

        results.append({
            "method": method,
            "mapping": mapping,
            "accuracy": accuracy,
            "normal_accuracy": normal_accuracy,
            "pneumonia_accuracy": pneumonia_accuracy
        })

        print("\nClass mapping:", mapping)
        print(f"Accuracy: {accuracy * 100:.2f}%")
        print(f"Normal recall: {normal_accuracy * 100:.2f}%")
        print(f"Pneumonia recall: {pneumonia_accuracy * 100:.2f}%")

# Rank configurations
results.sort(
    key=lambda r: r["accuracy"],
    reverse=True
)

print("\n" + "=" * 60)
print("PREPROCESSING COMPARISON RESULTS")
print("=" * 60)

for i, result in enumerate(results, 1):

    print(f"\nRank {i}")
    print("Method:", result["method"])
    print("Mapping:", result["mapping"])
    print(f"Accuracy: {result['accuracy'] * 100:.2f}%")
    print(f"Normal recall: {result['normal_accuracy'] * 100:.2f}%")
    print(f"Pneumonia recall: {result['pneumonia_accuracy'] * 100:.2f}%")

if results:
    best = results[0]

    print("\n" + "=" * 60)
    print("BEST CANDIDATE CONFIGURATION")
    print("=" * 60)

    print("Preprocessing:", best["method"])
    print("Class mapping:", best["mapping"])
    print(f"Sample accuracy: {best['accuracy'] * 100:.2f}%")

    print("\nResearch evaluation only.")
    print("Independent test evaluation is still required.")
else:
    print("No valid configurations found.")
