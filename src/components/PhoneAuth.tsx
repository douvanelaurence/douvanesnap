import { localizedErrorText } from "@/lib/localizedErrors";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Search, ArrowLeft } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import {
  ALL_COUNTRIES,
  PRIORITY_COUNTRIES,
  OTHER_COUNTRIES,
  detectCountry,
  type Country,
} from "@/data/countries";

const RESEND_SECONDS = 60;

const PhoneAuth = () => {
  useTranslation();
  const navigate = useNavigate();
  const [country, setCountry] = useState<Country>(() => detectCountry());
  const [localNumber, setLocalNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [countdown, setCountdown] = useState(0);

  // Countdown timer for resend
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [countdown]);

  const fullPhone = useMemo(() => {
    const digits = localNumber.replace(/\D/g, "").replace(/^0+/, "");
    return `${country.dial}${digits}`;
  }, [country, localNumber]);

  const filtered = useMemo(() => {
    if (!query.trim()) return null;
    const q = query.toLowerCase();
    return ALL_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dial.includes(q) ||
        c.code.toLowerCase().includes(q),
    );
  }, [query]);

  const sendOtp = async () => {
    const digits = localNumber.replace(/\D/g, "").replace(/^0+/, "");
    if (digits.length < 6) {
      toast.error(tr("Enter a valid phone number"));
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      phone: fullPhone,
      options: { channel: "sms" },
    });
    setLoading(false);
    if (error) {
      toast.error(localizedErrorText(error.message));
      return;
    }
    setStep("otp");
    setOtp("");
    setCountdown(RESEND_SECONDS);
    toast.success(tr("Code sent to {{phone}}", { phone: fullPhone }));
  };

  const verifyOtp = async (token: string) => {
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      phone: fullPhone,
      token,
      type: "sms",
    });
    setLoading(false);
    if (error) {
      toast.error(localizedErrorText(error.message));
      setOtp("");
      return;
    }
    // Persist phone to the user's profile
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("profiles")
        .update({ phone: fullPhone })
        .eq("user_id", user.id);
    }
    navigate("/");
  };

  // Auto-submit when 6 digits are entered
  useEffect(() => {
    if (otp.length === 6 && !loading) verifyOtp(otp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const renderCountryRow = (c: Country) => (
    <button
      key={c.code}
      type="button"
      onClick={() => {
        setCountry(c);
        setPickerOpen(false);
        setQuery("");
      }}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm transition-colors hover:bg-hud-card-high ${
        c.code === country.code ? "bg-hud-card-high" : ""
      }`}
    >
      <span className="text-xl leading-none">{c.flag}</span>
      <span className="flex-1 text-hud-text truncate">{c.name}</span>
      <span className="text-hud-text-dim font-mono">{c.dial}</span>
    </button>
  );

  return (
    <div className="w-full max-w-sm">
      <AnimatePresence mode="wait">
        {step === "phone" ? (
          <motion.div
            key="phone"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider">
                 {tr("Phone number")} </label>
              <div className="flex gap-2">
                <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="flex items-center gap-1.5 py-3 px-3 rounded-2xl bg-hud-card-high text-hud-text text-sm shrink-0"
                    >
                      <span className="text-xl leading-none">{country.flag}</span>
                      <span className="font-mono">{country.dial}</span>
                      <ChevronDown className="w-4 h-4 text-hud-text-dim" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="start"
                    className="w-72 p-2 bg-hud-card border-hud-outline/40 max-h-80 overflow-y-auto"
                  >
                    <div className="flex items-center gap-2 px-2 py-1.5 mb-1 rounded-xl bg-hud-card-high sticky top-0">
                      <Search className="w-4 h-4 text-hud-text-dim shrink-0" />
                      <input
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={tr("Search country")}
                        className="bg-transparent text-sm text-hud-text outline-none w-full placeholder:text-hud-text-dim/60"
                      />
                    </div>
                    {filtered ? (
                      filtered.length ? (
                        filtered.map(renderCountryRow)
                      ) : (
                        <p className="text-hud-text-dim text-sm text-center py-4">
                           {tr("No match")} </p>
                      )
                    ) : (
                      <>
                        <p className="px-3 py-1 text-[10px] uppercase tracking-wider text-hud-text-dim/70">
                           {tr("Popular")} </p>
                        {PRIORITY_COUNTRIES.map(renderCountryRow)}
                        <p className="px-3 py-1 mt-1 text-[10px] uppercase tracking-wider text-hud-text-dim/70">
                           {tr("All countries")} </p>
                        {OTHER_COUNTRIES.map(renderCountryRow)}
                      </>
                    )}
                  </PopoverContent>
                </Popover>
                <input
                  type="tel"
                  inputMode="numeric"
                  placeholder="6 12 34 56 78"
                  value={localNumber}
                  onChange={(e) => setLocalNumber(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendOtp()}
                  className="flex-1 min-w-0 py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={sendOtp}
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95 transition-transform disabled:opacity-60"
            >
              {loading ? tr("Sending...") : tr("Send code")}
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="otp"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            className="space-y-5"
          >
            <button
              type="button"
              onClick={() => setStep("phone")}
              className="flex items-center gap-1 text-hud-text-dim text-xs hover:text-hud-blue transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />  {tr("Change number")} </button>
            <div className="text-center space-y-1">
              <p className="text-hud-text text-sm"> {tr("Enter the 6-digit code sent to")} </p>
              <p className="text-hud-blue font-mono font-semibold">{fullPhone}</p>
            </div>
            <div className="flex justify-center">
              <InputOTP maxLength={6} value={otp} onChange={setOtp} disabled={loading}>
                <InputOTPGroup className="gap-2">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot
                      key={i}
                      index={i}
                      className="h-12 w-11 rounded-xl border-hud-outline/50 bg-hud-card-high text-hud-text text-lg first:rounded-l-xl last:rounded-r-xl border-l"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            <div className="text-center">
              {countdown > 0 ? (
                <p className="text-hud-text-dim text-xs">
                   {tr("Resend code in")} {" "}
                  <span className="text-hud-text font-mono">{countdown} {tr("s")} </span>
                </p>
              ) : (
                <button
                  type="button"
                  onClick={sendOtp}
                  disabled={loading}
                  className="text-hud-blue text-xs font-medium hover:underline"
                >
                   {tr("Resend code")} </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PhoneAuth;
