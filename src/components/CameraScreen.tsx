import { useRef } from "react";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

interface CameraScreenProps {
  onCapture: (imageData: string) => void;
}

const CameraScreen = ({ onCapture }: CameraScreenProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      onCapture(result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center min-h-screen px-6 gap-8"
    >
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-heading font-bold text-gradient-primary">
          DaveSnap
        </h1>
        <p className="text-muted-foreground text-sm">
          Snap a photo. Get instant calories.
        </p>
      </div>

      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.92 }}
      >
        <Button
          variant="snap"
          size="lg"
          className="w-32 h-32 rounded-full text-xl"
          onClick={() => fileInputRef.current?.click()}
        >
          <Camera className="!w-10 !h-10" />
        </Button>
      </motion.div>

      <p className="text-muted-foreground text-xs">
        Tap to snap or upload a photo
      </p>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />
    </motion.div>
  );
};

export default CameraScreen;
