import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import CameraScreen from "@/components/CameraScreen";
import LoadingScreen from "@/components/LoadingScreen";
import ResultsScreen from "@/components/ResultsScreen";
import HistoryScreen from "@/components/HistoryScreen";
import ProfileScreen from "@/components/ProfileScreen";
import { useDailyLog } from "@/hooks/useDailyLog";

type Screen = "camera" | "loading" | "results" | "history" | "profile";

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
  const { addMeal } = useDailyLog();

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

      addMeal.mutate({
        food_name: data.food_name,
        calories: data.calories,
        protein_g: data.protein_g,
        carbs_g: data.carbs_g,
        fat_g: data.fat_g,
        confidence: data.confidence,
        notes: data.notes || "",
        image_url: imageData,
      });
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
        {screen === "camera" && (
          <CameraScreen key="camera" onCapture={handleCapture} onOpenHistory={() => setScreen("history")} onOpenProfile={() => setScreen("profile")} />
        )}
        {screen === "loading" && <LoadingScreen key="loading" />}
        {screen === "results" && nutritionData && (
          <ResultsScreen key="results" data={nutritionData} imageUrl={imageUrl} onReset={handleReset} />
        )}
        {screen === "history" && (
          <HistoryScreen key="history" onBack={() => setScreen("camera")} />
        )}
        {screen === "profile" && (
          <ProfileScreen key="profile" onBack={() => setScreen("camera")} />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Index;
