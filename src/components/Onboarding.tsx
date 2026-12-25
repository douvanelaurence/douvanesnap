import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { calculateDailyGoal } from "@/lib/mifflin";
import { useProfile } from "@/hooks/useProfile";
import { toast } from "sonner";
import { trackEvent } from "@/lib/analytics";

interface OnboardingProps {
  onComplete: () => void;
}

const Onboarding = ({ onComplete }: OnboardingProps) => {
  useTranslation();
  const { updateProfile } = useProfile();
  const [step, setStep] = useState(0);
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("male");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [goal, setGoal] = useState("maintain");
  const [activity, setActivity] = useState("lightly_active");
  const [saving, setSaving] = useState(false);

  const next = () => setStep((s) => Math.min(s + 1, 2));
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  const finish = async () => {
    if (!age || !height || !weight) {
      toast.error(tr("Please fill in all fields"));
      return;
    }
    setSaving(true);
    const kcal = calculateDailyGoal(
      parseFloat(weight), parseFloat(height), parseInt(age), gender, activity, goal
    );
    try {
      await updateProfile.mutateAsync({
        age: parseInt(age),
        gender,
        height_cm: parseFloat(height),
        weight_kg: parseFloat(weight),
        goal,
        activity_level: activity,
        daily_goal_kcal: kcal,
        onboarding_completed: true,
      });
      toast.success(tr("Daily goal set to {{kcal}} kcal!", { kcal }));
      trackEvent("onboarding_complete", { daily_goal_kcal: kcal, goal });
      onComplete();
    } catch {
      toast.error(tr("Failed to save. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const steps = [
    // Step 1: Basic info
    <div key="step1" className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-headline font-bold text-hud-text mb-2"> {tr("Tell us about you")} </h2>
        <p className="text-hud-text-dim text-sm"> {tr("We'll calculate your ideal daily calories")} </p>
      </div>
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Age")} </label>
          <input type="number" value={age} onChange={(e) => setAge(e.target.value)} placeholder="25"
            className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50" />
        </div>
        <div className="space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Gender")} </label>
          <div className="flex gap-3">
            {[{ v: "male", l: "♂ Male" }, { v: "female", l: "♀ Female" }].map((g) => (
              <button key={g.v} onClick={() => setGender(g.v)}
                className={`flex-1 py-3 rounded-2xl font-label text-sm font-bold transition-all ${gender === g.v ? "bg-hud-blue text-white" : "bg-hud-card text-hud-text-dim"}`}>
                {tr(g.l)}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Height (cm)")} </label>
          <input type="number" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="175"
            className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50" />
        </div>
        <div className="space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Weight (kg)")} </label>
          <input type="number" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="70"
            className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50" />
        </div>
      </div>
    </div>,
    // Step 2: Goal
    <div key="step2" className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-headline font-bold text-hud-text mb-2"> {tr("What's your goal?")} </h2>
        <p className="text-hud-text-dim text-sm"> {tr("This adjusts your daily calorie target")} </p>
      </div>
      <div className="space-y-3">
        {[
          { v: "lose", icon: "🔥", l: "Lose weight", d: "-500 kcal from maintenance" },
          { v: "maintain", icon: "⚖️", l: "Maintain", d: "Stay at current weight" },
          { v: "gain", icon: "💪", l: "Gain muscle", d: "+300 kcal for building" },
        ].map((g) => (
          <button key={g.v} onClick={() => setGoal(g.v)}
            className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all ${goal === g.v ? "bg-hud-blue/20 border-2 border-hud-blue" : "bg-hud-card border-2 border-transparent"}`}>
            <span className="text-2xl">{g.icon}</span>
            <div className="text-left">
              <p className="font-headline font-bold text-hud-text">{tr(g.l)}</p>
              <p className="text-xs text-hud-text-dim">{g.d}</p>
            </div>
          </button>
        ))}
      </div>
    </div>,
    // Step 3: Activity
    <div key="step3" className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-headline font-bold text-hud-text mb-2"> {tr("Activity level")} </h2>
        <p className="text-hud-text-dim text-sm"> {tr("How active are you on a typical day?")} </p>
      </div>
      <div className="space-y-3">
        {[
          { v: "sedentary", icon: "🛋️", l: "Sedentary", d: "Desk job, little exercise" },
          { v: "lightly_active", icon: "🚶", l: "Lightly active", d: "Light exercise 1-3 days/week" },
          { v: "very_active", icon: "🏋️", l: "Very active", d: "Hard exercise 5+ days/week" },
        ].map((a) => (
          <button key={a.v} onClick={() => setActivity(a.v)}
            className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all ${activity === a.v ? "bg-hud-orange/20 border-2 border-hud-orange" : "bg-hud-card border-2 border-transparent"}`}>
            <span className="text-2xl">{a.icon}</span>
            <div className="text-left">
              <p className="font-headline font-bold text-hud-text">{tr(a.l)}</p>
              <p className="text-xs text-hud-text-dim">{a.d}</p>
            </div>
          </button>
        ))}
      </div>
      {age && height && weight && (
        <div className="text-center mt-4 p-4 rounded-2xl bg-hud-card">
          <p className="text-hud-text-dim text-xs uppercase font-label tracking-wider mb-1"> {tr("Your daily goal")} </p>
          <p className="text-3xl font-headline font-bold text-gradient-hud">
            {calculateDailyGoal(parseFloat(weight), parseFloat(height), parseInt(age), gender, activity, goal)} kcal
          </p>
        </div>
      )}
    </div>,
  ];

  return (
    <div className="min-h-screen flex flex-col px-6 py-8">
      {/* Progress dots */}
      <div className="flex justify-center gap-2 mb-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`h-2 rounded-full transition-all ${i === step ? "w-8 bg-hud-blue" : "w-2 bg-hud-card-high"}`} />
        ))}
      </div>

      <div className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.2 }}>
            {steps[step]}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="flex gap-3 mt-8">
        {step > 0 && (
          <button onClick={prev} className="flex-1 py-4 rounded-2xl border border-hud-outline/30 text-hud-text-dim font-headline font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95">
            <ChevronLeft className="w-4 h-4" />  {tr("Back")} </button>
        )}
        {step < 2 ? (
          <button onClick={next}
            className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95">
             {tr("Next")} <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button onClick={finish} disabled={saving}
            className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50">
            {saving ? tr("Saving...") : tr("Start Snapping! 📸")}
          </button>
        )}
      </div>
    </div>
  );
};

export default Onboarding;
