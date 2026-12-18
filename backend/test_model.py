
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

import json
import numpy as np
import tensorflow as tf
from pathlib import Path
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "models" / "hybrid_model_11.keras"

IMAGE_SIZE = (320, 320)
BATCH_SIZE = 4

SUPPORTED_EXTENSIONS = (".jpg", ".jpeg", ".png")
CLASS_NAMES = ("NORMAL", "PNEUMONIA")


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
class_files = validate_split(DATASET_ROOT, "test")

print(f"Dataset root: {DATASET_ROOT}")
print("Using split: test")

print("Loading hybrid model...")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("Model loaded successfully!")

files = []
labels = []

for label, class_name in enumerate(
    ["NORMAL", "PNEUMONIA"]
):
    for file in class_files[class_name]:
        files.append(file)
        labels.append(label)

y_true = np.array(labels)
y_pred = []

print("Total test images:", len(files))

# Batch-wise prediction
for start in range(0, len(files), BATCH_SIZE):

    batch_files = files[start:start + BATCH_SIZE]
    images = []

    for file in batch_files:

        with Image.open(file) as img:

            img = img.convert("RGB")

            img = img.resize(
                IMAGE_SIZE,
                Image.Resampling.BILINEAR
            )

            images.append(
                np.asarray(img, dtype=np.float32)
            )

    X = np.array(images, dtype=np.float32)

    mobile_input = (
        tf.keras.applications.mobilenet_v2
        .preprocess_input(X.copy())
    )

    dense_input = (
        tf.keras.applications.densenet
        .preprocess_input(X.copy())
    )

    predictions = model.predict(
        [mobile_input, dense_input],
        verbose=0
    )

    if not np.isfinite(predictions).all():
        raise ValueError("Invalid model predictions")

    classes = np.argmax(predictions, axis=1)

    y_pred.extend(classes.tolist())

    completed = min(
        start + BATCH_SIZE,
        len(files)
    )

    print(
        f"\rProcessed: {completed}/{len(files)}",
        end="",
        flush=True
    )

y_pred = np.array(y_pred)

# Confusion matrix
TN = int(np.sum((y_true == 0) & (y_pred == 0)))
FP = int(np.sum((y_true == 0) & (y_pred == 1)))
FN = int(np.sum((y_true == 1) & (y_pred == 0)))
TP = int(np.sum((y_true == 1) & (y_pred == 1)))

def safe_div(a, b):
    return a / b if b else 0.0

accuracy = safe_div(TP + TN, len(y_true))
precision = safe_div(TP, TP + FP)
recall = safe_div(TP, TP + FN)
specificity = safe_div(TN, TN + FP)

f1 = safe_div(
    2 * precision * recall,
    precision + recall
)

balanced_accuracy = (recall + specificity) / 2

print("\n\n" + "=" * 60)
print("PNEUMONET TEST EVALUATION RESULTS")
print("=" * 60)

print(f"Total images: {len(y_true)}")
print(f"Accuracy: {accuracy * 100:.2f}%")
print(f"Precision: {precision * 100:.2f}%")
print(f"Recall: {recall * 100:.2f}%")
print(f"Specificity: {specificity * 100:.2f}%")
print(f"F1 Score: {f1 * 100:.2f}%")
print(f"Balanced Accuracy: {balanced_accuracy * 100:.2f}%")

print("\nConfusion Matrix:")
print(f"True Negative:  {TN}")
print(f"False Positive: {FP}")
print(f"False Negative: {FN}")
print(f"True Positive:  {TP}")

# Save results for frontend integration
results = {
    "model": MODEL_PATH.name,
    "preprocessing": "model_specific",
    "class_mapping": {
        "0": "NORMAL",
        "1": "PNEUMONIA"
    },
    "total_images": len(y_true),
    "accuracy": round(accuracy * 100, 2),
    "precision": round(precision * 100, 2),
    "recall": round(recall * 100, 2),
    "specificity": round(specificity * 100, 2),
    "f1_score": round(f1 * 100, 2),
    "balanced_accuracy": round(
        balanced_accuracy * 100, 2
    ),
    "confusion_matrix": {
        "TN": TN,
        "FP": FP,
        "FN": FN,
        "TP": TP
    },
    "evaluation_note": (
        "Research evaluation on local test split. "
        "Original training data independence unverified."
    )
}

output_path = BASE_DIR / "evaluation_results.json"

with open(output_path, "w", encoding="utf-8") as file:
    json.dump(results, file, indent=4)

print("\nResults saved to:", output_path)
print("Evaluation completed successfully!")
