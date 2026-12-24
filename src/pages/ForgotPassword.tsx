import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

const ForgotPassword = () => {
  useTranslation();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast.error(tr("No account found with this email address."));
    } else {
      setSent(true);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center min-h-screen px-6 pt-16 pb-8 gap-6 bg-mesh-gradient">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-headline font-bold text-gradient-hud">DaveSnap</h1>
        <p className="text-hud-text text-sm font-medium"> {tr("Reset your password")} </p>
        <p className="text-hud-text-dim/60 text-xs"> {tr("Enter your email address and we'll send you a reset link")} </p>
      </div>

      {sent ? (
        <div className="text-center space-y-4 max-w-sm">
          <div className="w-16 h-16 mx-auto rounded-full bg-hud-blue/20 flex items-center justify-center text-2xl">✅</div>
          <p className="text-hud-text text-sm font-medium"> {tr("Reset link sent!")} </p>
          <p className="text-hud-text-dim text-xs"> {tr("Check your email inbox and spam folder for")} <strong className="text-hud-text">{email}</strong></p>
          <Link to="/login" className="inline-flex items-center gap-1 text-hud-blue text-sm hover:underline">
            <ArrowLeft className="w-4 h-4" />  {tr("Back to login")} </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
          <div className="space-y-1.5">
            <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Email")} </label>
            <input
              type="email"
              placeholder={tr("you@example.com")}
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50"
            />
          </div>
          <button type="submit" disabled={loading} className="w-full py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95 transition-transform disabled:opacity-50">
            {loading ? tr("Sending...") : tr("Send Reset Link")}
          </button>
          <Link to="/login" className="flex items-center justify-center gap-1 text-hud-blue text-xs hover:underline">
            <ArrowLeft className="w-3 h-3" />  {tr("Back to login")} </Link>
        </form>
      )}
    </motion.div>
  );
};

export default ForgotPassword;
