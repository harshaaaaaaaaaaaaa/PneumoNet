import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FileText,
  Download,
  Target,
  BrainCircuit,
  Activity,
  Database,
  Layers,
  ShieldCheck,
  Printer,
  Info,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";


const metrics = [
  {
    name: "Accuracy",
    value: 84.94,
    color: "#14b8a6",
    description: "Percentage of correctly classified images.",
  },
  {
    name: "Precision",
    value: 80.96,
    color: "#3b82f6",
    description: "Proportion of positive predictions that are correct.",
  },
  {
    name: "Recall",
    value: 99.23,
    color: "#a855f7",
    description: "Proportion of actual positive cases identified.",
  },
  {
    name: "F1-Score",
    value: 89.17,
    color: "#f97316",
    description: "Harmonic mean of precision and recall.",
  },
  { name: "Specificity", value: 61.11, color: "#0891b2", description: "Proportion of actual Normal images correctly classified." },
  { name: "Balanced accuracy", value: 80.17, color: "#6366f1", description: "Mean of recall and specificity." },
];

const dataset = [
  { name: "Training", value: 5216, color: "#14b8a6" },
  { name: "Validation", value: 16, color: "#a855f7" },
  { name: "Testing", value: 624, color: "#3b82f6" },
];

const architecture = [
  ["Model", "Hybrid CNN"],
  ["First Backbone", "MobileNetV2"],
  ["Second Backbone", "DenseNet121"],
  ["Input Image Size", "320 × 320 × 3"],
  ["Input Branches", "2"],
  ["Preprocessing", "Separate backbone-specific preprocessing"],
  ["Dense Layer", "256 Neurons"],
  ["Activation Function", "ReLU"],
  ["Dropout", "0.5"],
  ["Output Activation", "Softmax (2 outputs)"],
  ["Classification", "Normal / Pneumonia"],
  ["Total Parameters", "9,886,082"],
  ["Framework", "TensorFlow / Keras"],
];

export default function Reports() {
  const { darkMode } = useOutletContext();
  const [activeTab, setActiveTab] = useState("Performance");

  const cardStyle = `rounded-2xl border p-6 shadow-sm ${
    darkMode
      ? "bg-slate-900 border-slate-800"
      : "bg-white border-slate-200"
  }`;

  const muted = darkMode
    ? "text-slate-400"
    : "text-slate-500";

  function downloadReport() {
    const content = `
PNEUMONET - MODEL RESEARCH REPORT
=================================

Generated: ${new Date().toLocaleString()}

MODEL PERFORMANCE
-----------------
${metrics.map((m) => `${m.name}: ${m.value}%`).join("\n")}

Evaluated on 624 local test images using backbone-specific preprocessing.
Original training data independence is unverified.
Positive class: Pneumonia.

CONFUSION MATRIX
----------------
Actual Normal: 143 predicted Normal, 91 predicted Pneumonia
Actual Pneumonia: 3 predicted Normal, 387 predicted Pneumonia

DATASET DISTRIBUTION
--------------------
Training Images: 5216
Validation Images: 16
Testing Images: 624
Total Images: 5856

MODEL ARCHITECTURE
------------------
${architecture.map(([key, value]) => `${key}: ${value}`).join("\n")}

DISCLAIMER
----------
This report is for academic research and educational purposes.
The trained model has not been clinically validated.
This report must not be used for medical diagnosis.
`;

    const blob = new Blob([content], {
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
        className="flex flex-wrap items-center
        justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold">
            Research Reports
          </h1>

          <p className={`mt-2 ${muted}`}>
            Model evaluation, dataset insights and
            architecture specifications.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 print:hidden">

          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-3
            rounded-xl border border-slate-500/30
            hover:bg-teal-500/10 cursor-pointer"
          >
            <Printer size={19} />
            Print
          </button>

          <button
            onClick={downloadReport}
            className="flex items-center gap-2 px-5 py-3
            bg-teal-600 hover:bg-teal-700 text-white
            rounded-xl cursor-pointer"
          >
            <Download size={19} />
            Download Report
          </button>
        </div>
      </motion.div>

      {/* Model Overview */}
      <div className="relative overflow-hidden rounded-3xl
      bg-linear-to-r from-slate-950 via-teal-950
      to-teal-700 text-white p-8">

        <BrainCircuit
          size={190}
          className="absolute right-0 -bottom-10
          text-white/10 pointer-events-none"
        />

        <div className="relative z-10">

          <p className="text-teal-300 text-sm font-semibold">
            PNEUMONET MODEL EVALUATION
          </p>

          <h2 className="text-3xl font-bold mt-3">
            Hybrid CNN Research Model
          </h2>

          <p className="text-teal-100 mt-3">
            MobileNetV2 + DenseNet121
          </p>

          <div className="flex flex-wrap gap-3 mt-6">

            {["Deep Learning", 
              "Binary Classification"].map((item) => (
              <span
                key={item}
                className="px-4 py-2 rounded-full
                bg-white/10 text-xs"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2
      xl:grid-cols-3 gap-5">

        {metrics.map((metric, index) => (
          <motion.div
            key={metric.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ y: -4 }}
            className={cardStyle}
          >
            <div
              className="w-fit p-3 rounded-xl"
              style={{
                color: metric.color,
                backgroundColor: `${metric.color}18`,
              }}
            >
              <Target size={24} />
            </div>

            <p className={`mt-4 text-sm ${muted}`}>
              {metric.name}
            </p>

            <h2 className="text-3xl font-bold mt-2">
              {metric.value}%
            </h2>

            <div className="h-2 mt-4 rounded-full
            bg-slate-500/20 overflow-hidden">

              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${metric.value}%` }}
                transition={{ duration: 1 }}
                className="h-full rounded-full"
                style={{ backgroundColor: metric.color }}
              />
            </div>

            <p className={`text-xs mt-4 leading-relaxed ${muted}`}>
              {metric.description}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Metric Verification Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl
      bg-amber-500/10 border border-amber-500/20">

        <Info size={22} className="text-amber-500 shrink-0" />

        <p className={`text-sm ${muted}`}>
          All six metrics come from the same local evaluation of 624 images.
          Original training data independence is unverified.
          Pneumonia is the positive class.
        </p>
      </div>

      {/* Navigation Tabs */}
      <div className={`flex flex-wrap gap-2 p-2 rounded-xl
      print:hidden ${
        darkMode ? "bg-slate-900" : "bg-slate-200/60"
      }`}>

        {["Performance", "Dataset", "Architecture"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 px-5 py-3 rounded-lg
            text-sm font-medium cursor-pointer transition ${
              activeTab === tab
                ? "bg-teal-600 text-white shadow-sm"
                : muted
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Performance Tab */}
      {activeTab === "Performance" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={cardStyle}
        >
          <div className="flex items-center gap-3">
            <Activity className="text-teal-500" />

            <h2 className="text-xl font-bold">
              Model Evaluation Metrics
            </h2>
          </div>

          <p className={`text-sm mt-2 mb-7 ${muted}`}>
            Measured metrics from the local test split.
          </p>

          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={metrics}>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={darkMode ? "#334155" : "#e2e8f0"}
              />

              <XAxis
                dataKey="name"
                interval={0}
                angle={-25}
                textAnchor="end"
                height={75}
                tick={{ fontSize: 11 }}
                stroke="#94a3b8"
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                domain={[0, 100]}
                stroke="#94a3b8"
                tickFormatter={(value) => `${value}%`}
              />

              <Tooltip
                formatter={(value) => `${value}%`}
                contentStyle={{
                  backgroundColor: darkMode
                    ? "#1e293b"
                    : "#ffffff",
                  color: darkMode ? "#ffffff" : "#0f172a",
                  borderRadius: "12px",
                }}
              />

              <Bar
                dataKey="value"
                name="Metric"
                radius={[8, 8, 0, 0]}
                maxBarSize={75}
              >
                {metrics.map((metric) => (
                  <Cell
                    key={metric.name}
                    fill={metric.color}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-8">
            <h3 className="text-xl font-bold mb-2">Confusion Matrix</h3>
            <p className={`text-sm mb-4 ${muted}`}>624 test images; rows are actual labels and columns are predicted labels.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-center text-sm border-separate border-spacing-2">
                <thead><tr><th className="p-2">Actual / Predicted</th><th>Normal</th><th>Pneumonia</th></tr></thead>
                <tbody>
                  <tr><th scope="row">Normal</th><td className="rounded-xl bg-teal-500/15 p-4"><strong className="text-2xl">143</strong><div>True negative</div></td><td className="rounded-xl bg-orange-500/15 p-4"><strong className="text-2xl">91</strong><div>False positive</div></td></tr>
                  <tr><th scope="row">Pneumonia</th><td className="rounded-xl bg-orange-500/15 p-4"><strong className="text-2xl">3</strong><div>False negative</div></td><td className="rounded-xl bg-teal-500/15 p-4"><strong className="text-2xl">387</strong><div>True positive</div></td></tr>
                </tbody>
              </table>
            </div>
            <p className={`text-sm mt-4 ${muted}`}>The model missed 3 of 390 Pneumonia images and incorrectly classified 91 of 234 Normal images.</p>
          </div>
        </motion.div>
      )}

      {/* Dataset Tab */}
      {activeTab === "Dataset" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={cardStyle}
        >
          <div className="flex items-center gap-3">
            <Database className="text-teal-500" />

            <h2 className="text-xl font-bold">
              Dataset Distribution
            </h2>
          </div>

          <p className={`text-sm mt-2 ${muted}`}>
            Chest X-Ray Images (Pneumonia) dataset.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2
          gap-6 items-center mt-6">

            <ResponsiveContainer width="100%" height={320}>
              <PieChart>
                <Pie
                  data={dataset}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={75}
                  outerRadius={120}
                  paddingAngle={1}
                  stroke="none"
                >
                  {dataset.map((item) => (
                    <Cell
                      key={item.name}
                      fill={item.color}
                    />
                  ))}
                </Pie>

                <Tooltip />
              </PieChart>
            </ResponsiveContainer>

            <div className="space-y-5">

              <div className="p-5 rounded-xl bg-teal-500/10">
                <p className={`text-sm ${muted}`}>
                  Total Dataset Images
                </p>

                <h2 className="text-4xl font-bold
                text-teal-500 mt-2">
                  5,856
                </h2>
              </div>

              {dataset.map((item) => (
                <div key={item.name}>

                  <div className="flex justify-between mb-2">
                    <div className="flex items-center gap-2">

                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />

                      <span>{item.name}</span>
                    </div>

                    <span className="font-bold">
                      {item.value.toLocaleString()}
                    </span>
                  </div>

                  <div className="h-2 rounded-full
                  bg-slate-500/20 overflow-hidden">

                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${item.value / 5856 * 100}%`,
                      }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 p-4 rounded-xl
          bg-amber-500/10 text-sm text-amber-600">
            The validation set contains only 16 images.
            A larger independent validation set is recommended
            before drawing strong conclusions about performance.
          </div>
        </motion.div>
      )}

      {/* Architecture Tab */}
      {activeTab === "Architecture" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={cardStyle}
        >
          <div className="flex items-center gap-3 mb-6">
            <Layers className="text-teal-500" />

            <h2 className="text-xl font-bold">
              Technical Specifications
            </h2>
          </div>

          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className={
                darkMode ? "bg-slate-800" : "bg-slate-100"
              }>
                <tr>
                  <th className="p-4">Parameter</th>
                  <th className="p-4">Specification</th>
                </tr>
              </thead>

              <tbody>
                {architecture.map(([label, value]) => (
                  <tr
                    key={label}
                    className="border-b border-slate-500/10
                    hover:bg-teal-500/5"
                  >
                    <td className={`p-4 ${muted}`}>
                      {label}
                    </td>

                    <td className="p-4 font-semibold">
                      {value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Report Download Card */}
      <div className={`${cardStyle} flex flex-wrap
      items-center justify-between gap-5 print:hidden`}>

        <div className="flex items-center gap-4">

          <div className="bg-teal-500/10 rounded-xl p-4">
            <FileText size={32} className="text-teal-500" />
          </div>

          <div>
            <h3 className="font-bold">
              Complete Research Report
            </h3>

            <p className={`text-sm mt-2 ${muted}`}>
              Download model metrics, dataset information
              and technical specifications.
            </p>
          </div>
        </div>

        <button
          onClick={downloadReport}
          className="flex items-center gap-2 bg-teal-600
          hover:bg-teal-700 text-white px-5 py-3
          rounded-xl cursor-pointer"
        >
          <Download size={19} />
          Download TXT
        </button>
      </div>

      {/* Disclaimer */}
      <div className="flex items-start gap-3 p-4
      rounded-xl border border-teal-500/20 bg-teal-500/5">

        <ShieldCheck
          size={24}
          className="text-teal-500 shrink-0"
        />

        <div>
          <h3 className="font-semibold text-teal-500">
            Academic Research Report
          </h3>

          <p className={`text-sm mt-2 ${muted}`}>
            These results describe an experimental deep
            learning model and do not establish clinical
            reliability or diagnostic suitability.
          </p>
        </div>
      </div>
    </div>
  );
}