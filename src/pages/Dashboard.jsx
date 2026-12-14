import { useState } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  ScanLine,
  BrainCircuit,
  Target,
  ShieldCheck,
  ArrowUpRight,
  UploadCloud,
  Layers,
  Database,
  Zap,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const weeklyData = [
  { day: "Mon", scans: 12 },
  { day: "Tue", scans: 19 },
  { day: "Wed", scans: 15 },
  { day: "Thu", scans: 28 },
  { day: "Fri", scans: 24 },
  { day: "Sat", scans: 35 },
  { day: "Sun", scans: 42 },
];

const monthlyData = [
  { day: "Week 1", scans: 85 },
  { day: "Week 2", scans: 120 },
  { day: "Week 3", scans: 105 },
  { day: "Week 4", scans: 175 },
];

const predictionData = [
  { name: "Normal", value: 65, color: "#14b8a6" },
  { name: "Pneumonia", value: 35, color: "#f97316" },
];

const stats = [
  {
    title: "Demo X-ray Scans",
    value: "485",
    subtitle: "Illustrative scan count",
    icon: ScanLine,
    color: "#0d9488",
  },
  {
    title: "Test Accuracy",
    value: "88.78%",
    subtitle: "Previously reported result",
    icon: Target,
    color: "#2563eb",
  },
  {
    title: "Hybrid CNN",
    value: "2 Models",
    subtitle: "MobileNetV2 + DenseNet121",
    icon: BrainCircuit,
    color: "#9333ea",
  },
  {
    title: "Dataset Images",
    value: "5,856",
    subtitle: "Chest X-ray dataset",
    icon: Database,
    color: "#ea580c",
  },
];

export default function Dashboard() {
  const { darkMode } = useOutletContext();
  const navigate = useNavigate();
  const [period, setPeriod] = useState("weekly");

  const cardStyle = `rounded-2xl border p-5 shadow-sm ${
    darkMode
      ? "bg-slate-900 border-slate-800"
      : "bg-white border-slate-200"
  }`;

  const textMuted = darkMode
    ? "text-slate-400"
    : "text-slate-500";

  return (
    <div className="space-y-7">

      {/* Dashboard Heading */}
      <motion.div
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold">
            Dashboard
          </h1>

          <p className={`mt-2 ${textMuted}`}>
            Welcome to your PneumoNet research workspace.
          </p>
        </div>

        <button
          onClick={() => navigate("/analysis")}
          className="flex items-center gap-2 bg-teal-600
          hover:bg-teal-700 text-white px-5 py-3
          rounded-xl font-medium cursor-pointer transition"
        >
          <UploadCloud size={20} />
          New Analysis
        </button>
      </motion.div>

      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative overflow-hidden rounded-3xl
        bg-linear-to-r from-slate-950 via-teal-950
        to-teal-700 p-7 md:p-10 text-white"
      >
        <div className="relative z-10 max-w-2xl">

          <div className="inline-flex items-center gap-2
          bg-white/10 px-3 py-2 rounded-full text-xs mb-5">
            <BrainCircuit size={16} />
            Hybrid Deep Learning Architecture
          </div>

          <h2 className="text-3xl md:text-4xl font-bold leading-tight">
            AI-Powered Pneumonia Detection
          </h2>

          <p className="text-teal-100 mt-4 leading-relaxed">
            Explore chest X-ray classification using
            MobileNetV2 and DenseNet121 combined into
            a hybrid convolutional neural network.
          </p>

          <button
            onClick={() => navigate("/analysis")}
            className="mt-6 bg-white text-teal-800
            px-5 py-3 rounded-xl font-semibold
            flex items-center gap-2 cursor-pointer
            hover:bg-teal-50 transition"
          >
            Start X-ray Analysis
            <ArrowUpRight size={18} />
          </button>
        </div>

        <Activity
          size={280}
          className="absolute -right-10 -bottom-16
          text-white/10 pointer-events-none"
        />
      </motion.div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2
      xl:grid-cols-4 gap-5">

        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className={cardStyle}
            >
              <div className="flex items-center justify-between">

                <div
                  className="p-3 rounded-xl"
                  style={{
                    backgroundColor: `${stat.color}18`,
                    color: stat.color,
                  }}
                >
                  <Icon size={24} />
                </div>

                <ArrowUpRight
                  size={18}
                  className="text-slate-400"
                />
              </div>

              <p className={`mt-5 text-sm ${textMuted}`}>
                {stat.title}
              </p>

              <h2 className="text-3xl font-bold mt-2">
                {stat.value}
              </h2>

              <p className={`text-xs mt-3 ${textMuted}`}>
                {stat.subtitle}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Area Chart */}
        <div className={`${cardStyle} xl:col-span-2`}>

          <div className="flex flex-wrap items-center
          justify-between gap-3 mb-6">

            <div>
              <h2 className="text-lg font-bold">
                Analysis Overview
              </h2>

              <p className={`text-sm mt-1 ${textMuted}`}>
                Simulated analysis activity
              </p>
            </div>

            <div className={`flex p-1 rounded-lg ${
              darkMode ? "bg-slate-800" : "bg-slate-100"
            }`}>

              {["weekly", "monthly"].map((item) => (
                <button
                  key={item}
                  onClick={() => setPeriod(item)}
                  className={`px-4 py-2 rounded-lg text-sm
                  capitalize cursor-pointer transition ${
                    period === item
                      ? "bg-teal-600 text-white"
                      : textMuted
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <ResponsiveContainer width="100%" height={280}>
            <AreaChart
              data={
                period === "weekly"
                  ? weeklyData
                  : monthlyData
              }
            >
              <defs>
                <linearGradient
                  id="scanGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor="#14b8a6"
                    stopOpacity={0.4}
                  />

                  <stop
                    offset="95%"
                    stopColor="#14b8a6"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={darkMode ? "#334155" : "#e2e8f0"}
              />

              <XAxis
                dataKey="day"
                stroke="#94a3b8"
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                stroke="#94a3b8"
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode
                    ? "#1e293b"
                    : "#ffffff",
                  borderRadius: "12px",
                  border: "1px solid #94a3b8",
                  color: darkMode ? "#ffffff" : "#0f172a",
                }}
              />

              <Area
                type="monotone"
                dataKey="scans"
                stroke="#14b8a6"
                strokeWidth={3}
                fill="url(#scanGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Donut Chart */}
        <div className={cardStyle}>

          <h2 className="text-lg font-bold">
            Prediction Distribution
          </h2>

          <p className={`text-sm mt-1 ${textMuted}`}>
            Demonstration data
          </p>

          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={predictionData}
                dataKey="value"
                nameKey="name"
                innerRadius={65}
                outerRadius={95}
                paddingAngle={5}
                stroke="none"
              >
                {predictionData.map((item) => (
                  <Cell
                    key={item.name}
                    fill={item.color}
                  />
                ))}
              </Pie>

              <Tooltip formatter={(value) => `${value}%`} />
            </PieChart>
          </ResponsiveContainer>

          <div className="space-y-4">
            {predictionData.map((item) => (
              <div
                key={item.name}
                className="flex justify-between items-center"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />

                  <span className="text-sm">
                    {item.name}
                  </span>
                </div>

                <span className="font-bold">
                  {item.value}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Model Architecture */}
      <div className={cardStyle}>

        <h2 className="text-xl font-bold">
          Hybrid CNN Architecture
        </h2>

        <p className={`text-sm mt-2 mb-6 ${textMuted}`}>
          Two complementary feature extraction networks
          combined for chest X-ray classification.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          {[
            {
              title: "MobileNetV2",
              description:
                "Lightweight and computationally efficient feature extraction.",
              icon: Zap,
              color: "#14b8a6",
            },
            {
              title: "DenseNet121",
              description:
                "Dense feature connections and improved feature reuse.",
              icon: Layers,
              color: "#3b82f6",
            },
            {
              title: "Hybrid Classification",
              description:
                "Concatenated features with dense layers and sigmoid output.",
              icon: BrainCircuit,
              color: "#a855f7",
            },
          ].map((model) => {
            const Icon = model.icon;

            return (
              <motion.div
                key={model.title}
                whileHover={{ scale: 1.02 }}
                className={`p-5 rounded-xl border ${
                  darkMode
                    ? "border-slate-700 bg-slate-800"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <Icon
                  size={32}
                  style={{ color: model.color }}
                />

                <h3 className="font-bold mt-4">
                  {model.title}
                </h3>

                <p className={`text-sm mt-2 leading-relaxed ${textMuted}`}>
                  {model.description}
                </p>
              </motion.div>
            );
          })}
        </div>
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
            Research and Educational Use Only
          </h3>

          <p className={`text-sm mt-1 ${textMuted}`}>
            PneumoNet is an academic research project.
            Demonstration statistics are simulated.
            Model predictions must not replace professional
            medical diagnosis.
          </p>
        </div>
      </div>
    </div>
  );
}