import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const LS_KEY = "davesnap_install_dismissed";

export default function InstallPrompt() {
  useTranslation();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(LS_KEY)) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);

    // Show after 30 seconds
    const timer = setTimeout(() => {
      setShow(true);
    }, 30000);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      clearTimeout(timer);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShow(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShow(false);
    localStorage.setItem(LS_KEY, "1");
  };

  // Only show if we have the prompt event AND timer elapsed
  if (!deferredPrompt || !show) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 200, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 200, opacity: 0 }}
        className="fixed bottom-20 inset-x-0 z-50 px-4"
      >
        <div className="surface-card rounded-2xl p-5 border border-border shadow-2xl max-w-md mx-auto">
          <button onClick={handleDismiss} className="absolute top-3 right-3 text-muted-foreground">
            <X size={18} />
          </button>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
              <Download className="text-primary" size={24} />
            </div>
            <div className="flex-1">
              <h3 className="font-headline font-bold text-foreground text-base">
                 {tr("Add DaveSnap to your home screen")} </h3>
              <p className="text-muted-foreground text-sm mt-1">
                 {tr("Get the full app experience — no App Store needed")} </p>
              <div className="flex gap-3 mt-4">
                <Button onClick={handleInstall} size="sm" className="bg-primary hover:bg-primary/90">
                   {tr("Install now")} </Button>
                <Button onClick={handleDismiss} variant="ghost" size="sm" className="text-muted-foreground">
                   {tr("Not now")} </Button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
