import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Mail, Phone } from "lucide-react";

type AuthMode = "email" | "phone";

const Login = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) toast.error(error.message);
    else navigate("/");
  };

  const handlePhoneSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({ phone });
    setLoading(false);
    if (error) toast.error(error.message);
    else { setOtpSent(true); toast.success("OTP sent!"); }
  };

  const handlePhoneVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({ phone, token: otp, type: "sms" });
    setLoading(false);
    if (error) toast.error(error.message);
    else navigate("/");
  };

  const handleGoogleLogin = async () => {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) toast.error("Google sign-in failed");
    else if (!result.redirected) navigate("/");
  };

  const handleAppleLogin = async () => {
    const result = await lovable.auth.signInWithOAuth("apple", { redirect_uri: window.location.origin });
    if (result.error) toast.error("Apple sign-in failed");
    else if (!result.redirected) navigate("/");
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center min-h-screen px-6 pt-16 pb-8 gap-6 bg-mesh-gradient">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-headline font-bold text-gradient-hud">DaveSnap</h1>
        <p className="text-hud-text-dim text-sm">Sign in to track your meals</p>
      </div>

      {/* Social */}
      <div className="w-full max-w-sm space-y-3">
        <button onClick={handleGoogleLogin} className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-hud-card hover:bg-hud-card-high transition-colors text-hud-text text-sm font-medium">
          <svg className="w-5 h-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
          Continue with Google
        </button>
        <button onClick={handleAppleLogin} className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-hud-card hover:bg-hud-card-high transition-colors text-hud-text text-sm font-medium">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>
          Continue with Apple
        </button>
      </div>

      <div className="flex items-center gap-3 w-full max-w-sm">
        <div className="flex-1 h-px bg-hud-outline/30" />
        <span className="text-hud-text-dim text-xs">or</span>
        <div className="flex-1 h-px bg-hud-outline/30" />
      </div>

      {/* Mode toggle */}
      <div className="flex gap-2">
        {(["email", "phone"] as const).map(m => (
          <button key={m} onClick={() => { setMode(m); setOtpSent(false); }}
            className={`flex items-center gap-1 px-4 py-2 rounded-2xl text-sm font-medium transition-all ${mode === m ? "bg-hud-blue text-white" : "bg-hud-card text-hud-text-dim"}`}>
            {m === "email" ? <Mail className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
            {m === "email" ? "Email" : "Phone"}
          </button>
        ))}
      </div>

      {/* Email form */}
      {mode === "email" && (
        <form onSubmit={handleEmailLogin} className="w-full max-w-sm space-y-4">
          <div className="space-y-1.5">
            <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider">Email</label>
            <input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required
              className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50" />
          </div>
          <div className="space-y-1.5">
            <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider">Password</label>
            <input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required
              className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50" />
          </div>
          <button type="submit" disabled={loading} className="w-full py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95 transition-transform">
            {loading ? "Signing in..." : "Sign In"}
          </button>
          <div className="flex justify-between text-xs">
            <Link to="/forgot-password" className="text-hud-blue hover:underline">Forgot password?</Link>
            <Link to="/signup" className="text-hud-blue hover:underline">Create account</Link>
          </div>
        </form>
      )}

      {/* Phone form */}
      {mode === "phone" && !otpSent && (
        <form onSubmit={handlePhoneSendOtp} className="w-full max-w-sm space-y-4">
          <div className="space-y-1.5">
            <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider">Phone number</label>
            <input type="tel" placeholder="+1234567890" value={phone} onChange={e => setPhone(e.target.value)} required
              className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50" />
          </div>
          <button type="submit" disabled={loading} className="w-full py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95 transition-transform">
            {loading ? "Sending..." : "Send OTP"}
          </button>
        </form>
      )}

      {mode === "phone" && otpSent && (
        <form onSubmit={handlePhoneVerifyOtp} className="w-full max-w-sm space-y-4">
          <div className="space-y-1.5">
            <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider">Enter OTP</label>
            <input type="text" placeholder="123456" value={otp} onChange={e => setOtp(e.target.value)} required
              className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50" />
          </div>
          <button type="submit" disabled={loading} className="w-full py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95 transition-transform">
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
          <button type="button" onClick={() => setOtpSent(false)} className="text-hud-text-dim text-xs hover:text-hud-blue transition-colors w-full text-center">
            Change phone number
          </button>
        </form>
      )}
    </motion.div>
  );
};

export default Login;
