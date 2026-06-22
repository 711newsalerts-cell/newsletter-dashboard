"use client";

export type ViewId = "today" | "all" | "byCompany" | "bySource" | "health";

interface NavItem {
  id: ViewId;
  label: string;
  icon: string; // SVG path d
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "today",
    label: "Today's Review",
    icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0h4",
  },
  {
    id: "all",
    label: "All Articles",
    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  },
  {
    id: "byCompany",
    label: "By Company",
    icon: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4",
  },
  {
    id: "bySource",
    label: "By Source",
    icon: "M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z",
  },
  {
    id: "health",
    label: "Health Monitor",
    icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  },
];

interface SidebarProps {
  currentView: ViewId;
  onNavigate: (view: ViewId) => void;
  collapsed: boolean;
  onToggle: () => void;
  userEmail?: string;
  onSignOut: () => void;
  hasHealthWarning?: boolean;
}

export default function Sidebar({
  currentView,
  onNavigate,
  collapsed,
  onToggle,
  userEmail,
  onSignOut,
  hasHealthWarning = false,
}: SidebarProps) {
  const initials = userEmail
    ? userEmail
        .split("@")[0]
        .split(/[._-]/)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .slice(0, 2)
        .join("")
    : "U";

  return (
    <aside
      className="fixed top-0 left-0 z-50 h-screen bg-gray-900 flex flex-col transition-all duration-200 overflow-hidden"
      style={{ width: collapsed ? 56 : 240 }}
    >
      {/* Logo + hamburger */}
      <div
        className={`flex items-center gap-3 border-b border-gray-800 ${
          collapsed ? "px-3 py-4" : "px-4 py-4"
        }`}
      >
        <button
          onClick={onToggle}
          className="p-1.5 rounded-md hover:bg-gray-800 transition-colors flex items-center justify-center"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path
              d="M3 5h14M3 10h14M3 15h14"
              stroke="#9CA3AF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
        {!collapsed && (
          <span className="text-sm font-bold text-white whitespace-nowrap">
            AZ Newsletter
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-3 flex flex-col gap-0.5">
        {NAV_ITEMS.map((item) => {
          const active = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              title={collapsed ? item.label : undefined}
              className={`flex items-center gap-2.5 rounded-lg border-none transition-all w-full ${
                collapsed ? "px-3 py-2.5 justify-center" : "px-3 py-2.5"
              } ${
                active
                  ? "bg-blue-900/40 text-blue-400"
                  : "text-gray-400 hover:bg-gray-800 hover:text-gray-300"
              }`}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                className="flex-shrink-0"
              >
                <path
                  d={item.icon}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {!collapsed && (
                <span
                  className={`text-sm whitespace-nowrap ${
                    active ? "font-bold" : "font-medium"
                  }`}
                >
                  {item.label}
                </span>
              )}
              {!collapsed && item.id === "health" && (
                <span
                  className={`ml-auto w-2 h-2 rounded-full ${
                    hasHealthWarning ? "bg-amber-500" : "bg-green-500"
                  }`}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* User */}
      {!collapsed && userEmail && (
        <div className="px-4 py-3 border-t border-gray-800 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-blue-900/40 flex items-center justify-center text-xs font-bold text-blue-400 flex-shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-gray-200 truncate">
              {userEmail.split("@")[0]}
            </div>
            <button
              onClick={onSignOut}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
