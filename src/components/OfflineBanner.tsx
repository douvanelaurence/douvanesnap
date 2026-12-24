import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { WifiOff } from "lucide-react";

interface Props {
  pendingCount: number;
}

const OfflineBanner = ({ pendingCount }: Props) => {
  useTranslation();
  return (
    <div className="fixed top-0 left-0 right-0 z-[100] bg-hud-orange text-white px-4 py-2 flex items-center justify-center gap-2 text-sm font-label font-bold">
      <WifiOff className="w-4 h-4" />
      <span> {tr("You are offline — meals will sync when reconnected")} </span>
      {pendingCount > 0 && (
        <span className="ml-2 px-2 py-0.5 bg-white/20 rounded-full text-xs">
          {pendingCount}  {tr("pending")} </span>
      )}
    </div>
  );
};

export default OfflineBanner;
