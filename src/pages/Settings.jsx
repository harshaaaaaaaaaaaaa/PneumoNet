import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "axios";
import { DEFAULT_API_URL, SETTINGS_KEY, getApiUrl } from "../config/api";

import {
  Settings as SettingsIcon,
  BrainCircuit,
  Server,
  Database,
  ShieldCheck,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Globe,
  Info,
  Loader2,
  SlidersHorizontal,
  Bell,
  Monitor,
} from "lucide-react";

const defaultSettings = {
  apiUrl: DEFAULT_API_URL,
  threshold: 0.5,
  notifications: true,
  animations: true,
};

function loadSettings() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(SETTINGS_KEY)
    );

    return { ...defaultSettings, ...saved, apiUrl: getApiUrl() };
  } catch {
    return defaultSettings;
  }
}

export default function Settings() {
  const { darkMode } = useOutletContext();

  const [settings, setSettings] = useState(loadSettings);
  const [message, setMessage] = useState("");
  const [connection, setConnection] = useState("idle");
  const [testing, setTesting] = useState(false);

  const cardStyle = `rounded-2xl border p-6 shadow-sm ${
    darkMode
      ? "bg-slate-900 border-slate-800"
      : "bg-white border-slate-200"
  }`;

  const muted = darkMode
    ? "text-slate-400"
    : "text-slate-500";

  const inputStyle = `w-full px-4 py-3 rounded-xl
  border border-slate-500/20 outline-none
  focus:border-teal-500 transition ${
    darkMode ? "bg-slate-800" : "bg-slate-50"
  }`;

  function updateSetting(key, value) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setMessage("");

    if (key === "apiUrl") {
      setConnection("idle");
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify(settings)
      );

      setMessage("Settings saved successfully.");
    } catch {
      setMessage("Unable to save settings in this browser.");
    }
  }

  function resetSettings() {
    setSettings({ ...defaultSettings });
    setConnection("idle");
    setMessage("Defaults restored. Click Save Settings.");
  }

  async function testConnection() {
    setTesting(true);
    setConnection("idle");

    try {
      const baseUrl = new URL(settings.apiUrl);

      if (!["http:", "https:"].includes(baseUrl.protocol)) {
        throw new Error("Invalid API URL");
      }

      const response = await axios.get(
        `${settings.apiUrl.replace(/\/+$/, "")}/health`,
        { timeout: 5000 }
      );

      setConnection(
        response.status === 200 ? "connected" : "failed"
      );
    } catch {
      setConnection("failed");
    } finally {
      setTesting(false);
    }
  }

  function Toggle({ enabled, onChange, label }) {
    return (
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={enabled}
        onClick={() => onChange(!enabled)}
        className={`relative w-12 h-7 rounded-full
        transition-colors cursor-pointer ${
          enabled ? "bg-teal-600" : "bg-slate-400"
        }`}
      >
        <span
          className={`absolute top-1 left-1 w-5 h-5
          rounded-full bg-white shadow transition-transform ${
            enabled ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    );
  }

  return (
    <div className="space-y-7">

      {/* Page Heading */}
      <motion.div
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center
        justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold">
            Settings
          </h1>

          <p className={`mt-2 ${muted}`}>
            Manage your PneumoNet research workspace.
          </p>
        </div>

        <button
          onClick={saveSettings}
          className="flex items-center gap-2
          bg-teal-600 hover:bg-teal-700 text-white
          px-5 py-3 rounded-xl cursor-pointer"
        >
          <Save size={20} />
          Save Settings
        </button>
      </motion.div>

      {/* Status Message */}
      {message && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          role="status"
          className="flex items-center gap-3
          rounded-xl p-4 bg-teal-500/10
          border border-teal-500/20"
        >
          <Info size={22} className="text-teal-500" />

          <p className="text-sm">
            {message}
          </p>
        </motion.div>
      )}

      {/* Application Preferences */}
      <div className={cardStyle}>

        <div className="flex items-center gap-3 mb-6">
          <SettingsIcon className="text-teal-500" />

          <h2 className="text-xl font-bold">
            Application Preferences
          </h2>
        </div>

        <div className="space-y-6">

          {/* Theme */}
          <div className="flex items-center
          justify-between gap-4">

            <div className="flex items-center gap-4">

              <Monitor className="text-teal-500 shrink-0" />

              <div>
                <h3 className="font-semibold">
                  Appearance
                </h3>

                <p className={`text-sm mt-1 ${muted}`}>
                  Change the theme using the header button.
                </p>
              </div>
            </div>

            <span className="px-3 py-2 rounded-lg
            bg-teal-500/10 text-teal-500 text-sm">
              {darkMode ? "Dark Mode" : "Light Mode"}
            </span>
          </div>

          <hr className="border-slate-500/15" />

          {/* Notifications */}
          <div className="flex items-center
          justify-between gap-4">

            <div className="flex items-center gap-4">

              <Bell className="text-teal-500 shrink-0" />

              <div>
                <h3 className="font-semibold">
                  Notifications
                </h3>

                <p className={`text-sm mt-1 ${muted}`}>
                  Save your future notification preference.
                </p>
              </div>
            </div>

            <Toggle
              label="Notifications"
              enabled={settings.notifications}
              onChange={(value) =>
                updateSetting("notifications", value)
              }
            />
          </div>

          <hr className="border-slate-500/15" />

          {/* Animations */}
          <div className="flex items-center
          justify-between gap-4">

            <div className="flex items-center gap-4">

              <SlidersHorizontal
                className="text-teal-500 shrink-0"
              />

              <div>
                <h3 className="font-semibold">
                  Interface Animations
                </h3>

                <p className={`text-sm mt-1 ${muted}`}>
                  Save your future animation preference.
                </p>
              </div>
            </div>

            <Toggle
              label="Interface animations"
              enabled={settings.animations}
              onChange={(value) =>
                updateSetting("animations", value)
              }
            />
          </div>
        </div>
      </div>

      {/* Model Configuration */}
      <div className={cardStyle}>

        <div className="flex items-center gap-3 mb-6">

          <BrainCircuit className="text-teal-500" />

          <h2 className="text-xl font-bold">
            Model Configuration
          </h2>
        </div>

        <div className="grid grid-cols-1
        md:grid-cols-2 gap-5">

          {[
            ["Model Architecture", "Hybrid CNN"],
            ["Feature Extractor 1", "MobileNetV2"],
            ["Feature Extractor 2", "DenseNet121"],
            ["Input Resolution", "320 × 320 × 3"],
            ["Output Activation", "Softmax"],
            ["Framework", "TensorFlow / Keras"],
          ].map(([label, value]) => (
            <div key={label}>

              <label className={`block text-sm mb-2 ${muted}`}>
                {label}
              </label>

              <div className={inputStyle}>
                {value}
              </div>
            </div>
          ))}
        </div>

        {/* Threshold Slider */}
        <div className="mt-7">

          <div className="flex justify-between
          items-center mb-3">

            <label
              htmlFor="threshold"
              className="font-semibold"
            >
              Experimental Classification Threshold
            </label>

            <span className="text-teal-500 font-bold">
              {settings.threshold.toFixed(2)}
            </span>
          </div>

          <input
            id="threshold"
            type="range"
            min="0.1"
            max="0.9"
            step="0.05"
            value={settings.threshold}
            onChange={(e) =>
              updateSetting(
                "threshold",
                Number(e.target.value)
              )
            }
            className="w-full accent-teal-600
            cursor-pointer"
          />

          <div className={`flex justify-between
          text-xs mt-2 ${muted}`}>

            <span>0.10</span>
            <span>0.50</span>
            <span>0.90</span>
          </div>

          <p className={`text-sm mt-4 ${muted}`}>
            This preference is stored locally for future
            research experiments. It does not currently
            affect predictions and is not a clinically
            validated threshold.
          </p>
        </div>
      </div>

      {/* Backend Configuration */}
      <div className={cardStyle}>

        <div className="flex items-center gap-3 mb-6">

          <Server className="text-teal-500" />

          <h2 className="text-xl font-bold">
            Backend Configuration
          </h2>
        </div>

        <label
          htmlFor="apiUrl"
          className={`block text-sm mb-2 ${muted}`}
        >
          FastAPI Backend URL
        </label>

        <div className="flex flex-wrap gap-3">

          <input
            id="apiUrl"
            type="url"
            value={settings.apiUrl}
            disabled={testing}
            onChange={(e) =>
              updateSetting("apiUrl", e.target.value)
            }
            placeholder={DEFAULT_API_URL}
            className={`${inputStyle} flex-1 min-w-48`}
          />

          <button
            onClick={testConnection}
            disabled={testing}
            className="flex items-center gap-2
            bg-teal-600 hover:bg-teal-700
            text-white px-5 py-3 rounded-xl
            cursor-pointer disabled:opacity-50"
          >
            {testing ? (
              <Loader2
                size={20}
                className="animate-spin"
              />
            ) : (
              <Globe size={20} />
            )}

            {testing ? "Connecting..." : "Test Connection"}
          </button>
        </div>

        {/* Connection Status */}
        <div className="mt-5">

          {connection === "idle" && (
            <div className="flex items-center gap-3
            p-4 rounded-xl bg-slate-500/10">

              <Info size={22} className="text-slate-400" />

              <p className={`text-sm ${muted}`}>
                Backend connection has not been tested.
              </p>
            </div>
          )}

          {connection === "connected" && (
            <div className="flex items-center gap-3
            p-4 rounded-xl bg-teal-500/10 text-teal-500">

              <CheckCircle2 size={22} />

              <p className="text-sm">
                Backend health endpoint responded successfully.
              </p>
            </div>
          )}

          {connection === "failed" && (
            <div className="flex items-center gap-3
            p-4 rounded-xl bg-red-500/10 text-red-500">

              <AlertCircle size={22} className="shrink-0" />

              <p className="text-sm">
                Unable to reach the backend health endpoint.
                Check the URL, server status and CORS settings.
              </p>
            </div>
          )}
        </div>

        <p className={`text-sm mt-4 ${muted}`}>
          The backend will provide model inference,
          image preprocessing and Grad-CAM visualization.
          A successful connection test does not verify
          that the prediction model is loaded.
        </p>
      </div>

      {/* System Information */}
      <div className={cardStyle}>

        <div className="flex items-center gap-3 mb-6">

          <Database className="text-teal-500" />

          <h2 className="text-xl font-bold">
            System Information
          </h2>
        </div>

        <div className="space-y-4">

          {[
            ["Application", "PneumoNet"],
            ["Version", "1.0.0"],
            ["Frontend", "React + Vite"],
            ["Styling", "Tailwind CSS"],
            ["Visualization", "Recharts"],
            ["Animations", "Framer Motion"],
            ["Backend", "FastAPI — Operational"],
            ["Deep Learning", "TensorFlow / Keras"],
            ["Deployment", "GitHub Pages — Deployed"],
            ["Current Mode", "Research Model Inference"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex justify-between gap-4
              border-b border-slate-500/10 pb-3"
            >
              <span className={`text-sm ${muted}`}>
                {label}
              </span>

              <span className="text-sm font-semibold
              text-right">
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Research Guidelines */}
      <div className={cardStyle}>

        <div className="flex items-center gap-3 mb-5">

          <ShieldCheck className="text-teal-500" />

          <h2 className="text-xl font-bold">
            Research and Privacy Guidelines
          </h2>
        </div>

        <div className={`space-y-3 text-sm ${muted}`}>

          <p>
            • PneumoNet is intended for academic research
            and educational purposes only.
          </p>

          <p>
            • Use public, de-identified sample X-ray images.
          </p>

          <p>
            • Do not upload confidential patient information.
          </p>

          <p>
            • Predictions are generated by the trained hybrid CNN model.
          </p>

          <p>
            • Model predictions must not replace
            professional medical diagnosis.
          </p>
        </div>
      </div>

      {/* Save and Reset */}
      <div className="flex flex-wrap justify-end gap-3">

        <button
          onClick={resetSettings}
          className="flex items-center gap-2
          border border-slate-500/30
          hover:bg-slate-500/10 px-5 py-3
          rounded-xl cursor-pointer"
        >
          <RefreshCw size={19} />
          Restore Defaults
        </button>

        <button
          onClick={saveSettings}
          className="flex items-center gap-2
          bg-teal-600 hover:bg-teal-700
          text-white px-5 py-3 rounded-xl
          cursor-pointer"
        >
          <Save size={19} />
          Save Settings
        </button>
      </div>
    </div>
  );
}
