import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Mic, X, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { NutritionData } from "@/pages/SnapScreen";

interface VoiceModalProps {
  onClose: () => void;
  onResult: (data: NutritionData) => void;
}

const VoiceModal = ({ onClose, onResult }: VoiceModalProps) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const recognitionRef = useRef<any>(null);

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Speech recognition not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      let text = "";
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
      }
      setTranscript(text);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech error:", event.error);
      setIsListening(false);
      if (event.error === "not-allowed") {
        toast.error("Microphone access denied.");
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const analyze = async () => {
    if (!transcript.trim()) {
      toast.error("Please describe your meal first.");
      return;
    }
    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-voice", {
        body: { text: transcript },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      onResult(data);
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to analyze.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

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
        className="bg-hud-card rounded-3xl p-8 w-full max-w-sm flex flex-col items-center gap-6"
      >
        <div className="flex justify-between items-center w-full">
          <h2 className="font-headline text-xl font-bold text-hud-text">Voice Input</h2>
          <button onClick={onClose} className="text-hud-text-dim hover:text-hud-text">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mic button */}
        <div className="relative">
          {isListening && (
            <motion.div
              animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0.1, 0.4] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="absolute inset-0 rounded-full bg-hud-orange"
            />
          )}
          <button
            onClick={isListening ? stopListening : startListening}
            disabled={isAnalyzing}
            className={`relative w-24 h-24 rounded-full flex items-center justify-center transition-all active:scale-95 ${
              isListening
                ? "bg-hud-orange text-white"
                : "bg-hud-card-high text-hud-orange hover:bg-hud-card-high/80"
            }`}
          >
            <Mic className="w-10 h-10" />
          </button>
        </div>

        <p className="text-hud-text-dim text-sm text-center font-body">
          {isListening ? "Listening... describe your meal" : transcript ? `"${transcript}"` : "Tap the mic and describe your meal"}
        </p>

        {transcript && !isListening && (
          <button
            onClick={analyze}
            disabled={isAnalyzing}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95 transition-transform flex items-center justify-center gap-2"
          >
            {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {isAnalyzing ? "Analyzing..." : "Analyze Meal"}
          </button>
        )}
      </motion.div>
    </motion.div>
  );
};

export default VoiceModal;
