import { useState, useRef, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import axios from "axios";
import { motion } from "framer-motion";
import {
  UploadCloud,
  ScanLine,
  Image,
  X,
  BrainCircuit,
  Activity,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  Download,
  CheckCircle2,
  Loader2,
} from "lucide-react";

export default function Analysis() {
  const { darkMode } = useOutletContext();

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [historyWarning, setHistoryWarning] = useState("");

  const [cam, setCam] = useState(null);
  const [camLoading, setCamLoading] = useState(false);
  const [camError, setCamError] = useState("");
  const camRef = useRef(null);
  const predictionBase = useRef(null);
  const inputRef = useRef(null);
  const requestRef = useRef(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    return () => { requestRef.current?.abort(); requestRef.current = null; camRef.current?.abort(); camRef.current = null; };
  }, []);

  const cardStyle = `rounded-2xl border p-6 shadow-sm ${
    darkMode
      ? "bg-slate-900 border-slate-800"
      : "bg-white border-slate-200"
  }`;

  const muted = darkMode
    ? "text-slate-400"
    : "text-slate-500";

  function handleFile(selectedFile) {
    if (!selectedFile || analyzing) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      setError("Please upload a JPG, PNG or WEBP image.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10 MB.");
      return;
    }

    setError("");
    setHistoryWarning("");
    clearCam();
    setFile(selectedFile);
    setResult(null);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }

  function clearCam() {
    camRef.current?.abort();
    camRef.current = null;
    predictionBase.current = null;
    setCam(null);
    setCamLoading(false);
    setCamError("");
  }

  async function runGradcam(imageFile, prediction, base) {
    if (!imageFile || !base || camRef.current) return;
    const controller = new AbortController();
    camRef.current = controller;
    setCamLoading(true);
    setCamError("");
    setCam(null);
    try {
      const form = new FormData();
      form.append("file", imageFile);
      const { data } = await axios.post(`${base}/gradcam`, form, {
        signal: controller.signal, timeout: 120000,
      });
      if (camRef.current !== controller) return;
      const keys = ["mobilenet_heatmap", "densenet_heatmap", "combined_heatmap"];
      if (!data.success || data.prediction !== prediction ||
          !keys.every(k => typeof data[k] === "string" && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(data[k])) ||
          !["mobilenet", "densenet"].every(k => typeof data.activation_available?.[k] === "boolean")) {
        throw new Error("Unexpected or mismatched Grad-CAM response.");
      }
      setCam(data);
    } catch (err) {
      if (camRef.current !== controller || axios.isCancel(err)) return;
      const detail = err.response?.data?.detail;
      setCamError(typeof detail === "string" ? detail : err.code === "ECONNABORTED"
        ? "Grad-CAM timed out. Retry when the backend is ready."
        : axios.isAxiosError(err) ? "Grad-CAM unavailable. Check the backend and retry."
        : err.message || "Grad-CAM failed.");
    } finally {
      if (camRef.current === controller) {
        camRef.current = null;
        setCamLoading(false);
      }
    }
  }

  function resetAnalysis() {
    clearCam();
    requestRef.current?.abort();
    requestRef.current = null;
    setFile(null);
    setPreview(null);
    setResult(null);
    setAnalyzing(false);
    setError("");
    setHistoryWarning("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function runAnalysis() {
    if (!file || requestRef.current) return;
    clearCam();
    const controller = new AbortController();
    requestRef.current = controller;
    setAnalyzing(true);
    setResult(null);
    setError("");
    setHistoryWarning("");

    try {
      let settings = {};
      try {
        settings = JSON.parse(localStorage.getItem("pneumonet-settings") || "{}") || {};
      } catch { /* Use default configuration. */ }
      const base = new URL(settings.apiUrl || import.meta.env.VITE_API_URL || "http://127.0.0.1:8000");
      if (base.protocol !== "https:" && !(base.protocol === "http:" && ["localhost", "127.0.0.1"].includes(base.hostname))) {
        throw new Error("Use an HTTPS backend or a local development server.");
      }
      const form = new FormData();
      form.append("file", file);
      const { data } = await axios.post(`${base.href.replace(/\/+$/, "")}/predict`, form, {
        signal: controller.signal,
        timeout: 120000,
      });
      if (requestRef.current !== controller) return;
      const scores = [data.model_score, data.probabilities?.normal, data.probabilities?.pneumonia];
      if (!data.success || !["NORMAL", "PNEUMONIA"].includes(data.prediction) ||
          !scores.every(v => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100)) {
        throw new Error("Unexpected prediction response from backend.");
      }
      const now = new Date();
      setResult({
        prediction: data.prediction,
        score: scores[0],
        normal: scores[1],
        pneumonia: scores[2],
        model: data.model,
        date: now.toLocaleString(),
      });

      // Store only research prediction metadata, never images or filenames.
      try {
        const key = "pneumonet-history-v1";
        const records = JSON.parse(localStorage.getItem(key) || "[]");
        if (!Array.isArray(records)) throw new Error("Invalid history format");
        const id = `PN-${crypto.randomUUID()}`;
        const record = {
          id,
          prediction: data.prediction === "NORMAL" ? "Normal" : "Pneumonia",
          confidence: scores[0],
          normal: scores[1],
          pneumonia: scores[2],
          model: "MobileNetV2 + DenseNet121",
          date: now.toISOString(),
        };
        localStorage.setItem(key, JSON.stringify([record, ...records]));
      } catch {
        setHistoryWarning("Prediction succeeded, but browser history could not be saved.");
      }
      predictionBase.current = base.href.replace(/\/+$/, "");
      void runGradcam(file, data.prediction, predictionBase.current);
    } catch (err) {
      if (requestRef.current !== controller || axios.isCancel(err)) return;
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : err.code === "ECONNABORTED"
        ? "Request timed out. Please try again."
        : axios.isAxiosError(err) ? "Cannot complete prediction. Check that the backend is running and reachable."
        : err.message || "Prediction failed.");
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setAnalyzing(false);
      }
    }
  }

  function downloadReport() {
    if (!result) return;

    const report = `
PNEUMONET - RESEARCH PREDICTION REPORT
================================

Mode: MODEL INFERENCE — RESEARCH ONLY
Date: ${result.date}
Model: ${result.model}

Model prediction: ${result.prediction}
Model output score: ${result.score}%

Normal score: ${result.normal}%
Pneumonia score: ${result.pneumonia}%

Scores are not calibrated clinical probabilities.
This report is not a medical diagnosis.
For research and educational use only.
`;

    const blob = new Blob([report], {
      type: "text/plain",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "PneumoNet_Research_Report.txt";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-7">

      {/* Page Heading */}
      <motion.div
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold">
          Chest X-ray Analysis
        </h1>

        <p className={`mt-2 ${muted}`}>
          Explore AI-powered pneumonia classification
          using our hybrid deep learning architecture.
        </p>
      </motion.div>

      {/* Demonstration Warning */}
      <div className="flex items-start gap-3 rounded-xl
      border border-amber-500/30 bg-amber-500/10 p-4">

        <AlertCircle
          size={23}
          className="text-amber-500 shrink-0"
        />

        <div>
          <h3 className="font-semibold text-amber-500">
            Research Mode
          </h3>

          <p className={`text-sm mt-1 ${muted}`}>
            Predictions use the trained hybrid CNN via the backend.
            Use public sample images without patient-identifying information.
            Model scores are not calibrated clinical probabilities.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* Upload Section */}
        <div className={cardStyle}>

          <div className="flex items-center gap-3 mb-6">
            <UploadCloud className="text-teal-500" />

            <h2 className="text-xl font-bold">
              Upload Chest X-ray
            </h2>
          </div>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            ref={inputRef}
            className="hidden"
            disabled={analyzing}
            onChange={(e) => handleFile(e.target.files[0])}
          />

          {!preview ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`border-2 border-dashed
              rounded-2xl min-h-80 flex flex-col
              items-center justify-center text-center
              p-6 cursor-pointer transition ${
                dragging
                  ? "border-teal-500 bg-teal-500/10"
                  : "border-slate-400/40 hover:border-teal-500"
              }`}
            >
              <div className="bg-teal-500/10 p-5
              rounded-full mb-5">

                <UploadCloud
                  size={42}
                  className="text-teal-500"
                />
              </div>

              <h3 className="text-lg font-semibold">
                Drag and drop your X-ray
              </h3>

              <p className={`text-sm mt-2 ${muted}`}>
                or click to browse files
              </p>

              <span className="mt-5 px-5 py-3 rounded-xl
              bg-teal-600 text-white font-medium">
                Browse Files
              </span>

              <p className={`text-xs mt-5 ${muted}`}>
                JPG, PNG, WEBP · Maximum 10 MB
              </p>
            </div>
          ) : (
            <div className="space-y-4">

              <div className="relative bg-black
              rounded-2xl overflow-hidden">

                <img
                  src={preview}
                  alt="Uploaded X-ray preview"
                  className="w-full h-80 object-contain"
                />

                <button
                  onClick={resetAnalysis}
                  aria-label="Remove image"
                  className="absolute top-3 right-3
                  bg-black/70 text-white p-2
                  rounded-full cursor-pointer"
                >
                  <X size={20} />
                </button>

                <div className="absolute bottom-3 left-3
                bg-black/70 text-white px-3 py-2
                rounded-lg text-xs flex items-center gap-2">

                  <ScanLine size={16} />
                  X-ray Preview
                </div>
              </div>

              <div className="flex items-center gap-3
              p-4 rounded-xl bg-teal-500/10">

                <Image
                  size={25}
                  className="text-teal-500 shrink-0"
                />

                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">
                    {file?.name}
                  </p>

                  <p className={`text-xs mt-1 ${muted}`}>
                    {(file?.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>

                <CheckCircle2
                  className="text-teal-500"
                  size={22}
                />
              </div>
            </div>
          )}

          {historyWarning && (
            <p role="status" className="text-amber-500 text-sm mt-4">
              {historyWarning}
            </p>
          )}

          {error && (
            <p className="text-red-500 text-sm mt-4">
              {error}
            </p>
          )}

          <button
            onClick={runAnalysis}
            disabled={!file || analyzing}
            className="w-full mt-6 bg-teal-600
            hover:bg-teal-700 text-white rounded-xl
            py-4 font-semibold flex items-center
            justify-center gap-3 cursor-pointer
            disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {analyzing ? (
              <Loader2
                size={22}
                className="animate-spin"
              />
            ) : (
              <BrainCircuit size={22} />
            )}

            {analyzing
              ? "Running Analysis..."
              : "Run AI Analysis"}
          </button>
        </div>

        {/* Results Section */}
        <div className={cardStyle}>

          <div className="flex items-center gap-3 mb-6">
            <Activity className="text-teal-500" />

            <h2 className="text-xl font-bold">
              Analysis Results
            </h2>
          </div>

          {!analyzing && !result && (
            <div className="min-h-96 flex flex-col
            items-center justify-center text-center">

              <div className="p-6 rounded-full
              bg-teal-500/10 mb-5">

                <BrainCircuit
                  size={55}
                  className="text-teal-500"
                />
              </div>

              <h3 className="text-lg font-semibold">
                Ready for Analysis
              </h3>

              <p className={`text-sm mt-3 max-w-xs ${muted}`}>
                Upload a sample chest X-ray and run
                analysis to obtain a research prediction.
              </p>
            </div>
          )}

          {/* Analysis Progress */}
          {analyzing && (
            <div className="min-h-96 flex flex-col
            justify-center items-center">

              <Loader2
                size={65}
                className="text-teal-500 animate-spin"
              />

              <h3 className="text-xl font-bold mt-6">
                Analyzing Image
              </h3>

              <p className={`text-sm mt-3 ${muted}`}>
                Waiting for the backend to return a prediction...
              </p>
            </div>
          )}

          {/* Prediction Result */}
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >

              <div className="rounded-2xl p-5
              border border-amber-500/30 bg-amber-500/10">

                <p className="text-xs font-bold
                tracking-widest text-amber-500">
                  MODEL PREDICTION
                </p>

                <h2 className={`text-3xl font-bold mt-3 ${result.prediction === "NORMAL" ? "text-teal-500" : "text-orange-500"}`}>
                  {result.prediction}
                </h2>

                <p className={`text-sm mt-2 ${muted}`}>
                  Research output, not a medical finding.
                </p>
              </div>

              {/* Model Score Circle */}
              <div className="flex flex-col items-center">

                <div
                  className="w-44 h-44 rounded-full
                  flex items-center justify-center"
                  style={{
                    background: `conic-gradient(
                      #14b8a6 ${result.score}%,
                      #64748b30 0
                    )`,
                  }}
                >
                  <div className={`w-36 h-36 rounded-full
                  flex flex-col items-center justify-center ${
                    darkMode ? "bg-slate-900" : "bg-white"
                  }`}>

                    <h2 className="text-3xl font-bold
                    text-teal-500">
                      {result.score}%
                    </h2>

                    <p className={`text-xs mt-1 ${muted}`}>
                      Model score
                    </p>
                  </div>
                </div>
              </div>

              {/* Model Score Bars */}
              <div className="space-y-5">

                {[
                  {
                    label: "Normal score",
                    value: result.normal,
                    color: "bg-teal-500",
                  },
                  {
                    label: "Pneumonia score",
                    value: result.pneumonia,
                    color: "bg-orange-500",
                  },
                ].map((item) => (
                  <div key={item.label}>

                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium">
                        {item.label}
                      </span>

                      <span className="font-bold">
                        {item.value}%
                      </span>
                    </div>

                    <div className="h-3 rounded-full
                    bg-slate-500/20 overflow-hidden">

                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${item.value}%` }}
                        transition={{ duration: 0.8 }}
                        className={`h-full rounded-full ${item.color}`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">

                <button
                  onClick={downloadReport}
                  className="bg-teal-600 hover:bg-teal-700
                  text-white rounded-xl p-3 text-sm
                  flex items-center justify-center
                  gap-2 cursor-pointer"
                >
                  <Download size={18} />
                  Download Report
                </button>

                <button
                  onClick={resetAnalysis}
                  className="border border-slate-500/30
                  rounded-xl p-3 text-sm flex items-center
                  justify-center gap-2 cursor-pointer
                  hover:bg-teal-500/10"
                >
                  <RefreshCw size={18} />
                  New Scan
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Grad-CAM Section */}
      <div className={cardStyle}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ScanLine className="text-teal-500" />
            <h2 className="text-xl font-bold">Explainable AI — Grad-CAM</h2>
          </div>
          {result && !camLoading && !cam && (
            <button onClick={() => runGradcam(file, result.prediction, predictionBase.current)}
              className="flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-white">
              <RefreshCw size={16} /> {camError ? "Retry Grad-CAM" : "Generate heatmaps"}
            </button>
          )}
        </div>
        <p className={`mt-2 text-sm ${muted}`}>
          Predicted-class logit attribution. Overlays use 320 × 320 resized inputs and 10 × 10 native feature maps.
        </p>
        {camLoading && <div role="status" className="mt-4 flex items-center gap-3 text-teal-500">
          <Loader2 className="animate-spin" size={22} /> Generating model heatmaps…
        </div>}
        {camError && <p role="alert" className="mt-4 text-sm text-red-500">{camError} Your prediction is still available.</p>}
        {cam && <p className="mt-4 text-sm text-teal-500">Attribution target: {cam.prediction}</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
          <div>
            <h3 className="font-semibold mb-2">Original X-ray</h3>
            <div className="rounded-xl bg-black min-h-64 flex items-center justify-center overflow-hidden">
              {preview ? <img src={preview} alt="Original uploaded image" className="w-full h-64 object-contain" /> :
                <div className="text-slate-400 text-center"><Image size={40} className="mx-auto mb-3" />Upload a sample image</div>}
            </div>
          </div>
          {[
            {key:"mobilenet_heatmap", label:"MobileNetV2", active:cam?.activation_available?.mobilenet},
            {key:"densenet_heatmap", label:"DenseNet121", active:cam?.activation_available?.densenet},
            {key:"combined_heatmap", label:"Combined heatmap", active:cam ? cam.activation_available.mobilenet || cam.activation_available.densenet : undefined},
          ].map(item => (
            <div key={item.key}>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="font-semibold">{item.label}</h3>
                {cam && item.active && <a href={cam[item.key]} download={`PneumoNet_${item.key}.png`} className="flex items-center gap-1 text-sm text-teal-500"><Download size={16}/> Download</a>}
              </div>
              <div className="rounded-xl border border-slate-500/30 min-h-64 flex items-center justify-center overflow-hidden">
                {cam && item.active ? <img src={cam[item.key]} alt={`${item.label} model attribution overlay`} className="w-full h-64 object-contain bg-black" /> :
                  <div className={`p-5 text-center text-sm ${muted}`}>
                    {camLoading ? <Loader2 className="mx-auto mb-3 animate-spin text-teal-500" size={32}/> : <BrainCircuit className="mx-auto mb-3 text-teal-500" size={32}/>}
                    {cam && !item.active ? "No positive activation available for this map." : camLoading ? "Generating heatmap…" : "Run analysis to generate heatmap."}
                  </div>}
              </div>
            </div>
          ))}
        </div>
        <p className={`mt-4 text-sm ${muted}`}>
          The combined map is an equal-weight average of independently normalized branch maps, not a measure of relative branch importance. Colors indicate model attribution, not confirmed disease locations or severity. Heatmaps are not saved in browser history.
        </p>
      </div>

      {/* Medical Disclaimer */}
      <div className="flex items-start gap-3
      bg-teal-500/5 border border-teal-500/20
      rounded-xl p-4">

        <ShieldCheck
          size={25}
          className="text-teal-500 shrink-0"
        />

        <div>
          <h3 className="font-semibold text-teal-500">
            Research and Educational Use Only
          </h3>

          <p className={`text-sm mt-2 ${muted}`}>
            PneumoNet is an academic research project.
            This application is not a clinically validated
            diagnostic tool and must not replace
            professional medical assessment.
          </p>
        </div>
      </div>
    </div>
  );
}
