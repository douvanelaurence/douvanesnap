import { localizedErrorText } from "@/lib/localizedErrors";
import { getLocale } from "@/lib/i18n";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Upload, Barcode, Mic, SwitchCamera, ArrowLeft, BookOpen, UtensilsCrossed, FolderOpen, Zap, ZapOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useDailyLog } from "@/hooks/useDailyLog";
import { useProfile } from "@/hooks/useProfile";
import { useStreak } from "@/hooks/useStreak";
import TopBar from "@/components/TopBar";
import VoiceModal from "@/components/VoiceModal";
import BarcodeScanner from "@/components/BarcodeScanner";
import { trackEvent } from "@/lib/analytics";

export type InputMethod = "photo" | "barcode" | "voice" | "recipe" | "menu";

export interface NutritionData {
  food_name: string;
  local_name?: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  confidence: "high" | "medium" | "low";
  notes: string;
  cuisine_type?: "cameroonian" | "african" | "international";
  ingredients?: any[];
  servings?: number;
  calories_per_serving?: number;
  // Menu-specific
  dishes?: any[];
  menu_name?: string;
}

const SnapScreen = () => {
  useTranslation();
  const navigate = useNavigate();
  const { totals, addMeal } = useDailyLog();
  const { profile } = useProfile();
  const { currentStreak } = useStreak();
  const goal = profile?.daily_goal_kcal || 2000;
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraMode, setCameraMode] = useState<InputMethod>("photo");
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [showVoice, setShowVoice] = useState(false);
  const [showBarcode, setShowBarcode] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [zoomRange, setZoomRange] = useState<{ min: number; max: number; step: number } | null>(null);
  const pinchRef = useRef<{ startDist: number; startZoom: number } | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
    setTorchOn(false);
    setTorchSupported(false);
    setZoom(1);
    setZoomRange(null);
    document.dispatchEvent(new CustomEvent("davesnap-camera", { detail: false }));
  }, []);

  const applyZoom = useCallback(async (value: number) => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !zoomRange) return;
    const clamped = Math.min(zoomRange.max, Math.max(zoomRange.min, value));
    try {
      await track.applyConstraints({ advanced: [{ zoom: clamped } as any] });
      setZoom(clamped);
    } catch {
      // ignore
    }
  }, [zoomRange]);

  const toggleTorch = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      const next = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: next } as any] });
      setTorchOn(next);
    } catch {
      toast.error(tr("Flash not available on this device."));
    }
  }, [torchOn]);

  const startCamera = useCallback(async (facing: "environment" | "user", mode: InputMethod = "photo") => {
    stopCamera();
    setCameraMode(mode);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      const caps = (track?.getCapabilities?.() ?? {}) as any;
      setTorchSupported(!!caps.torch && facing === "environment");
      setTorchOn(false);
      if (caps.zoom && typeof caps.zoom.min === "number" && typeof caps.zoom.max === "number" && caps.zoom.max > caps.zoom.min) {
        setZoomRange({ min: caps.zoom.min, max: caps.zoom.max, step: caps.zoom.step || 0.1 });
        setZoom(caps.zoom.min);
      } else {
        setZoomRange(null);
        setZoom(1);
      }
      setCameraActive(true);
      document.dispatchEvent(new CustomEvent("davesnap-camera", { detail: true }));
    } catch {
      toast.error(tr("Camera access denied. Use upload instead."));
    }
  }, [stopCamera]);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraActive]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    stopCamera();
    trackEvent("snap_taken", { mode: cameraMode });
    analyzePhoto(dataUrl, cameraMode);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => analyzePhoto(reader.result as string, "photo");
    reader.readAsDataURL(file);
  };

  const analyzePhoto = async (imageData: string, method: InputMethod) => {
    navigate("/loading", { state: { imageUrl: imageData } });
    try {
      const fnName = method === "recipe" ? "analyze-recipe" : method === "menu" ? "analyze-menu" : "analyze-food";
      const { data, error } = await supabase.functions.invoke(fnName, {
        body: { image: imageData },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      if (method !== "menu") {
        saveMeal(data, imageData, method);
      }
      navigate("/results", { state: { data, imageUrl: imageData, method }, replace: true });
    } catch (err: any) {
      toast.error(localizedErrorText(err.message, "Failed to analyze food."));
      navigate("/", { replace: true });
    }
  };

  const handleBarcodeResult = (data: NutritionData) => {
    saveMeal(data, "", "barcode");
    navigate("/results", { state: { data, imageUrl: "", method: "barcode" as InputMethod } });
  };

  const handleVoiceResult = (data: NutritionData) => {
    saveMeal(data, "", "voice");
    navigate("/results", { state: { data, imageUrl: "", method: "voice" as InputMethod } });
  };

  const saveMeal = (data: NutritionData, imageUrl: string, method: InputMethod) => {
    trackEvent("meal_logged", {
      method,
      food_name: data.food_name,
      calories: data.calories,
      cuisine_type: data.cuisine_type,
    });
    addMeal.mutate({
      food_name: data.food_name,
      calories: data.calories,
      protein_g: data.protein_g,
      carbs_g: data.carbs_g,
      fat_g: data.fat_g,
      confidence: data.confidence,
      notes: data.notes || "",
      image_url: imageUrl,
      input_method: method,
      ingredients: data.ingredients || null,
    });
  };

  // Camera active view
  if (cameraActive) {
    const modeLabels: Record<string, string> = { photo: "Food Photo", recipe: "Recipe Scan", menu: "Menu Scan" };
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 bg-black flex flex-col z-50"
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="flex-1 object-cover w-full touch-none"
          onTouchStart={(e) => {
            if (e.touches.length === 2 && zoomRange) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              pinchRef.current = { startDist: Math.hypot(dx, dy), startZoom: zoom };
            }
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && pinchRef.current && zoomRange) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              const dist = Math.hypot(dx, dy);
              const ratio = dist / pinchRef.current.startDist;
              const range = zoomRange.max - zoomRange.min;
              const next = pinchRef.current.startZoom + (ratio - 1) * range;
              applyZoom(next);
            }
          }}
          onTouchEnd={(e) => { if (e.touches.length < 2) pinchRef.current = null; }}
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Zoom slider (right side, vertical) */}
        {zoomRange && (
          <div className="absolute right-5 top-1/2 -translate-y-1/2 z-[9999] flex flex-col items-center gap-2 bg-black/60 rounded-full px-2 py-4">
            <span className="text-white text-[10px] font-label font-bold">{zoom.toFixed(1)} {tr("×")} </span>
            <input
              type="range"
              min={zoomRange.min}
              max={zoomRange.max}
              step={zoomRange.step}
              value={zoom}
              onChange={(e) => applyZoom(parseFloat(e.target.value))}
              className="h-32 w-1 appearance-none bg-white/30 rounded-full accent-hud-blue"
              style={{ writingMode: "vertical-lr" as any, WebkitAppearance: "slider-vertical" as any }}
            />
            <span className="text-white text-[10px] font-label">{zoomRange.min.toFixed(1)} {tr("×")} </span>
          </div>
        )}

        {/* Top bar: back, label, flip */}
        <div className="absolute top-5 left-5 right-5 flex justify-between items-center z-[9999]">
          <button onClick={stopCamera} className="w-11 h-11 rounded-full bg-black/60 flex items-center justify-center text-white active:scale-90 transition-transform">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="px-3 py-1 rounded-full bg-black/60 text-white text-xs font-label font-bold uppercase tracking-wider">
            {modeLabels[cameraMode] || tr("Photo")}
          </span>
          <button onClick={() => { const next = facingMode === "environment" ? "user" : "environment"; setFacingMode(next); startCamera(next, cameraMode); }} className="w-11 h-11 rounded-full bg-black/60 flex items-center justify-center text-white active:scale-90 transition-transform">
            <SwitchCamera className="w-5 h-5" />
          </button>
        </div>

        {/* Bottom bar: gallery + capture */}
        <div className="absolute bottom-8 left-0 right-0 flex items-center justify-center z-[9999]">
          <button onClick={() => fileInputRef.current?.click()} className="absolute left-6 w-11 h-11 rounded-full bg-black/60 flex items-center justify-center text-white active:scale-90 transition-transform">
            <FolderOpen className="w-5 h-5" />
          </button>
          <button onClick={handleCapture} className="w-[72px] h-[72px] rounded-full border-4 border-white flex items-center justify-center active:scale-90 transition-transform">
            <div className="w-[60px] h-[60px] rounded-full bg-white" />
          </button>
          {torchSupported && (
            <button
              onClick={toggleTorch}
              className={`absolute right-6 w-11 h-11 rounded-full flex items-center justify-center active:scale-90 transition-all ${torchOn ? "bg-hud-orange text-black" : "bg-black/60 text-white"}`}
              aria-label={tr("Toggle flash")}
            >
              {torchOn ? <Zap className="w-5 h-5" /> : <ZapOff className="w-5 h-5" />}
            </button>
          )}
        </div>

        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-h-screen pb-32">
      <TopBar />
      <main className="pt-24 pb-8 px-6 flex flex-col items-center">
        {/* Dashboard stats */}
        <div className="w-full grid grid-cols-2 gap-4 mb-10">
          <div className="bg-hud-card p-5 rounded-2xl flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-hud-text-dim font-label"> {tr("Today's Goal")} </span>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold font-headline text-hud-text">{Math.max(goal - totals.calories, 0).toLocaleString(getLocale())}</span>
              <span className="text-xs text-hud-text-dim font-label"> {tr("kcal left")} </span>
            </div>
            <div className="mt-2 w-full h-1 bg-hud-card-high rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-hud-blue to-hud-orange" style={{ width: `${Math.min((totals.calories / goal) * 100, 100)}%` }} />
            </div>
          </div>
          <div className="bg-hud-card p-5 rounded-2xl flex flex-col gap-1 relative overflow-hidden">
            <div className="absolute -right-4 -top-4 opacity-10">
              <Mic className="w-16 h-16 text-hud-orange" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-hud-text-dim font-label"> {tr("Streak")} </span>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold font-headline text-hud-text">🔥 {currentStreak}</span>
            </div>
            <span className="text-[10px] text-hud-orange font-medium">{currentStreak > 0 ? tr("Keep it burning") : tr("Start today!")}</span>
          </div>
        </div>

        {/* Main SNAP button */}
        <div className="relative group mb-6">
          <div className="absolute inset-0 bg-hud-blue/20 rounded-full blur-2xl animate-pulse-ring" />
          <button
            onClick={() => startCamera(facingMode, "photo")}
            className="relative w-52 h-52 rounded-full bg-hud-card-low border-4 border-hud-blue snap-glow flex flex-col items-center justify-center transition-all duration-300 active:scale-95 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-hud-blue/10 to-transparent opacity-50" />
            <Camera className="w-14 h-14 text-hud-blue mb-2" />
            <span className="text-3xl font-bold font-headline tracking-widest text-hud-text uppercase"> {tr("SNAP")} </span>
          </button>
        </div>

        <p className="text-sm text-hud-text-dim mb-6 font-body"> {tr("Tap to analyze macros")} </p>

        {/* 5 Input methods in grid */}
        <div className="w-full grid grid-cols-3 gap-3 mb-6">
          <button onClick={() => setShowBarcode(true)}
            className="flex flex-col items-center gap-2 px-4 py-4 bg-hud-card rounded-2xl hover:bg-hud-card-high transition-colors active:scale-95">
            <Barcode className="w-6 h-6 text-hud-blue" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-hud-text-dim font-label"> {tr("Barcode")} </span>
          </button>
          <button onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center gap-2 px-4 py-4 bg-hud-card rounded-2xl hover:bg-hud-card-high transition-colors active:scale-95">
            <Upload className="w-6 h-6 text-hud-blue" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-hud-text-dim font-label"> {tr("Upload")} </span>
          </button>
          <button onClick={() => setShowVoice(true)}
            className="flex flex-col items-center gap-2 px-4 py-4 bg-hud-card rounded-2xl hover:bg-hud-card-high transition-colors active:scale-95">
            <Mic className="w-6 h-6 text-hud-orange" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-hud-text-dim font-label"> {tr("Voice")} </span>
          </button>
        </div>

        <div className="w-full grid grid-cols-4 gap-2 mb-8">
          <button onClick={() => startCamera(facingMode, "recipe")}
            className="flex flex-col items-center gap-2 px-2 py-4 bg-hud-card rounded-2xl hover:bg-hud-card-high transition-colors active:scale-95">
            <BookOpen className="w-5 h-5 text-hud-blue" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-hud-text-dim font-label"> {tr("Recipe")} </span>
          </button>
          <button onClick={() => startCamera(facingMode, "menu")}
            className="flex flex-col items-center gap-2 px-2 py-4 bg-hud-card rounded-2xl hover:bg-hud-card-high transition-colors active:scale-95">
            <UtensilsCrossed className="w-5 h-5 text-hud-orange" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-hud-text-dim font-label"> {tr("Menu")} </span>
          </button>
          <button onClick={() => navigate("/local-foods")}
            className="flex flex-col items-center gap-2 px-2 py-4 bg-hud-card rounded-2xl hover:bg-hud-card-high transition-colors active:scale-95">
            <span className="text-2xl leading-none">🇨🇲</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-hud-text-dim font-label"> {tr("Local")} </span>
          </button>
          <button onClick={() => navigate("/budget-meals")}
            className="flex flex-col items-center gap-2 px-2 py-4 bg-hud-card rounded-2xl hover:bg-hud-card-high transition-colors active:scale-95">
            <span className="text-2xl leading-none">💰</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-hud-text-dim font-label"> {tr("Budget")} </span>
          </button>
        </div>

        {/* Macro quick glance */}
        <div className="w-full grid grid-cols-3 gap-3">
          <div className="bg-hud-card-low p-3 rounded-2xl flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-bold uppercase text-hud-text-dim font-label mb-1"> {tr("Protein")} </span>
            <span className="text-sm font-bold font-headline text-hud-blue">{totals.protein.toFixed(0)} {tr("g")} </span>
          </div>
          <div className="bg-hud-card-low p-3 rounded-2xl flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-bold uppercase text-hud-text-dim font-label mb-1"> {tr("Carbs")} </span>
            <span className="text-sm font-bold font-headline text-hud-orange">{totals.carbs.toFixed(0)} {tr("g")} </span>
          </div>
          <div className="bg-hud-card-low p-3 rounded-2xl flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-bold uppercase text-hud-text-dim font-label mb-1"> {tr("Fats")} </span>
            <span className="text-sm font-bold font-headline text-hud-blue-light">{totals.fat.toFixed(0)} {tr("g")} </span>
          </div>
        </div>

        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
      </main>

      <AnimatePresence>
        {showVoice && <VoiceModal onClose={() => setShowVoice(false)} onResult={handleVoiceResult} />}
        {showBarcode && <BarcodeScanner onClose={() => setShowBarcode(false)} onResult={handleBarcodeResult} />}
      </AnimatePresence>
    </motion.div>
  );
};

export default SnapScreen;
