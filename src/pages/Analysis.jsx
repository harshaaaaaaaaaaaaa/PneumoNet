import { useState, useRef, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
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
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const inputRef = useRef(null);
  const timerRef = useRef(null);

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
    return () => clearInterval(timerRef.current);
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
    setFile(selectedFile);
    setResult(null);
    setProgress(0);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }

  function resetAnalysis() {
    clearInterval(timerRef.current);
    setFile(null);
    setPreview(null);
    setResult(null);
    setProgress(0);
    setAnalyzing(false);
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function runAnalysis() {
    if (!file || analyzing) return;

    setAnalyzing(true);
    setResult(null);
    setProgress(0);

    let currentProgress = 0;

    timerRef.current = setInterval(() => {
      currentProgress += 5;
      setProgress(currentProgress);

      if (currentProgress >= 100) {
        clearInterval(timerRef.current);

        // Fixed demonstration result.
        // No actual image inference is performed.
        setResult({
          prediction: "Pneumonia",
          confidence: 94.6,
          normal: 5.4,
          pneumonia: 94.6,
          model: "MobileNetV2 + DenseNet121",
          mode: "SIMULATION",
          date: new Date().toLocaleString(),
        });

        setAnalyzing(false);
      }
    }, 120);
  }

  function downloadReport() {
    if (!result) return;

    const report = `
PNEUMONET - DEMONSTRATION REPORT
================================

Mode: SIMULATION ONLY
Date: ${result.date}
Model: ${result.model}

Example Prediction: ${result.prediction}
Example Confidence: ${result.confidence}%

Normal: ${result.normal}%
Pneumonia: ${result.pneumonia}%

No actual model inference was performed.
This report is not a medical diagnosis.
For research and educational use only.
`;

    const blob = new Blob([report], {
      type: "text/plain",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "PneumoNet_Demo_Report.txt";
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
            Demonstration Mode
          </h3>

          <p className={`text-sm mt-1 ${muted}`}>
            The trained model is not connected yet.
            Results are simulated and do not depend on
            the uploaded image. Use public sample images
            without patient-identifying information.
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
              ? "Running Simulation..."
              : "Run Demo Analysis"}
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
                the demonstration to explore the
                prediction interface.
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
                Simulating Analysis
              </h3>

              <p className={`text-sm mt-3 ${muted}`}>
                {progress < 25
                  ? "Simulating image preprocessing..."
                  : progress < 50
                  ? "Simulating MobileNetV2..."
                  : progress < 75
                  ? "Simulating DenseNet121..."
                  : "Simulating hybrid classification..."}
              </p>

              <div className="w-full mt-7 h-3
              rounded-full bg-slate-500/20 overflow-hidden">

                <motion.div
                  animate={{ width: `${progress}%` }}
                  className="h-full bg-teal-500 rounded-full"
                />
              </div>

              <p className="mt-3 text-teal-500 font-bold">
                {progress}%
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
                  SIMULATED PREDICTION
                </p>

                <h2 className="text-3xl font-bold
                text-orange-500 mt-3">
                  {result.prediction}
                </h2>

                <p className={`text-sm mt-2 ${muted}`}>
                  Example output, not a medical finding.
                </p>
              </div>

              {/* Confidence Circle */}
              <div className="flex flex-col items-center">

                <div
                  className="w-44 h-44 rounded-full
                  flex items-center justify-center"
                  style={{
                    background: `conic-gradient(
                      #14b8a6 ${result.confidence}%,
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
                      {result.confidence}%
                    </h2>

                    <p className={`text-xs mt-1 ${muted}`}>
                      Demo Confidence
                    </p>
                  </div>
                </div>
              </div>

              {/* Probability Bars */}
              <div className="space-y-5">

                {[
                  {
                    label: "Normal",
                    value: result.normal,
                    color: "bg-teal-500",
                  },
                  {
                    label: "Pneumonia",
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
                  Demo Report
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

        <div className="flex items-center gap-3">
          <ScanLine className="text-teal-500" />

          <h2 className="text-xl font-bold">
            Explainable AI — Grad-CAM
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2
        gap-5 mt-6">

          <div className="rounded-xl bg-black
          min-h-64 flex items-center justify-center
          overflow-hidden">

            {preview ? (
              <img
                src={preview}
                alt="Original uploaded image"
                className="w-full h-64 object-contain"
              />
            ) : (
              <div className="text-center text-slate-400">
                <Image size={40} className="mx-auto mb-3" />
                Original X-ray
              </div>
            )}
          </div>

          <div className="rounded-xl border
          border-dashed border-slate-500/40
          min-h-64 flex flex-col items-center
          justify-center text-center p-6">

            <BrainCircuit
              size={45}
              className="text-teal-500"
            />

            <h3 className="font-semibold mt-4">
              Grad-CAM Heatmap
            </h3>

            <p className={`text-sm mt-3 ${muted}`}>
              Available after connecting the trained
              hybrid CNN model to the backend.
            </p>
          </div>
        </div>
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