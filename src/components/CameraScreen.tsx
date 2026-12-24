import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useRef, useState, useCallback, useEffect } from "react";
import { Camera, SwitchCamera, Upload, X, History, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import DailyLog from "@/components/DailyLog";
import { useAuth } from "@/contexts/AuthContext";

interface CameraScreenProps {
  onCapture: (imageData: string) => void;
  onOpenHistory: () => void;
  onOpenProfile: () => void;
}

const CameraScreen = ({ onCapture, onOpenHistory, onOpenProfile }: CameraScreenProps) => {
  useTranslation();
  const { signOut } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async (facing: "environment" | "user") => {
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setCameraError(false);
    } catch {
      setCameraError(true);
      setCameraActive(false);
    }
  }, [stopCamera]);

  // Attach stream to video element after it mounts
  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraActive]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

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
    onCapture(dataUrl);
  };

  const handleFlip = () => {
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    startCamera(next);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => onCapture(reader.result as string);
    reader.readAsDataURL(file);
  };

  // Live camera view
  if (cameraActive) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black flex flex-col z-50"
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="flex-1 object-cover w-full"
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Top bar */}
        <div className="absolute top-4 left-4 right-4 flex justify-between">
          <Button
            variant="ghost"
            size="icon"
            className="text-white bg-black/40 backdrop-blur-sm rounded-full"
            onClick={() => stopCamera()}
          >
            <X className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-white bg-black/40 backdrop-blur-sm rounded-full"
            onClick={handleFlip}
          >
            <SwitchCamera className="w-5 h-5" />
          </Button>
        </div>

        {/* Capture button */}
        <div className="absolute bottom-8 left-0 right-0 flex justify-center">
          <motion.div whileTap={{ scale: 0.9 }}>
            <button
              onClick={handleCapture}
              className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center"
            >
              <div className="w-16 h-16 rounded-full bg-white" />
            </button>
          </motion.div>
        </div>
      </motion.div>
    );
  }

  // Default landing
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center min-h-screen px-6 pt-16 pb-8 gap-8"
    >
      {/* Top bar */}
      <div className="absolute top-4 left-4 right-4 flex justify-between">
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full text-muted-foreground hover:text-foreground"
            onClick={signOut}
          >
            <LogOut className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full text-muted-foreground hover:text-foreground"
            onClick={onOpenProfile}
          >
            <User className="w-5 h-5" />
          </Button>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full text-muted-foreground hover:text-foreground"
          onClick={onOpenHistory}
        >
          <History className="w-5 h-5" />
        </Button>
      </div>
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-heading font-bold text-gradient-primary">
          DaveSnap
        </h1>
        <p className="text-muted-foreground text-sm">
           {tr("Snap a photo. Get instant calories.")} </p>
      </div>

      <div className="flex flex-col items-center gap-4">
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }}>
          <Button
            variant="snap"
            size="lg"
            className="w-32 h-32 rounded-full text-xl"
            onClick={() => startCamera(facingMode)}
          >
            <Camera className="!w-10 !h-10" />
          </Button>
        </motion.div>

        {cameraError && (
          <p className="text-destructive text-xs text-center max-w-[250px]">
             {tr("Camera access denied. Use the upload button instead.")} </p>
        )}

        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-2 text-muted-foreground text-xs hover:text-primary transition-colors"
        >
          <Upload className="w-4 h-4" />
           {tr("Or upload from gallery")} </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <DailyLog />
    </motion.div>
  );
};

export default CameraScreen;
