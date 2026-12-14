import { NavLink } from "react-router-dom";
import {
  Activity,
  LayoutDashboard,
  ScanLine,
  History,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "X-ray Analysis", path: "/analysis", icon: ScanLine },
  { name: "Analysis History", path: "/history", icon: History },
  { name: "Reports", path: "/reports", icon: FileText },
  { name: "Settings", path: "/settings", icon: Settings },
];

export default function Sidebar({
  sidebarOpen,
  setSidebarOpen,
  darkMode,
}) {
  return (
    <aside
      className={`sticky top-0 h-screen shrink-0 flex flex-col
      transition-all duration-300 border-r
      ${sidebarOpen ? "w-64" : "w-20"}
      ${
        darkMode
          ? "bg-slate-900 border-slate-800"
          : "bg-white border-slate-200"
      }`}
    >
      {/* Application Logo */}
      <div className="h-20 flex items-center justify-center gap-3 border-b border-slate-200/20">
        <div className="bg-teal-600 p-3 rounded-xl text-white">
          <Activity size={25} />
        </div>

        {sidebarOpen && (
          <div>
            <h1 className="text-xl font-bold">
              Pneumo<span className="text-teal-500">Net</span>
            </h1>
            <p className="text-xs text-slate-500">
              AI Diagnostic Research
            </p>
          </div>
        )}
      </div>

      {/* Collapse Button */}
      <div className="flex justify-end px-3 py-4">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-lg hover:bg-teal-500/10 text-teal-500 cursor-pointer"
          aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
        >
          {sidebarOpen ? (
            <ChevronLeft size={20} />
          ) : (
            <ChevronRight size={20} />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-2">
        {sidebarOpen && (
          <p className="px-3 mb-4 text-xs font-semibold text-slate-500 tracking-widest">
            MAIN MENU
          </p>
        )}

        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              title={item.name}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl
                transition-all duration-200
                ${!sidebarOpen ? "justify-center" : ""}
                ${
                  isActive
                    ? "bg-teal-600 text-white shadow-md shadow-teal-500/20"
                    : darkMode
                    ? "text-slate-400 hover:bg-slate-800 hover:text-white"
                    : "text-slate-600 hover:bg-teal-50 hover:text-teal-600"
                }`
              }
            >
              <Icon size={21} className="shrink-0" />

              {sidebarOpen && (
                <span className="text-sm font-medium">
                  {item.name}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Research Information */}
      <div className="p-3">
        <div
          className={`rounded-xl p-3
          ${darkMode ? "bg-slate-800" : "bg-teal-50"}`}
        >
          <div className="flex items-center justify-center gap-2">
            <ShieldCheck
              size={22}
              className="text-teal-500 shrink-0"
            />

            {sidebarOpen && (
              <div>
                <p className="text-sm font-semibold text-teal-600">
                  PneumoNet v1.0
                </p>
                <p className="text-xs text-slate-500">
                  Research use only
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}