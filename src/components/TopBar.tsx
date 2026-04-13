import { useEffect, useRef, useState } from "react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";

const TopBar = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<{ display_name: string | null; avatar_url: string | null }>({
    display_name: null,
    avatar_url: null,
  });

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => {
        if (data) setProfile(data);
      });
  }, [user]);

  const initials = profile.display_name
    ? profile.display_name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  return (
    <header className="fixed top-0 w-full z-50 bg-gradient-to-b from-hud-surface to-transparent">
      <div className="flex justify-between items-center px-6 py-4 w-full">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/profile")} className="active:scale-95 transition-transform">
            <Avatar className="w-10 h-10 border-2 border-hud-blue">
              {profile.avatar_url && <AvatarImage src={profile.avatar_url} />}
              <AvatarFallback className="bg-hud-card-high text-hud-text text-sm font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
          </button>
          <h1 className="font-headline text-2xl font-bold text-hud-blue tracking-tighter uppercase">
            DaveSnap
          </h1>
        </div>
        <button
          onClick={() => navigate("/profile")}
          className="text-hud-text-dim hover:opacity-80 transition-opacity active:scale-95"
        >
          <Settings className="w-6 h-6" />
        </button>
      </div>
    </header>
  );
};

export default TopBar;
