import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Camera, Loader2, LogOut } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const ProfileScreen = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          setDisplayName(data.display_name || "");
          setAvatarUrl(data.avatar_url || "");
        }
        setLoading(false);
      });
  }, [user]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const ext = file.name.split(".").pop();
    const path = `${user.id}/avatar.${ext}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    if (error) { toast.error("Failed to upload avatar"); return; }
    const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path);
    setAvatarUrl(`${urlData.publicUrl}?t=${Date.now()}`);
    toast.success("Avatar uploaded");
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName, avatar_url: avatarUrl.split("?")[0] })
      .eq("user_id", user.id);
    setSaving(false);
    if (error) { toast.error("Failed to save profile"); }
    else { toast.success("Profile saved"); navigate(-1); }
  };

  const initials = displayName ? displayName.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) : "?";

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-hud-blue" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      className="min-h-screen px-6 pt-6 pb-32"
    >
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-hud-card flex items-center justify-center text-hud-text-dim hover:text-hud-text active:scale-95 transition-all">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-headline font-bold text-hud-text">Profile & Goals</h1>
      </div>

      <div className="flex flex-col items-center gap-6">
        {/* Avatar */}
        <div className="relative">
          <Avatar className="w-28 h-28 border-4 border-hud-blue/20">
            {avatarUrl && <AvatarImage src={avatarUrl} alt="Avatar" />}
            <AvatarFallback className="text-2xl font-bold bg-hud-card-high text-hud-blue">
              {initials}
            </AvatarFallback>
          </Avatar>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-hud-blue text-white flex items-center justify-center shadow-md active:scale-95"
          >
            <Camera className="w-4 h-4" />
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
        </div>

        {/* Email (read-only) */}
        <div className="w-full space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider">Email</label>
          <div className="w-full py-3 px-4 rounded-2xl bg-hud-card text-hud-text-dim text-sm">{user?.email || ""}</div>
        </div>

        {/* Display name */}
        <div className="w-full space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider">Display Name</label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name"
            className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50"
          />
        </div>

        {/* Save */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95 transition-transform flex items-center justify-center gap-2 mt-4"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          Save Changes
        </button>

        {/* Logout */}
        <button
          onClick={signOut}
          className="w-full py-4 rounded-2xl border border-hud-outline/30 text-hud-text-dim font-label text-sm uppercase tracking-wider hover:bg-hud-card transition-colors active:scale-95 flex items-center justify-center gap-2 mt-2"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </motion.div>
  );
};

export default ProfileScreen;
