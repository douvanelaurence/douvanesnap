import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Sparkles, Target, Rocket, ChevronRight, X } from "lucide-react";

const TUTORIAL_KEY = "davesnap_tutorial_completed_v1";

const steps = [
  {
    icon: Sparkles,
    title: "Welcome to DaveSnap",
    desc: "Your AI calorie tracker — built for African and international cuisines. Let's take the 30-second tour.",
    accent: "text-hud-blue",
    bg: "from-hud-blue/20 to-transparent",
  },
  {
    icon: Camera,
    title: "How to Snap",
    desc: "Tap the big SNAP button, point your camera at any meal, and capture. Use 📦 Barcode, 🎙️ Voice or 🇨🇲 Local Foods for faster logging.",
    accent: "text-hud-orange",
    bg: "from-hud-orange/20 to-transparent",
  },
  {
    icon: Target,
    title: "Reading Your Results",
    desc: "We show calories, protein, carbs and fat — plus a portion size selector (S/M/L) and manual edit if our estimate is off.",
    accent: "text-hud-blue",
    bg: "from-hud-blue/20 to-transparent",
  },
  {
    icon: Rocket,
    title: "You're Ready!",
    desc: "Build your streak, track water, and hit your daily goal. Let's snap your first meal 📸",
    accent: "text-hud-orange",
    bg: "from-hud-orange/20 to-hud-blue/10",
  },
];

const Tutorial = () => {
  useTranslation();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const done = localStorage.getItem(TUTORIAL_KEY);
    if (!done) setOpen(true);
  }, []);

  const close = () => {
    localStorage.setItem(TUTORIAL_KEY, "1");
    setOpen(false);
  };

  const next = () => {
    if (step < steps.length - 1) setStep(step + 1);
    else close();
  };

  if (!open) return null;
  const current = steps[step];
  const Icon = current.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
      >
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="relative w-full max-w-sm bg-hud-card rounded-3xl p-8 border border-hud-outline/20 overflow-hidden"
        >
          <div className={`absolute inset-0 bg-gradient-to-b ${current.bg} pointer-events-none`} />

          <button
            onClick={close}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-hud-card-high flex items-center justify-center text-hud-text-dim hover:text-hud-text z-10"
            aria-label={tr("Skip tutorial")}
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative flex flex-col items-center text-center gap-5">
            <motion.div
              initial={{ scale: 0.6, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", delay: 0.1 }}
              className={`w-20 h-20 rounded-2xl bg-hud-card-high flex items-center justify-center ${current.accent}`}
            >
              <Icon className="w-10 h-10" />
            </motion.div>

            <div className="space-y-2">
              <h2 className="font-headline font-bold text-2xl text-hud-text">{tr(current.title)}</h2>
              <p className="text-hud-text-dim text-sm font-body leading-relaxed">{tr(current.desc)}</p>
            </div>

            {/* Progress dots */}
            <div className="flex gap-2 mt-2">
              {steps.map((_, i) => (
                <motion.div
                  key={i}
                  animate={{
                    width: i === step ? 24 : 8,
                    backgroundColor:
                      i === step ? "hsl(var(--hud-blue))" : i < step ? "hsl(var(--hud-blue) / 0.4)" : "hsl(var(--hud-card-high))",
                  }}
                  className="h-2 rounded-full"
                />
              ))}
            </div>

            <button
              onClick={next}
              className="w-full mt-4 py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              {step < steps.length - 1 ? tr("Next") : tr("Let's Go")}
              <ChevronRight className="w-4 h-4" />
            </button>

            {step < steps.length - 1 && (
              <button onClick={close} className="text-xs text-hud-text-dim hover:text-hud-text">
                 {tr("Skip tour")} </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default Tutorial;
