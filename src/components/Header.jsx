import { useState } from "react";
import {
  Menu,
  Search,
  Bell,
  Sun,
  Moon,
  UserCircle,
  ChevronDown,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Header({
  sidebarOpen,
  setSidebarOpen,
  darkMode,
  setDarkMode,
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [search, setSearch] = useState("");

  const navigate = useNavigate();

  const pages = [
    { name: "Dashboard", path: "/" },
    { name: "X-ray Analysis", path: "/analysis" },
    { name: "Analysis History", path: "/history" },
    { name: "Reports", path: "/reports" },
    { name: "Settings", path: "/settings" },
  ];

  const results = pages.filter((page) =>
    page.name.toLowerCase().includes(search.toLowerCase())
  );

  const panelStyle = darkMode
    ? "bg-slate-900 border-slate-700 text-white"
    : "bg-white border-slate-200 text-slate-900";

  return (
    <header
      className={`sticky top-0 z-40 min-h-20 flex items-center
      justify-between gap-4 px-4 md:px-6 border-b
      transition-colors duration-300 ${
        darkMode
          ? "bg-slate-900 border-slate-800"
          : "bg-white border-slate-200"
      }`}
    >
      {/* Left Section */}
      <div className="flex items-center gap-4 flex-1">

        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-lg hover:bg-teal-500/10 cursor-pointer"
          aria-label="Toggle sidebar"
        >
          <Menu size={24} />
        </button>

        {/* Search Bar */}
        <div className="relative hidden md:block w-full max-w-sm">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl ${
              darkMode ? "bg-slate-800" : "bg-slate-100"
            }`}
          >
            <Search size={20} className="text-slate-400" />

            <input
              type="text"
              placeholder="Search anything..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent outline-none w-full text-sm"
            />

            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={17} />
              </button>
            )}
          </div>

          {/* Search Results */}
          {search.trim() && (
            <div
              className={`absolute top-full mt-2 w-full rounded-xl
              border shadow-xl overflow-hidden ${panelStyle}`}
            >
              {results.length > 0 ? (
                results.map((page) => (
                  <button
                    key={page.path}
                    onClick={() => {
                      navigate(page.path);
                      setSearch("");
                    }}
                    className="block w-full text-left px-4 py-3
                    hover:bg-teal-500/10 cursor-pointer"
                  >
                    {page.name}
                  </button>
                ))
              ) : (
                <p className="p-4 text-sm text-slate-500">
                  No results found
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-3 md:gap-5">

        {/* Theme Toggle */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-3 rounded-xl hover:bg-teal-500/10 cursor-pointer"
          aria-label="Toggle dark mode"
        >
          {darkMode ? (
            <Sun size={22} className="text-yellow-400" />
          ) : (
            <Moon size={22} className="text-slate-600" />
          )}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfile(false);
            }}
            className="relative p-3 rounded-xl
            hover:bg-teal-500/10 cursor-pointer"
            aria-label="Notifications"
          >
            <Bell size={22} />
          </button>

          {showNotifications && (
            <div
              className={`absolute right-0 mt-3 w-64 md:w-80
              rounded-2xl border shadow-xl ${panelStyle}`}
            >
              <div className="p-4 border-b border-slate-500/20">
                <h3 className="font-bold">Notifications</h3>
              </div>

              <div className="p-5 text-sm">
                <p className="font-semibold text-teal-500">
                  Welcome to PneumoNet
                </p>
                <p className="text-slate-500 mt-2">
                  Your research dashboard is ready to explore.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            onClick={() => {
              setShowProfile(!showProfile);
              setShowNotifications(false);
            }}
            className="flex items-center gap-3 cursor-pointer"
            aria-label="User profile"
          >
            <div className="bg-teal-500/10 text-teal-500
            rounded-full p-2">
              <UserCircle size={28} />
            </div>

            <div className="hidden lg:block text-left">
              <p className="text-sm font-semibold">
                Researcher
              </p>
              <p className="text-xs text-slate-500">
                Research Workspace
              </p>
            </div>

            <ChevronDown size={16} />
          </button>

          {showProfile && (
            <div
              className={`absolute right-0 mt-4 w-56 rounded-xl
              border shadow-xl overflow-hidden ${panelStyle}`}
            >
              <div className="p-4 border-b border-slate-500/20">
                <p className="font-semibold">Researcher</p>
                <p className="text-xs text-slate-500">
                  Local workspace
                </p>
              </div>

              <button
                onClick={() => {
                  navigate("/settings");
                  setShowProfile(false);
                }}
                className="w-full text-left p-4 text-sm
                hover:bg-teal-500/10 cursor-pointer"
              >
                Account Settings
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}