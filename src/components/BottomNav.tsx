import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";
import { Camera, History, Flame, LayoutDashboard, Bot, MessageCircle } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useConversations } from "@/hooks/useConversations";

interface TabDef {
  path: string;
  icon: typeof Camera;
  label: string;
  primary?: boolean;
  badgeKey?: "chat";
}

const tabs: TabDef[] = [
  { path: "/history", icon: History, label: "History" },
  { path: "/chat", icon: MessageCircle, label: "Chat", badgeKey: "chat" },
  { path: "/", icon: Camera, label: "Snap", primary: true },
  { path: "/davebot", icon: Bot, label: "DaveBot" },
  { path: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
];

const BottomNav = () => {
  useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [cameraActive, setCameraActive] = useState(false);
  const { totalUnread } = useConversations();

  useEffect(() => {
    const handler = (e: Event) => setCameraActive((e as CustomEvent).detail);
    document.addEventListener("davesnap-camera", handler);
    return () => document.removeEventListener("davesnap-camera", handler);
  }, []);

  const hideOn = ["/login", "/signup", "/forgot-password", "/reset-password", "/loading", "/results", "/profile", "/weekly-report", "/onboarding"];
  if (cameraActive || hideOn.includes(location.pathname) || location.pathname.startsWith("/chat/")) return null;

  return (
    <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center px-2 pb-8 pt-4 bg-hud-card/80 backdrop-blur-xl z-50 rounded-t-[2rem] shadow-[0px_-10px_30px_rgba(0,0,0,0.5)]">
      {tabs.map((tab) => {
        const isActive = location.pathname === tab.path || (tab.path === "/chat" && location.pathname.startsWith("/chat"));
        const Icon = tab.icon;
        const activeClass = "bg-gradient-to-br from-hud-blue to-hud-orange text-white rounded-[1.5rem] shadow-lg shadow-hud-blue/20";
        const inactiveClass = "text-hud-text-dim hover:text-white";
        const showBadge = tab.badgeKey === "chat" && totalUnread > 0;

        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className={`relative flex flex-col items-center justify-center px-4 py-2.5 transition-all duration-200 active:scale-90 ${
              isActive ? activeClass : inactiveClass
            }`}
          >
            <Icon className="w-5 h-5 mb-1" fill={isActive ? "currentColor" : "none"} />
            <span className="font-label text-[9px] font-bold uppercase tracking-wider">
              {tr(tab.label)}
            </span>
            {showBadge && (
              <span className="absolute top-0.5 right-1.5 bg-hud-orange text-white rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold shadow-md">
                {totalUnread > 9 ? "9+" : totalUnread}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};

export default BottomNav;
