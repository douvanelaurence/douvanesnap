import { getLocale } from "@/lib/i18n";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Plus, TrendingUp, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from "recharts";
import { useWeightLogs } from "@/hooks/useWeightLogs";
import { useProfile } from "@/hooks/useProfile";
import { toast } from "sonner";

const bmiCategory = (bmi: number) => {
  if (bmi < 18.5) return { label: "Underweight", color: "#0ea5e9", pct: 15 };
  if (bmi < 25) return { label: "Normal", color: "#22c55e", pct: 40 };
  if (bmi < 30) return { label: "Overweight", color: "#f97316", pct: 65 };
  return { label: "Obese", color: "#ef4444", pct: 90 };
};

const targetWeightFor = (height_cm?: number | null, goal?: string | null) => {
  if (!height_cm) return null;
  const h = height_cm / 100;
  // Target = BMI 22 (mid-normal). Adjust slightly by goal.
  let bmi = 22;
  if (goal === "lose") bmi = 21;
  if (goal === "gain") bmi = 24;
  return Math.round(bmi * h * h * 10) / 10;
};

const WeightTrackerScreen = () => {
  useTranslation();
  const navigate = useNavigate();
  const { logs, addLog, deleteLog } = useWeightLogs();
  const { profile } = useProfile();
  const [open, setOpen] = useState(false);
  const [w, setW] = useState("");
  const [d, setD] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const target = targetWeightFor(profile?.height_cm, profile?.goal);
  const latest = logs.length > 0 ? Number(logs[logs.length - 1].weight_kg) : profile?.weight_kg ?? null;

  const bmi = useMemo(() => {
    if (!latest || !profile?.height_cm) return null;
    const h = profile.height_cm / 100;
    return latest / (h * h);
  }, [latest, profile?.height_cm]);

  const cat = bmi ? bmiCategory(bmi) : null;

  const chartData = logs.map((l) => ({
    date: l.logged_date.slice(5),
    weight: Number(l.weight_kg),
  }));

  const submit = async () => {
    const num = parseFloat(w);
    if (!num || num < 20 || num > 400) {
      toast.error(tr("Poids invalide (20-400 kg)"));
      return;
    }
    setSaving(true);
    const err = await addLog(num, d, note || undefined);
    setSaving(false);
    if (err) {
      toast.error(tr("Erreur d'enregistrement"));
    } else {
      toast.success(tr("Poids enregistré 💪"));
      setOpen(false);
      setW("");
      setNote("");
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen pb-32 bg-background">
      <header className="sticky top-0 z-30 px-4 py-3 bg-card/80 backdrop-blur-xl border-b border-border flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-headline text-base font-bold tracking-tight"> {tr("Weight Tracker")} </h1>
        <button
          onClick={() => setOpen(true)}
          className="p-2 rounded-full bg-gradient-to-br from-hud-blue to-hud-orange text-white shadow-lg active:scale-95"
          aria-label={tr("Add weight")}
        >
          <Plus className="w-5 h-5" />
        </button>
      </header>

      <main className="px-5 pt-6 space-y-6">
        {/* Latest + BMI */}
        <section className="bg-hud-card rounded-2xl p-5 space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-hud-text-dim"> {tr("Current")} </p>
              <p className="font-headline text-4xl font-bold text-hud-text">
                {latest ? `${Number(latest).toFixed(1)}` : "—"}
                <span className="text-base text-hud-text-dim ml-1">kg</span>
              </p>
            </div>
            {target && (
              <div className="text-right">
                <p className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-hud-orange"> {tr("Target")} </p>
                <p className="font-headline text-2xl font-bold text-hud-orange">{target} kg</p>
              </div>
            )}
          </div>

          {bmi && cat && (
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-hud-text-dim"> {tr("BMI")} </span>
                <span className="font-headline text-lg font-bold" style={{ color: cat.color }}>
                  {bmi.toFixed(1)} · {tr(cat.label)}
                </span>
              </div>
              <div className="relative h-3 rounded-full overflow-hidden bg-hud-card-high">
                <div className="absolute inset-0 flex">
                  <div className="flex-[185] bg-hud-blue/40" />
                  <div className="flex-[65] bg-emerald-500/40" />
                  <div className="flex-[50] bg-hud-orange/40" />
                  <div className="flex-[100] bg-red-500/40" />
                </div>
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-1 h-5 rounded-full shadow-lg"
                  style={{
                    left: `${Math.min(Math.max(((bmi - 15) / 25) * 100, 2), 98)}%`,
                    background: cat.color,
                    boxShadow: `0 0 10px ${cat.color}`,
                  }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-hud-text-dim font-label uppercase tracking-wider">
                <span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span>
              </div>
            </div>
          )}
        </section>

        {/* Chart */}
        <section className="bg-hud-card rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3 px-1">
            <TrendingUp className="w-4 h-4 text-hud-blue" />
            <h2 className="font-headline text-sm font-bold tracking-wide"> {tr("Evolution")} </h2>
          </div>
          {chartData.length === 0 ? (
            <p className="text-hud-text-dim text-sm text-center py-12"> {tr("No data yet. Tap + to log your weight.")} </p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="weightLine" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#0ea5e9" />
                      <stop offset="100%" stopColor="#38bdf8" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} domain={["dataMin - 2", "dataMax + 2"]} />
                  <Tooltip
                    contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 12, fontSize: 12 }}
                    labelStyle={{ color: "#94a3b8" }}
                  />
                  {target && (
                    <ReferenceLine
                      y={target}
                      stroke="#f97316"
                      strokeDasharray="5 5"
                      label={{ value: `${tr("Target")} ${target}kg`, fill: "#f97316", fontSize: 10, position: "insideTopRight" }}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="weight"
                    stroke="url(#weightLine)"
                    strokeWidth={3}
                    dot={{ fill: "#0ea5e9", r: 4 }}
                    activeDot={{ r: 6, fill: "#0ea5e9" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* History list */}
        <section className="space-y-2">
          <h2 className="font-headline text-sm font-bold tracking-wide px-1"> {tr("History")} </h2>
          {[...logs].reverse().map((l) => (
            <div key={l.id} className="flex items-center justify-between bg-hud-card rounded-xl px-4 py-3">
              <div>
                <p className="font-headline text-base font-bold">{Number(l.weight_kg).toFixed(1)} kg</p>
                <p className="text-xs text-hud-text-dim">{new Date(l.logged_date).toLocaleDateString(getLocale())}{l.note ? ` · ${l.note}` : ""}</p>
              </div>
              <button
                onClick={() => deleteLog(l.id)}
                className="p-2 text-hud-text-dim hover:text-red-400 rounded-full"
                aria-label={tr("Delete")}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </section>
      </main>

      {/* Add modal */}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4" onClick={() => setOpen(false)}>
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-hud-card rounded-3xl p-6 space-y-4 border border-border"
          >
            <h3 className="font-headline text-lg font-bold"> {tr("Log weight")} </h3>
            <div className="space-y-3">
              <div>
                <label className="font-label text-[10px] font-bold uppercase tracking-wider text-hud-text-dim"> {tr("Weight (kg)")} </label>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  value={w}
                  onChange={(e) => setW(e.target.value)}
                  className="w-full mt-1 bg-hud-card-high rounded-xl px-4 py-3 text-lg font-bold outline-none focus:ring-2 ring-hud-blue"
                  placeholder="72.5"
                  autoFocus
                />
              </div>
              <div>
                <label className="font-label text-[10px] font-bold uppercase tracking-wider text-hud-text-dim"> {tr("Date")} </label>
                <input
                  type="date"
                  value={d}
                  onChange={(e) => setD(e.target.value)}
                  className="w-full mt-1 bg-hud-card-high rounded-xl px-4 py-3 outline-none focus:ring-2 ring-hud-blue"
                />
              </div>
              <div>
                <label className="font-label text-[10px] font-bold uppercase tracking-wider text-hud-text-dim"> {tr("Note (optional)")} </label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full mt-1 bg-hud-card-high rounded-xl px-4 py-3 outline-none focus:ring-2 ring-hud-blue"
                  placeholder={tr("Morning, after workout…")}
                />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setOpen(false)} className="flex-1 py-3 rounded-xl bg-hud-card-high font-bold"> {tr("Cancel")} </button>
              <button
                onClick={submit}
                disabled={saving}
                className="flex-1 py-3 rounded-xl bg-gradient-to-br from-hud-blue to-hud-orange text-white font-bold disabled:opacity-50"
              >
                {saving ? tr("Saving…") : tr("Save")}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default WeightTrackerScreen;
