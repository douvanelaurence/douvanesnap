import { Camera, History, Flame, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const tabs = [
  { path: "/history", icon: History, label: "History" },
  { path: "/", icon: Camera, label: "Snap", primary: true },
  { path: "/streak", icon: Flame, label: "Streak" },
] as const;

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Hide nav on loading/results/camera-active screens
  const hideOn = ["/login", "/signup", "/forgot-password", "/reset-password"];
  if (hideOn.includes(location.pathname)) return null;

  return (
    <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center px-4 pb-8 pt-4 bg-hud-card/80 backdrop-blur-xl z-50 rounded-t-[2rem] shadow-[0px_-10px_30px_rgba(0,0,0,0.5)]">
      {tabs.map((tab) => {
        const isActive = location.pathname === tab.path;
        const Icon = tab.icon;

        if (tab.primary) {
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center justify-center rounded-[1.5rem] px-5 py-2.5 transition-all duration-200 active:scale-90 ${
                isActive
                  ? "bg-gradient-to-br from-hud-blue to-hud-orange text-white shadow-lg shadow-hud-blue/20"
                  : "text-hud-text-dim hover:text-white"
              }`}
            >
              <Icon className="w-5 h-5 mb-1" fill={isActive ? "currentColor" : "none"} />
              <span className="font-label text-[10px] font-bold uppercase tracking-wider">
                {tab.label}
              </span>
            </button>
          );
        }

        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className={`flex flex-col items-center justify-center px-5 py-2.5 transition-all duration-200 active:scale-90 ${
              isActive
                ? "bg-gradient-to-br from-hud-blue to-hud-orange text-white rounded-[1.5rem] shadow-lg shadow-hud-blue/20"
                : "text-hud-text-dim hover:text-white"
            }`}
          >
            <Icon className="w-5 h-5 mb-1" fill={isActive ? "currentColor" : "none"} />
            <span className="font-label text-[10px] font-bold uppercase tracking-wider">
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

export default BottomNav;
