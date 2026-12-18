# PneumoNet — Explainable AI-Powered Pneumonia Detection Using Hybrid Deep Learning

## Technology badges

![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-JSX-F7DF1E?logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.168-009688?logo=fastapi&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-2.20-FF6F00?logo=tensorflow&logoColor=white)
![Keras](https://img.shields.io/badge/Keras-3.16-D00000?logo=keras&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-workflow-2088FF?logo=githubactions&logoColor=white)
![Tailscale](https://img.shields.io/badge/Tailscale-Funnel-242424?logo=tailscale&logoColor=white)

Versions follow `package.json`, `backend/requirements.txt`, `.python-version`, and `.github/workflows/deploy.yml`. The Python environment installs `tensorflow-cpu`.

## Project overview

PneumoNet is a full-stack research application for binary chest X-ray classification. A React dashboard sends an image to FastAPI. The API runs `backend/models/hybrid_model_11.keras`, a hybrid MobileNetV2 and DenseNet121 network, and returns an argmax label, both class scores, and Grad-CAM visualizations.

The label is the class with the larger softmax output. A settings value in the browser does not change that decision. The frontend is a static site. Prediction history stays in the browser and stores the label, scores, model name, and timestamp, not the image or filename.

This project is a research and technical demonstration. It is not a medical device and does not provide a diagnosis.

## Live demonstration

- Frontend: <https://harshaaaaaaaaaaaaa.github.io/PneumoNet/>
- Repository: <https://github.com/harshaaaaaaaaaaaaa/PneumoNet>
- Backend: <https://harsha.tailfc2867.ts.net>
- Health endpoint: <https://harsha.tailfc2867.ts.net/health>

GitHub Pages hosts the static frontend. Inference runs on a host laptop, published over HTTPS by Tailscale Funnel. The API responds only while the laptop is on and connected, the FastAPI server is running, and Tailscale Funnel remains operational. The dashboard can still load when the API is down; upload, prediction, and Grad-CAM then fail.

## Table of contents

- [Technology badges](#technology-badges)
- [Project overview](#project-overview)
- [Live demonstration](#live-demonstration)
- [Key features](#key-features)
- [System architecture](#system-architecture)
- [Hybrid CNN architecture](#hybrid-cnn-architecture)
- [Dataset](#dataset)
- [Model performance](#model-performance)
- [Explainable AI](#explainable-ai)
- [Project structure](#project-structure)
- [Local installation](#local-installation)
- [API documentation](#api-documentation)
- [Reproducing evaluation results](#reproducing-evaluation-results)
- [Deployment](#deployment)
- [Security and limitations](#security-and-limitations)
- [Future enhancements](#future-enhancements)

## Key features

- Chest X-ray upload with JPEG, PNG, and WEBP checks, a 10 MB limit, and model-specific preprocessing
- Hybrid CNN inference with MobileNetV2 and DenseNet121
- Normal and pneumonia scores on a 0–100 scale, with the label chosen by argmax
- MobileNetV2, DenseNet121, and combined Grad-CAM visualizations
- Downloadable PNG heatmaps
- Local prediction history in `localStorage`
- Evaluation reports for the verified test-split metrics, including a downloadable text summary
- Responsive dashboard with analysis, history, reports, and settings views
- Dark and light themes for the current session
- HTTPS REST API integration, with plain HTTP limited to `localhost` and `127.0.0.1`

## System architecture

```mermaid
flowchart LR
    user[User]
    frontend[GitHub Pages React frontend]
    https[HTTPS API]
    funnel[Tailscale Funnel]
    api[FastAPI]
    prep[Image preprocessing]
    mobile[MobileNetV2]
    densenet[DenseNet121]
    concat[Feature concatenation]
    head[Dense classification head]
    results[Prediction and Grad-CAM results]

    user --> frontend --> https --> funnel --> api --> prep
    prep --> mobile --> concat
    prep --> densenet --> concat
    concat --> head --> results --> frontend
```

The browser does not load the Keras weights. Vite builds a static bundle, GitHub Pages serves it under `/PneumoNet/`, and `HashRouter` handles the client routes. `VITE_API_URL` is the API origin. In production that origin is the Tailscale Funnel URL. FastAPI validates the upload and runs preprocessing and inference in a worker thread, with one inference active at a time.

## Hybrid CNN architecture

The checkpoint has two inputs. Both are the same RGB image resized to 320 × 320 with bilinear interpolation. MobileNetV2 receives `mobilenet_v2.preprocess_input`. DenseNet121 receives `densenet.preprocess_input`. Global average pooling produces the two feature vectors, which are concatenated before the dense head.

| Component | Specification |
|---|---|
| Input dimensions | 320 × 320 × 3 |
| Model inputs | Two |
| MobileNetV2 features | 1280 |
| DenseNet121 features | 1024 |
| Combined features | 2304 |
| Dense layer | 256 neurons, ReLU |
| Dropout | 0.5 |
| Output | Two neurons, Softmax |
| Total parameters | 9,886,082 |
| Trainable parameters | 3,354,498 |
| Non-trainable parameters | 6,531,584 |
| Dense(256) parameters | 590,080 |
| Dropout parameters | 0 |
| Dense(2) parameters | 514 |
| Classification head parameters | 590,594 |

Class index `0` is `NORMAL` and class index `1` is `PNEUMONIA`. The served label is `argmax` of the two softmax outputs. Dropout runs with `training=False` during prediction, so it does not mask units at inference.

The classification head contains 590,594 parameters: 590,080 in Dense(256), none in Dropout, and 514 in Dense(2). The checkpoint has 3,354,498 trainable parameters in total, so the head does not contain every trainable parameter. This repository does not record which remaining layers were trained or how the backbones were frozen or fine-tuned. The original optimizer, schedule, and training images are not included.

**Depthwise separable convolution.** MobileNetV2 splits a convolution into a per-channel depthwise filter and a pointwise 1 × 1 combination.

**Inverted residual connections.** A MobileNetV2 block expands the channels, applies a depthwise convolution, and projects them back to a narrower representation. When the block uses a residual link, that link joins the narrow ends.

**Dense connectivity.** DenseNet121 passes each layer the concatenated maps of the preceding layers. The branch used here ends in a 1024-dimensional pooled vector.

**Feature fusion.** Concatenation joins the 1280-dimensional and 1024-dimensional pooled vectors into 2304 features. Dense(256, ReLU), Dropout(0.5), and Dense(2, softmax) map that vector to the two classes.

**Transfer learning.** The hybrid model contains 9,886,082 total parameters, including 3,354,498 trainable and 6,531,584 non-trainable parameters. The classification head contains 590,594 parameters. The original backbone freezing and fine-tuning strategy has not been verified.

## Dataset

The reference collection is [Chest X-Ray Images (Pneumonia)](https://www.kaggle.com/datasets/paultimothymooney/chest-xray-pneumonia) by Paul Mooney on Kaggle.

| Split | Normal | Pneumonia | Total |
|---|---:|---:|---:|
| Training | 1341 | 3875 | 5216 |
| Validation | 8 | 8 | 16 |
| Testing | 234 | 390 | 624 |
| Total | 1583 | 4273 | 5856 |

These are the available counts in that dataset. Each split has `NORMAL` and `PNEUMONIA` folders. The training configuration for this checkpoint is not in the repository, and independence between the published test split and the images used to train the checkpoint has not been verified.

The images are not committed. Evaluation scripts read `PNEUMONET_DATASET_PATH`, documented under [Reproducing evaluation results](#reproducing-evaluation-results).

## Model performance

`backend/test_model.py` scores the full test split with model-specific preprocessing and argmax labels. Pneumonia is the positive class. `GET /metrics` returns these figures from `backend/evaluation_results.json`. The Reports page displays the same values.

| Metric | Result |
|---|---:|
| Accuracy | 84.94% |
| Precision | 80.96% |
| Recall | 99.23% |
| Specificity | 61.11% |
| F1 Score | 89.17% |
| Balanced Accuracy | 80.17% |

| Actual / Predicted | Normal | Pneumonia |
|---|---:|---:|
| Normal | 143 | 91 |
| Pneumonia | 3 | 387 |

Recall is 387 / 390: argmax misses 3 of 390 pneumonia images. Specificity is 143 / 234: 91 normal images are labeled pneumonia. Those false positives keep precision near 81%. On this split the argmax decision is sensitive and comparatively non-specific. Many normal studies would be flagged for review. That is a research observation about this checkpoint, not a clinical performance claim.

A portable evaluation script regenerated `backend/evaluation_results.json` with identical contents. The match was verified with SHA-256. The file states that this is a research evaluation on a local test split and that original training-data independence is unverified.

`backend/evaluate_model.py` compares preprocessing on a seeded sample of 30 training images per class. It does not rewrite `evaluation_results.json`.

## Explainable AI

Grad-CAM attributes the predicted class to locations in a convolutional feature map. For each branch, the service takes the gradient of the predicted-class logit with respect to the last convolutional activation: `out_relu` in MobileNetV2 and `relu` in DenseNet121. Each channel weight is the spatial mean of that gradient. The weighted sum of channels, passed through a ReLU, is the raw heatmap. Each map is divided by its own maximum and drawn over the resized radiograph.

The combined image is the mean of the two normalized heatmaps. It is not a learned attention map and does not rank the branches.

The response fields `method` and `target` are `Grad-CAM` and `Predicted class logit`. The colors show influence on that logit. They do not mark confirmed disease locations, boundaries, or severity. The analysis page can download each overlay as a PNG. History does not keep the heatmaps.

## Project structure

```text
.
├── .github/workflows/deploy.yml
├── .gitignore
├── .oxlintrc.json
├── .python-version
├── README.md
├── app.js
├── index.html
├── package.json
├── package-lock.json
├── start.sh
├── style.css
├── vite.config.js
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── App.css
│   ├── App.jsx
│   ├── index.css
│   ├── main.jsx
│   ├── assets/
│   │   ├── hero.png
│   │   ├── react.svg
│   │   └── vite.svg
│   ├── components/
│   │   ├── Header.jsx
│   │   └── Sidebar.jsx
│   ├── config/api.js
│   ├── layouts/MainLayout.jsx
│   └── pages/
│       ├── Analysis.jsx
│       ├── Dashboard.jsx
│       ├── History.jsx
│       ├── Reports.jsx
│       └── Settings.jsx
└── backend/
    ├── evaluate_model.py
    ├── evaluation_results.json
    ├── gradcam_service.py
    ├── main.py
    ├── model_service.py
    ├── requirements.txt
    ├── test_model.py
    └── models/
        └── hybrid_model_11.keras
```

`index.html` loads the React application through `src/main.jsx`. `app.js` and `style.css` are tracked and are not the Vite entry. `node_modules/`, `backend/venv/`, and `dist/` are local and gitignored.

## Local installation

Use Node.js 22, matching GitHub Actions, and Python 3.13 (`.python-version` pins 3.13.5). Run commands from the repository root so `backend` imports.

### Clone and install the frontend

```bash
git clone https://github.com/harshaaaaaaaaaaaaa/PneumoNet.git
cd PneumoNet
npm ci
```

### Create the Python environment

Windows PowerShell:

```powershell
py -3.13 -m venv backend\venv
.\backend\venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
```

Linux and macOS:

```bash
python3.13 -m venv backend/venv
source backend/venv/bin/activate
python -m pip install -r backend/requirements.txt
```

The requirements install includes TensorFlow CPU, FastAPI, Uvicorn, and Pillow.

### Start the API and the frontend

From the repository root, on Windows PowerShell, Linux, or macOS:

```text
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --workers 1
```

`start.sh` starts the same application on `0.0.0.0`, using port 8000 unless `PORT` is set, and also sets `--workers 1`. One worker matches the in-process model and request guard.

```bash
sh start.sh
```

In a second terminal:

```bash
npm run dev
```

The development site is <http://localhost:5173/PneumoNet/>. `vite.config.js` sets `base` to `/PneumoNet/`. CORS allows `http://localhost:5173`, `http://127.0.0.1:5173`, and `http://localhost:4173`.

### Configure `VITE_API_URL`

`src/config/api.js` reads `import.meta.env.VITE_API_URL`. If it is unset, the default is `http://127.0.0.1:8000`.

Windows PowerShell:

```powershell
$env:VITE_API_URL = "http://127.0.0.1:8000"
npm run dev
```

Linux and macOS:

```bash
export VITE_API_URL=http://127.0.0.1:8000
npm run dev
```

Vite copies the variable into the bundle at build time. The Settings page can save another `http` or `https` origin in `pneumonet-settings`. A production build ignores a saved `localhost`, `127.0.0.1`, or `::1` address and uses `VITE_API_URL`. The analysis page sends images only to HTTPS, or to HTTP on `localhost` and `127.0.0.1`.

GitHub Actions supplies `VITE_API_URL` from the repository variable of the same name. See [Deployment](#deployment).

## API documentation

OpenAPI remains available at `/docs`. The handlers in `backend/main.py`, `backend/model_service.py`, and `backend/gradcam_service.py` return the fields shown here. Scores are softmax outputs scaled to 0–100 and rounded to two decimals. The predicted label is the argmax class. The numbers in `POST /predict` and `POST /gradcam` are illustrative response shapes, not measured evaluation results. Measured test-split results are only in [Model performance](#model-performance) and `GET /metrics`.

### `GET /`

```json
{
  "application": "PneumoNet",
  "version": "1.0.0",
  "status": "running",
  "research_only": true,
  "documentation": "/docs"
}
```

### `GET /health`

The lifespan hook loads the model before the process serves requests. This handler returns the payload below.

```json
{
  "status": "healthy",
  "model_loaded": true,
  "model": "MobileNetV2 + DenseNet121",
  "research_only": true
}
```

### `GET /model-info`

```json
{
  "name": "PneumoNet Hybrid CNN",
  "architecture": ["MobileNetV2", "DenseNet121"],
  "input_shape": [320, 320, 3],
  "number_of_inputs": 2,
  "output_classes": ["NORMAL", "PNEUMONIA"],
  "total_parameters": 9886082,
  "activation": "softmax",
  "preprocessing": "model_specific",
  "research_only": true
}
```

### `GET /metrics`

Returns `backend/evaluation_results.json`. If the file is missing, the status is 404 and the body is `{"detail": "Evaluation results not found."}`.

```json
{
  "model": "hybrid_model_11.keras",
  "preprocessing": "model_specific",
  "class_mapping": {
    "0": "NORMAL",
    "1": "PNEUMONIA"
  },
  "total_images": 624,
  "accuracy": 84.94,
  "precision": 80.96,
  "recall": 99.23,
  "specificity": 61.11,
  "f1_score": 89.17,
  "balanced_accuracy": 80.17,
  "confusion_matrix": {
    "TN": 143,
    "FP": 91,
    "FN": 3,
    "TP": 387
  },
  "evaluation_note": "Research evaluation on local test split. Original training data independence unverified."
}
```

### `POST /predict`

Multipart field name: `file`.

Windows PowerShell:

```powershell
curl.exe -X POST "http://127.0.0.1:8000/predict" -F "file=@chest-xray.jpg"
```

Linux and macOS:

```bash
curl -X POST "http://127.0.0.1:8000/predict" -F "file=@chest-xray.jpg"
```

The declared content type must be `image/jpeg`, `image/png`, or `image/webp`. Pillow must then report `JPEG`, `PNG`, or `WEBP`. The file must be non-empty, at most 10 MB, and at most 20,000,000 pixels. The same pixel ceiling is Pillow’s decompression-bomb limit.

Illustrative response, not a measured result:

```json
{
  "success": true,
  "prediction": "PNEUMONIA",
  "model_score": 91.25,
  "probabilities": {
    "normal": 8.75,
    "pneumonia": 91.25
  },
  "model": "MobileNetV2 + DenseNet121",
  "image_size": [320, 320],
  "research_only": true,
  "disclaimer": "AI-generated research prediction. Model scores are not calibrated clinical probabilities. Not a medical diagnosis."
}
```

`model_score` repeats the winning class after scaling. `probabilities` are the two softmax outputs on the same scale. Neither value is a calibrated clinical probability.

### `POST /gradcam`

Uses the same field name, formats, and size limits as `/predict`.

Windows PowerShell:

```powershell
curl.exe -X POST "http://127.0.0.1:8000/gradcam" -F "file=@chest-xray.jpg"
```

Linux and macOS:

```bash
curl -X POST "http://127.0.0.1:8000/gradcam" -F "file=@chest-xray.jpg"
```

Illustrative response, not a measured result. The heatmap strings stand in for PNG data URLs.

```json
{
  "success": true,
  "prediction": "PNEUMONIA",
  "method": "Grad-CAM",
  "target": "Predicted class logit",
  "mobilenet_heatmap": "data:image/png;base64,...",
  "densenet_heatmap": "data:image/png;base64,...",
  "combined_heatmap": "data:image/png;base64,...",
  "activation_available": {
    "mobilenet": true,
    "densenet": true
  },
  "research_only": true,
  "disclaimer": "Grad-CAM visualizes model influences, not confirmed disease locations. Not a medical diagnosis."
}
```

`activation_available` is false for a branch whose raw heatmap has no positive value.

### Common error responses

| Status | When it is returned |
|---|---|
| 400 | Empty upload, or an invalid or corrupted image |
| 408 | Upload exceeds the 30-second receive deadline |
| 413 | Body, file, or pixel count is over the limit |
| 415 | Content type or decoded format is not JPEG, PNG, or WEBP |
| 429 | Another inference is active, or `/predict` and `/gradcam` together exceed 12 posts in 60 seconds |
| 500 | Prediction or Grad-CAM failed internally |

Error bodies use `{"detail": "..."}`. A 429 response includes `Retry-After: 10`.

## Reproducing evaluation results

`PNEUMONET_DATASET_PATH` is the dataset root: the directory that contains `train` and `test`. Each of those splits needs `NORMAL` and `PNEUMONIA` folders of `.jpg`, `.jpeg`, or `.png` images. The Kaggle archive often nests another `chest_xray` folder inside the first. Point the variable at the directory that directly contains the splits.

If the variable is unset, both scripts use `<repository>/chest_xray`. They validate the folders and images before loading the model.

Windows PowerShell:

```powershell
$env:PNEUMONET_DATASET_PATH = "C:\path\to\chest_xray"
python backend/evaluate_model.py
python backend/test_model.py
```

Linux and macOS:

```bash
export PNEUMONET_DATASET_PATH=/path/to/chest_xray
python backend/evaluate_model.py
python backend/test_model.py
```

`python backend/evaluate_model.py` prints a preprocessing comparison for the training sample and leaves `evaluation_results.json` unchanged.

`python backend/test_model.py` evaluates the test split and regenerates `backend/evaluation_results.json`, which `GET /metrics` serves.

## Deployment

`.github/workflows/deploy.yml` builds the frontend on pushes to `main` and on manual dispatch. The job uses Node.js 22, runs `npm ci`, and runs `npm run build` with `VITE_API_URL` from the repository variable `VITE_API_URL`. GitHub Pages publishes the `dist` artifact. The Vite `base` of `/PneumoNet/` matches the project site.

The workflow does not deploy the API. FastAPI stays on the host laptop, loads `hybrid_model_11.keras`, and is exposed at <https://harsha.tailfc2867.ts.net> through Tailscale Funnel. The production frontend calls that origin.

The running system is a cloud-hosted static frontend with a publicly reachable backend that still executes on the host computer. Funnel supplies the HTTPS name. It does not move inference to a managed cloud host, and it does not authenticate users.

Set `VITE_API_URL` to the public origin, without a trailing path, before a Pages build that should call that API. A saved local address cannot redirect the production bundle.

## Security and limitations

Callers are unauthenticated. Anyone who can reach the Funnel URL can call the routes CORS allows. Public access is not authentication.

Implemented controls:

- CORS allows `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:4173`, and `https://harshaaaaaaaaaaaaa.github.io`. Credentials are off. Methods are `GET` and `POST`.
- One `/predict` or `/gradcam` request can run at a time. A 13th of those posts inside 60 seconds is rejected. The counters belong to the process and do not use client IP headers.
- Those two routes accept at most 10 MB plus 64 KB of multipart overhead, and they stop a request that is still uploading after 30 seconds.
- Content type and decoded format must be JPEG, PNG, or WEBP. Files over 10 MB or 20,000,000 pixels are rejected, including decompression bombs.
- Responses set `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`, and `Referrer-Policy: no-referrer`.
- Browser history omits the radiograph, filename, and heatmaps.
- The analysis page rejects non-local HTTP endpoints.

Limitations:

- Research-only application. Scores and heatmaps are not for clinical use.
- No clinical validation on hospital data, devices, or patient populations.
- Model scores are not calibrated clinical probabilities.
- Original training-data independence is unverified.
- Do not upload confidential or identifiable patient images.
- The API depends on the host computer, the FastAPI process, and Tailscale Funnel.
- On the reported test split, specificity is 61.11%, with 91 false positives among 234 normal images.

## Future enhancements

- Independent external validation on data known to be disjoint from training
- Higher specificity and a direct review of the false-positive rate
- Authenticated API access
- Probability calibration, separate from the current softmax scores
- Model compression for the hybrid checkpoint
- Cloud hosting that does not depend on the host laptop and Funnel session
