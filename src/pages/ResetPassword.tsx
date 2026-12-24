import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";

const getStrength = (pw: string) => {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: "Weak", color: "bg-red-500", pct: 33 };
  if (score <= 2) return { label: "Medium", color: "bg-hud-orange", pct: 66 };
  return { label: "Strong", color: "bg-hud-blue", pct: 100 };
};

const ResetPassword = () => {
  useTranslation();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  const strength = useMemo(() => getStrength(password), [password]);
  const hasLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const passwordsMatch = password === confirm && confirm.length > 0;

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes("type=recovery")) {
      setReady(true);
    } else {
      toast.error(tr("Invalid or expired reset link"));
      navigate("/login");
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordsMatch) {
      toast.error(tr("Passwords do not match"));
      return;
    }
    if (!hasLength || !hasUpper || !hasNumber) {
      toast.error(tr("Password does not meet requirements"));
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast.error(tr("Something went wrong. Please try again."));
    } else {
      toast.success(tr("✅ Password updated successfully!"));
      navigate("/");
    }
  };

  if (!ready) return null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center min-h-screen px-6 pt-16 pb-8 gap-6 bg-mesh-gradient">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-headline font-bold text-gradient-hud">DaveSnap</h1>
        <p className="text-hud-text-dim text-sm"> {tr("Create new password")} </p>
        <p className="text-hud-text-dim/60 text-xs"> {tr("Choose a strong password for your DaveSnap account")} </p>
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        {/* New password */}
        <div className="space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("New password")} </label>
          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="w-full py-3 px-4 pr-12 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50"
            />
            <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-hud-text-dim hover:text-hud-text transition-colors">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Strength indicator */}
        {password.length > 0 && (
          <div className="space-y-2">
            <div className="h-1.5 rounded-full bg-hud-card-high overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-300 ${strength.color}`} style={{ width: `${strength.pct}%` }} />
            </div>
            <p className="text-xs text-hud-text-dim">{tr(strength.label)}</p>
            <ul className="space-y-1 text-xs">
              <li className={hasLength ? "text-hud-blue" : "text-hud-text-dim/50"}> {tr("✓ At least 8 characters")} </li>
              <li className={hasUpper ? "text-hud-blue" : "text-hud-text-dim/50"}> {tr("✓ One uppercase letter")} </li>
              <li className={hasNumber ? "text-hud-blue" : "text-hud-text-dim/50"}> {tr("✓ One number")} </li>
            </ul>
          </div>
        )}

        {/* Confirm password */}
        <div className="space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Confirm password")} </label>
          <div className="relative">
            <input
              type={showConfirm ? "text" : "password"}
              placeholder="••••••••"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              required
              className="w-full py-3 px-4 pr-12 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50"
            />
            <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-4 top-1/2 -translate-y-1/2 text-hud-text-dim hover:text-hud-text transition-colors">
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {confirm.length > 0 && !passwordsMatch && (
            <p className="text-xs text-hud-orange"> {tr("Passwords do not match")} </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !passwordsMatch || !hasLength || !hasUpper || !hasNumber}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95 transition-transform disabled:opacity-50"
        >
          {loading ? tr("Updating...") : tr("Update Password")}
        </button>
      </form>
    </motion.div>
  );
};

export default ResetPassword;
