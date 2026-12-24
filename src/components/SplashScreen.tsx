import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera } from "lucide-react";

const SS_KEY = "davesnap_splash_shown";

export default function SplashScreen() {
  useTranslation();
  const [visible, setVisible] = useState(() => {
    // Only show once per session
    if (sessionStorage.getItem(SS_KEY)) return false;
    // Only show in standalone mode (installed PWA)
    return window.matchMedia("(display-mode: standalone)").matches;
  });

  useEffect(() => {
    if (!visible) return;
    sessionStorage.setItem(SS_KEY, "1");
    const timer = setTimeout(() => setVisible(false), 2000);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
          style={{ backgroundColor: "#0f1117" }}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-orange-500 flex items-center justify-center">
              <Camera size={40} className="text-white" />
            </div>
            <h1 className="text-3xl font-headline font-bold bg-gradient-to-r from-primary to-orange-500 bg-clip-text text-transparent">
              DaveSnap
            </h1>
            <p className="text-muted-foreground text-sm tracking-widest uppercase">
               {tr("Snap. Track. Thrive.")} </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
