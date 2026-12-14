import { useState } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  History as HistoryIcon,
  Search,
  Download,
  Trash2,
  Eye,
  X,
  ScanLine,
  CheckCircle2,
  AlertCircle,
  ArrowUpDown,
  Plus,
  Database,
} from "lucide-react";

const HISTORY_KEY = "pneumonet-history-v1";

function readHistory() {
  try {
    const records = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(records) ? records.filter(r => r && typeof r.id === "string" && typeof r.date === "string" && ["Normal", "Pneumonia"].includes(r.prediction) && Number.isFinite(r.confidence)) : [];
  } catch { return []; }
}

export default function History() {
  const { darkMode } = useOutletContext();
  const navigate = useNavigate();

  const [records, setRecords] = useState(readHistory);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [ascending, setAscending] = useState(false);
  const [selected, setSelected] = useState(null);

  const cardStyle = `rounded-2xl border shadow-sm ${
    darkMode
      ? "bg-slate-900 border-slate-800"
      : "bg-white border-slate-200"
  }`;

  const muted = darkMode
    ? "text-slate-400"
    : "text-slate-500";

  const filteredRecords = records
    .filter((record) => {
      const query = search.toLowerCase();

      const matchesSearch =
        record.id.toLowerCase().includes(query) ||
        
        record.prediction.toLowerCase().includes(query);

      const matchesFilter =
        filter === "All" || record.prediction === filter;

      return matchesSearch && matchesFilter;
    })
    .sort((a, b) =>
      ascending
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date)
    );

  function deleteRecord(id) {
    if (window.confirm("Delete this saved research record?")) {
      const next = readHistory().filter(record => record.id !== id);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        setRecords(next);
        setSelected(null);
      } catch { window.alert("Unable to update local history."); }
    }
  }

  function exportCSV() {
    const rows = [
      [
        "Analysis ID",
        "Sample",
        "Prediction",
        "Model score (%)",
        "Normal score (%)",
        "Pneumonia score (%)",
        "Date",
        "Mode",
      ],
      ...filteredRecords.map((record) => [
        record.id,
        "Research sample",
        record.prediction,
        record.confidence,
        record.normal,
        record.pneumonia,
        record.date,
        "RESEARCH ONLY",
      ]),
    ];

    const csv = rows
      .map((row) => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "PneumoNet_History.csv";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const stats = [
    {
      title: "Total Saved Records",
      value: records.length,
      icon: Database,
      color: "#3b82f6",
    },
    {
      title: "Normal",
      value: records.filter(
        (r) => r.prediction === "Normal"
      ).length,
      icon: CheckCircle2,
      color: "#14b8a6",
    },
    {
      title: "Pneumonia",
      value: records.filter(
        (r) => r.prediction === "Pneumonia"
      ).length,
      icon: AlertCircle,
      color: "#f97316",
    },
  ];

  return (
    <div className="space-y-7">

      {/* Page Heading */}
      <motion.div
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap justify-between
        items-center gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold">
            Analysis History
          </h1>

          <p className={`mt-2 ${muted}`}>
            Explore and manage saved research predictions.
          </p>
        </div>

        <button
          onClick={() => navigate("/analysis")}
          className="flex items-center gap-2
          bg-teal-600 hover:bg-teal-700 text-white
          px-5 py-3 rounded-xl cursor-pointer"
        >
          <Plus size={20} />
          New Analysis
        </button>
      </motion.div>

      {/* Demo Warning */}
      <div className="flex items-start gap-3
      bg-amber-500/10 border border-amber-500/30
      rounded-xl p-4">

        <AlertCircle
          className="text-amber-500 shrink-0"
          size={22}
        />

        <p className={`text-sm ${muted}`}>
          Records are stored in this browser only. Use public sample images without patient information. Images and original filenames are not saved.
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -4 }}
              className={`${cardStyle} p-5`}
            >
              <div
                className="w-fit p-3 rounded-xl"
                style={{
                  color: stat.color,
                  backgroundColor: `${stat.color}18`,
                }}
              >
                <Icon size={25} />
              </div>

              <p className={`text-sm mt-4 ${muted}`}>
                {stat.title}
              </p>

              <h2 className="text-3xl font-bold mt-2">
                {stat.value}
              </h2>
            </motion.div>
          );
        })}
      </div>

      {/* Records Table */}
      <div className={cardStyle}>

        <div className="p-5 border-b border-slate-500/20">

          <div className="flex items-center gap-3 mb-5">
            <HistoryIcon className="text-teal-500" />

            <h2 className="text-xl font-bold">
              Analysis Records
            </h2>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-wrap items-center gap-3">

            <div className={`flex items-center gap-3
            rounded-xl px-4 py-3 flex-1 min-w-48 ${
              darkMode ? "bg-slate-800" : "bg-slate-100"
            }`}>

              <Search
                size={19}
                className="text-slate-400"
              />

              <input
                type="text"
                placeholder="Search records..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-transparent outline-none
                w-full text-sm"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className={`px-4 py-3 rounded-xl text-sm
              outline-none border border-slate-500/20
              cursor-pointer ${
                darkMode ? "bg-slate-800" : "bg-white"
              }`}
            >
              <option value="All">All Predictions</option>
              <option value="Normal">Normal</option>
              <option value="Pneumonia">Pneumonia</option>
            </select>

            <button
              onClick={exportCSV}
              disabled={filteredRecords.length === 0}
              className="flex items-center gap-2
              bg-teal-600 hover:bg-teal-700
              text-white px-4 py-3 rounded-xl
              cursor-pointer text-sm disabled:opacity-40"
            >
              <Download size={18} />
              Export CSV
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className={
              darkMode ? "bg-slate-800" : "bg-slate-50"
            }>
              <tr>
                <th className="p-4 whitespace-nowrap">
                  Analysis ID
                </th>

                <th className="p-4 whitespace-nowrap">
                  Sample
                </th>

                <th className="p-4">Prediction</th>

                <th className="p-4">Model score</th>

                <th className="p-4">
                  <button
                    onClick={() => setAscending(!ascending)}
                    className="flex items-center gap-2
                    cursor-pointer"
                  >
                    Date
                    <ArrowUpDown size={15} />
                  </button>
                </th>

                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((record) => (
                <tr
                  key={record.id}
                  className="border-t border-slate-500/10
                  hover:bg-teal-500/5 transition"
                >
                  <td className="p-4 font-semibold
                  text-teal-500 whitespace-nowrap">
                    {record.id}
                  </td>

                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <ScanLine
                        size={18}
                        className="text-slate-400 shrink-0"
                      />
                      Research sample
                    </div>
                  </td>

                  <td className="p-4">
                    <span className={`px-3 py-1.5
                    rounded-full text-xs font-medium ${
                      record.prediction === "Normal"
                        ? "bg-teal-500/10 text-teal-500"
                        : "bg-orange-500/10 text-orange-500"
                    }`}>
                      {record.prediction}
                    </span>
                  </td>

                  <td className="p-4 min-w-32">
                    <p className="font-semibold mb-2">
                      {record.confidence}%
                    </p>

                    <div className="h-2 rounded-full
                    bg-slate-500/20 overflow-hidden">

                      <div
                        className="h-full bg-teal-500
                        rounded-full"
                        style={{
                          width: `${record.confidence}%`,
                        }}
                      />
                    </div>
                  </td>

                  <td className={`p-4 whitespace-nowrap ${muted}`}>
                    {new Date(record.date).toLocaleString()}
                  </td>

                  <td className="p-4">
                    <div className="flex items-center gap-2">

                      <button
                        onClick={() => setSelected(record)}
                        title="View details"
                        aria-label="View record details"
                        className="p-2 rounded-lg
                        text-blue-500 hover:bg-blue-500/10
                        cursor-pointer"
                      >
                        <Eye size={19} />
                      </button>

                      <button
                        onClick={() => deleteRecord(record.id)}
                        title="Delete record"
                        aria-label="Delete record"
                        className="p-2 rounded-lg
                        text-red-500 hover:bg-red-500/10
                        cursor-pointer"
                      >
                        <Trash2 size={19} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Empty State */}
          {filteredRecords.length === 0 && (
            <div className="py-16 text-center">

              <HistoryIcon
                size={48}
                className="mx-auto text-slate-400"
              />

              <h3 className="font-semibold mt-4">
                No records found
              </h3>

              <p className={`text-sm mt-2 ${muted}`}>
                Run a new analysis or change your search filters.
              </p>

              <button
                onClick={() => {
                  setSearch("");
                  setFilter("All");
                }}
                className="mt-4 text-teal-500
                font-medium cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>

        <div className={`p-5 border-t border-slate-500/20
        text-sm ${muted}`}>
          Showing {filteredRecords.length} of {records.length}
          {" "}saved records
        </div>
      </div>

      {/* Record Details Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/60
          backdrop-blur-sm flex items-center
          justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Analysis details"
            className={`w-full max-w-lg rounded-2xl
            p-6 shadow-2xl ${
              darkMode ? "bg-slate-900" : "bg-white"
            }`}
          >
            <div className="flex justify-between items-center">

              <h2 className="text-xl font-bold">
                Analysis Details
              </h2>

              <button
                onClick={() => setSelected(null)}
                aria-label="Close details"
                className="p-2 rounded-lg
                hover:bg-slate-500/10 cursor-pointer"
              >
                <X size={23} />
              </button>
            </div>

            <div className="mt-6 space-y-4">

              {[
                ["Analysis ID", selected.id],
                ["Sample", "Research sample"],
                ["Model prediction", selected.prediction],
                ["Model score", `${selected.confidence}%`],
                ["Normal score", `${selected.normal}%`],
                ["Pneumonia score", `${selected.pneumonia}%`],
                ["Date", new Date(selected.date).toLocaleString()],
                ["Model", "MobileNetV2 + DenseNet121"],
                ["Mode", "RESEARCH ONLY"],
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
                  text-right break-all">
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl p-4
            bg-amber-500/10 text-amber-500 text-sm">
              This is a saved research prediction, not a medical diagnosis. Model scores are not calibrated clinical probabilities.
            </div>

            <button
              onClick={() => setSelected(null)}
              className="w-full mt-5 py-3 rounded-xl
              bg-teal-600 hover:bg-teal-700
              text-white font-semibold cursor-pointer"
            >
              Close
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}