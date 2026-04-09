import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import CameraScreen from "@/components/CameraScreen";
import LoadingScreen from "@/components/LoadingScreen";
import ResultsScreen from "@/components/ResultsScreen";

type Screen = "camera" | "loading" | "results";

interface NutritionData {
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  confidence: "high" | "medium" | "low";
  notes: string;
}

const Index = () => {
  const [screen, setScreen] = useState<Screen>("camera");
  const [imageUrl, setImageUrl] = useState("");
  const [nutritionData, setNutritionData] = useState<NutritionData | null>(null);

  const handleCapture = async (imageData: string) => {
    setImageUrl(imageData);
    setScreen("loading");

    try {
      const { data, error } = await supabase.functions.invoke("analyze-food", {
        body: { image: imageData },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setNutritionData(data);
      setScreen("results");
    } catch (err: any) {
      console.error("Analysis failed:", err);
      toast.error(err.message || "Failed to analyze food. Please try again.");
      setScreen("camera");
    }
  };

  const handleReset = () => {
    setScreen("camera");
    setImageUrl("");
    setNutritionData(null);
  };

  return (
    <div className="max-w-md mx-auto">
      <AnimatePresence mode="wait">
        {screen === "camera" && <CameraScreen key="camera" onCapture={handleCapture} />}
        {screen === "loading" && <LoadingScreen key="loading" />}
        {screen === "results" && nutritionData && (
          <ResultsScreen
            key="results"
            data={nutritionData}
            imageUrl={imageUrl}
            onReset={handleReset}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Index;
