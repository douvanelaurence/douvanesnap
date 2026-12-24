import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { NutritionData } from "@/pages/SnapScreen";
import { trackEvent } from "@/lib/analytics";

interface BarcodeScannerProps {
  onClose: () => void;
  onResult: (data: NutritionData) => void;
}

const BarcodeScanner = ({ onClose, onResult }: BarcodeScannerProps) => {
  useTranslation();
  const scannerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let scanner: any = null;

    const startScanner = async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        scanner = new Html5Qrcode("barcode-reader");
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 150 } },
          async (decodedText: string) => {
            scanner.stop().catch(() => {});
            await lookupBarcode(decodedText);
          },
          () => {} // ignore errors during scanning
        );
      } catch (err) {
        console.error("Scanner error:", err);
        toast.error(tr("Could not start barcode scanner."));
        onClose();
      }
    };

    startScanner();

    return () => {
      scanner?.stop().catch(() => {});
    };
  }, []);

  const lookupBarcode = async (barcode: string) => {
    setIsLoading(true);
    trackEvent("barcode_scanned", { barcode });
    try {
      const resp = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
      const json = await resp.json();

      if (json.status !== 1 || !json.product) {
        toast.error(tr("Product not found. Try another barcode."));
        onClose();
        return;
      }

      const p = json.product;
      const n = p.nutriments || {};
      const result: NutritionData = {
        food_name: p.product_name || "Unknown Product",
        calories: Math.round(n["energy-kcal_100g"] || n["energy-kcal"] || 0),
        protein_g: Math.round(n.proteins_100g || n.proteins || 0),
        carbs_g: Math.round(n.carbohydrates_100g || n.carbohydrates || 0),
        fat_g: Math.round(n.fat_100g || n.fat || 0),
        confidence: "high",
        notes: `Per 100g serving. Barcode: ${barcode}`,
      };

      onResult(result);
      onClose();
    } catch (err) {
      toast.error(tr("Failed to look up product."));
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-black flex flex-col"
    >
      <div className="absolute top-4 left-4 right-4 flex justify-between z-10">
        <button onClick={onClose} className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center">
        {isLoading ? (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-10 h-10 text-hud-blue animate-spin" />
            <p className="text-hud-text-dim text-sm"> {tr("Looking up product...")} </p>
          </div>
        ) : (
          <div ref={containerRef} className="w-full max-w-md">
            <div id="barcode-reader" className="w-full" />
          </div>
        )}
      </div>

      <div className="p-6 text-center">
        <p className="text-hud-text-dim text-sm font-body"> {tr("Point camera at a barcode")} </p>
      </div>
    </motion.div>
  );
};

export default BarcodeScanner;
