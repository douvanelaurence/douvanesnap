import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Camera } from "lucide-react";

const LoadingScreen = () => {
  useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const imageUrl = (location.state as any)?.imageUrl || "";
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 95) { clearInterval(interval); return 95; }
        return p + Math.random() * 15;
      });
    }, 400);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-mesh-gradient">
      {/* Background image */}
      {imageUrl && (
        <div className="absolute inset-0 z-0">
          <img src={imageUrl} alt="" className="w-full h-full object-cover opacity-40 mix-blend-luminosity" />
          <div className="absolute inset-0 bg-gradient-to-t from-hud-surface via-hud-surface/80 to-hud-surface/40" />
        </div>
      )}

      {/* Top header */}
      <header className="fixed top-0 w-full z-50 flex justify-between items-center px-6 py-4 bg-gradient-to-b from-hud-surface to-transparent">
        <span className="text-2xl font-bold text-hud-blue tracking-tighter font-headline uppercase">DaveSnap</span>
        <button onClick={() => navigate("/")} className="w-10 h-10 rounded-full bg-hud-card-high flex items-center justify-center text-hud-text-dim hover:text-white transition-opacity active:scale-95">
          <span className="text-xl">✕</span>
        </button>
      </header>

      {/* Central HUD */}
      <main className="relative z-10 flex flex-col items-center justify-center max-w-md w-full px-8 text-center">
        {/* HUD Ring */}
        <div className="relative w-64 h-64 mb-12 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full gradient-ring opacity-80 scale-110 animate-spin" style={{ animationDuration: "8s" }} />
          <div className="absolute inset-0 rounded-full border border-white/5 backdrop-blur-sm bg-hud-card/30 flex items-center justify-center shadow-2xl">
            <div className="flex flex-col items-center">
              <Camera className="w-12 h-12 text-hud-blue animate-pulse" />
              <div className="mt-2 text-xs font-label text-hud-text-dim tracking-[0.2em] uppercase">
                 {tr("Vision AI Active")} </div>
            </div>
          </div>
          {/* HUD corner accents */}
          <div className="absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2 border-hud-blue" />
          <div className="absolute -top-2 -right-2 w-4 h-4 border-t-2 border-r-2 border-hud-orange" />
          <div className="absolute -bottom-2 -left-2 w-4 h-4 border-b-2 border-l-2 border-hud-orange" />
          <div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-r-2 border-hud-blue" />
        </div>

        <div className="space-y-4">
          <h1 className="text-3xl font-headline font-bold text-white tracking-tight">
             {tr("Analyzing your meal...")} </h1>
          <p className="text-hud-text-dim font-body text-sm max-w-[280px] mx-auto">
             {tr("Identifying macros, ingredients, and portion sizes using DaveSnap Vision.")} </p>
        </div>

        {/* Progress HUD */}
        <div className="mt-12 w-full max-w-xs">
          <div className="flex justify-between items-end mb-3">
            <span className="text-[10px] font-label font-bold text-hud-text-dim tracking-widest uppercase"> {tr("Process Status")} </span>
            <span className="text-xl font-headline font-bold text-hud-blue">{Math.round(progress)}%</span>
          </div>
          <div className="h-1.5 w-full bg-hud-card-high rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-hud-blue to-hud-orange shadow-[0_0_15px_rgba(14,165,233,0.4)]"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="bg-hud-card/50 backdrop-blur-md p-3 rounded-2xl flex flex-col items-start border-l-2 border-hud-blue">
              <span className="text-[9px] font-label font-bold text-hud-text-dim uppercase tracking-tighter"> {tr("Confidence")} </span>
              <span className="text-sm font-headline font-bold text-white">—</span>
            </div>
            <div className="bg-hud-card/50 backdrop-blur-md p-3 rounded-2xl flex flex-col items-start border-l-2 border-hud-orange">
              <span className="text-[9px] font-label font-bold text-hud-text-dim uppercase tracking-tighter"> {tr("Latency")} </span>
              <span className="text-sm font-headline font-bold text-white">—</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-12 w-full text-center z-10">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 backdrop-blur-xl border border-white/10">
          <div className="w-1.5 h-1.5 rounded-full bg-hud-blue animate-pulse" />
          <span className="text-[10px] font-label font-bold text-hud-text-dim uppercase tracking-widest"> {tr("Neural Link Synchronized")} </span>
        </div>
      </footer>
    </div>
  );
};

export default LoadingScreen;
