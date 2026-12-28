import { localizedErrorText } from "@/lib/localizedErrors";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Mic, X, Loader2, Square, Keyboard, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { NutritionData } from "@/pages/SnapScreen";
import { trackEvent } from "@/lib/analytics";
import { useLanguage } from "@/contexts/LanguageContext";

interface VoiceModalProps {
  onClose: () => void;
  onResult: (data: NutritionData) => void;
}

type Status = "idle" | "requesting" | "listening" | "detected" | "error";

const LANGS = [
  { code: "fr-FR", label: "🇫🇷 Français" },
  { code: "en-US", label: "🇬🇧 English" },
];

const VoiceModal = ({ onClose, onResult }: VoiceModalProps) => {
  useTranslation();
  const [status, setStatus] = useState<Status>("idle");
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { language, setLanguage, saving: savingLanguage } = useLanguage();
  const lang = language === "en" ? "en-US" : "fr-FR";
  const [errorMsg, setErrorMsg] = useState("");
  const [supported, setSupported] = useState(true);
  const [showFallback, setShowFallback] = useState(false);
  const [manualText, setManualText] = useState("");
  const recognitionRef = useRef<any>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setStatus("idle");
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        try { recognitionRef.current.abort(); } catch {}
      }
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, [language]);

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      setShowFallback(true);
      setErrorMsg("Voice input is not supported on this browser. Please use Chrome or Edge.");
    }
    return () => {
      try { recognitionRef.current?.stop(); } catch {}
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const clearTimer = () => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const startListening = async () => {
    setErrorMsg("");
    setTranscript("");
    setInterim("");
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      setShowFallback(true);
      return;
    }

    setStatus("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Stop probe stream — recognition opens its own
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      setStatus("error");
      setErrorMsg("Microphone access denied. Please allow microphone in your browser settings.");
      return;
    }

    const recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = lang;

    recognition.onstart = () => {
      setStatus("listening");
      // 10-second no-speech watchdog
      clearTimer();
      timeoutRef.current = window.setTimeout(() => {
        try { recognition.stop(); } catch {}
        if (!transcript) {
          setStatus("error");
          setErrorMsg("No speech detected. Please try again 🎙️");
        }
      }, 10000);
    };

    recognition.onresult = (event: any) => {
      let finalText = "";
      let interimText = "";
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else interimText += res[0].transcript;
      }
      if (finalText) {
        setTranscript((prev) => (prev ? prev + " " : "") + finalText.trim());
        setStatus("detected");
      }
      setInterim(interimText);
      // Reset watchdog on activity
      clearTimer();
      timeoutRef.current = window.setTimeout(() => {
        try { recognition.stop(); } catch {}
      }, 10000);
    };

    recognition.onerror = (event: any) => {
      clearTimer();
      setStatus("error");
      switch (event.error) {
        case "no-speech":
          setErrorMsg("No speech detected. Please try again 🎙️");
          break;
        case "audio-capture":
          setErrorMsg("Microphone not found. Check your device settings.");
          break;
        case "not-allowed":
        case "service-not-allowed":
          setErrorMsg("Microphone blocked. Go to browser settings and allow microphone.");
          break;
        case "network":
          setErrorMsg("Network error. Check your internet connection.");
          break;
        case "aborted":
          setErrorMsg("");
          setStatus("idle");
          break;
        default:
          setErrorMsg("Something went wrong. Please try again.");
      }
    };

    recognition.onend = () => {
      clearTimer();
      setInterim("");
      setStatus((s) => (s === "listening" || s === "requesting" ? (transcript ? "detected" : "idle") : s));
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setStatus("error");
      setErrorMsg("Could not start voice recognition. Try again.");
    }
  };

  const stopListening = () => {
    try { recognitionRef.current?.stop(); } catch {}
    clearTimer();
  };

  const analyze = async (text?: string) => {
    const finalText = (text ?? transcript).trim();
    if (!finalText) {
      toast.error(tr("Please describe your meal first."));
      return;
    }
    setIsAnalyzing(true);
    trackEvent("voice_used", { lang, source: text ? "manual" : "speech" });
    try {
      const { data, error } = await supabase.functions.invoke("analyze-voice", {
        body: { text: finalText },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      onResult(data);
      onClose();
    } catch (err: any) {
      toast.error(localizedErrorText(err.message, "Failed to analyze."));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const isListening = status === "listening" || status === "requesting";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-hud-card rounded-3xl p-6 w-full max-w-sm flex flex-col gap-5"
      >
        <div className="flex justify-between items-center w-full">
          <h2 className="font-headline text-xl font-bold text-hud-text"> {tr("Voice Input")} </h2>
          <button onClick={onClose} className="text-hud-text-dim hover:text-hud-text">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language selector */}
        {supported && !showFallback && (
          <div className="flex gap-2">
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => setLanguage(l.code === "en-US" ? "en" : "fr")}
                disabled={isListening || savingLanguage}
                className={`flex-1 py-2 rounded-xl text-xs font-label font-bold transition-colors ${
                  lang === l.code ? "bg-hud-blue text-white" : "bg-hud-card-high text-hud-text-dim"
                }`}
              >
                {tr(l.label)}
              </button>
            ))}
          </div>
        )}

        {!showFallback && supported && (
          <>
            {/* Mic / status circle */}
            <div className="flex flex-col items-center gap-3 py-2">
              <div className="relative">
                {status === "listening" && (
                  <motion.div
                    animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0, 0.5] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                    className="absolute inset-0 rounded-full bg-red-500"
                  />
                )}
                <button
                  onClick={isListening ? stopListening : startListening}
                  disabled={isAnalyzing || status === "requesting"}
                  className={`relative w-24 h-24 rounded-full flex items-center justify-center transition-all active:scale-95 ${
                    status === "listening"
                      ? "bg-red-500 text-white"
                      : status === "detected"
                      ? "bg-emerald-500 text-white"
                      : status === "error"
                      ? "bg-hud-orange text-white"
                      : "bg-hud-card-high text-hud-text-dim"
                  }`}
                  aria-label={isListening ? tr("Stop recording") : tr("Start recording")}
                >
                  {status === "detected" ? (
                    <CheckCircle2 className="w-10 h-10" />
                  ) : status === "listening" ? (
                    <Square className="w-9 h-9 fill-white" />
                  ) : (
                    <Mic className="w-10 h-10" />
                  )}
                </button>
              </div>

              <p className="text-xs text-hud-text-dim font-label uppercase tracking-wider">
                {status === "requesting" && "Requesting microphone…"}
                {status === "listening" && "🔴 Recording — speak now"}
                {status === "detected" && "✅ Speech detected"}
                {status === "idle" && "Tap mic to start"}
                {status === "error" && "⚠️ Error"}
              </p>

              {status === "idle" && !transcript && (
                <p className="text-[11px] text-hud-text-dim text-center font-body">
                   {tr("Please allow microphone access when prompted")} </p>
              )}
            </div>

            {/* Live transcript */}
            {(transcript || interim) && (
              <div className="bg-hud-card-low rounded-2xl p-3 min-h-[60px] text-sm font-body text-hud-text">
                <span>{transcript}</span>
                {interim && <span className="text-hud-text-dim italic"> {interim}</span>}
              </div>
            )}

            {/* Error message */}
            {errorMsg && (
              <p className="text-xs text-hud-orange text-center font-body">{tr(errorMsg)}</p>
            )}

            {/* Stop button */}
            {status === "listening" && (
              <button
                onClick={stopListening}
                className="w-full py-3 rounded-2xl bg-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95"
              >
                 {tr("Stop recording")} </button>
            )}

            {/* Analyze */}
            {transcript && status !== "listening" && (
              <button
                onClick={() => analyze()}
                disabled={isAnalyzing}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95 transition-transform flex items-center justify-center gap-2"
              >
                {isAnalyzing && <Loader2 className="w-4 h-4 animate-spin" />}
                {isAnalyzing ? tr("Analyzing…") : tr("Analyze Meal")}
              </button>
            )}

            {/* Toggle fallback */}
            <button
              onClick={() => setShowFallback(true)}
              className="text-xs text-hud-blue font-label hover:underline flex items-center justify-center gap-1"
            >
              <Keyboard className="w-3 h-3" />  {tr("Voice not working? Type your meal instead 👇")} </button>
          </>
        )}

        {/* Text fallback */}
        {showFallback && (
          <div className="flex flex-col gap-3">
            {!supported && errorMsg && (
              <p className="text-xs text-hud-orange text-center font-body">{tr(errorMsg)}</p>
            )}
            <label className="text-[10px] font-bold uppercase tracking-wider text-hud-text-dim font-label">
               {tr("Describe your meal")} </label>
            <textarea
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder={tr("e.g. I ate a bowl of Ndolé with rice")}
              rows={3}
              className="w-full bg-hud-card-low rounded-2xl p-3 text-sm font-body text-hud-text placeholder:text-hud-text-dim focus:outline-none focus:ring-2 focus:ring-hud-blue resize-none"
            />
            <button
              onClick={() => analyze(manualText)}
              disabled={isAnalyzing || !manualText.trim()}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95 transition-transform flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isAnalyzing && <Loader2 className="w-4 h-4 animate-spin" />}
              {isAnalyzing ? tr("Analyzing…") : tr("Analyze Meal")}
            </button>
            {supported && (
              <button
                onClick={() => { setShowFallback(false); setErrorMsg(""); }}
                className="text-xs text-hud-text-dim font-label hover:text-hud-text"
              >
                 {tr("← Back to voice input")} </button>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default VoiceModal;
