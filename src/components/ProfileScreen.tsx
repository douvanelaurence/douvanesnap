import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Camera, Loader2, LogOut, Download, FileText, Crown } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useProfile } from "@/hooks/useProfile";
import { calculateDailyGoal } from "@/lib/mifflin";
import { exportCSV, exportPDF } from "@/lib/exports";
import ThemeCustomizer from "@/components/ThemeCustomizer";
import NotificationSettings from "@/components/NotificationSettings";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import LanguageSelector from "@/components/LanguageSelector";

const ProfileScreen = () => {
  useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { profile, isLoading: profileLoading, updateProfile } = useProfile();
  const { isAdmin } = useIsAdmin();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("male");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [goal, setGoal] = useState("maintain");
  const [activity, setActivity] = useState("lightly_active");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name || "");
      setAvatarUrl(profile.avatar_url || "");
      setAge(profile.age ? String(profile.age) : "");
      setGender(profile.gender || "male");
      setHeight(profile.height_cm ? String(profile.height_cm) : "");
      setWeight(profile.weight_kg ? String(profile.weight_kg) : "");
      setGoal(profile.goal || "maintain");
      setActivity(profile.activity_level || "lightly_active");
    }
  }, [profile]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const ext = file.name.split(".").pop();
    const path = `${user.id}/avatar.${ext}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    if (error) { toast.error(tr("Failed to upload avatar")); return; }
    const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path);
    setAvatarUrl(`${urlData.publicUrl}?t=${Date.now()}`);
    toast.success(tr("Avatar uploaded"));
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const kcal = age && height && weight
      ? calculateDailyGoal(parseFloat(weight), parseFloat(height), parseInt(age), gender, activity, goal)
      : profile?.daily_goal_kcal || 2000;

    try {
      await updateProfile.mutateAsync({
        display_name: displayName,
        avatar_url: avatarUrl.split("?")[0],
        age: age ? parseInt(age) : null,
        gender,
        height_cm: height ? parseFloat(height) : null,
        weight_kg: weight ? parseFloat(weight) : null,
        goal,
        activity_level: activity,
        daily_goal_kcal: kcal,
      });
      toast.success(tr("Profile saved! Goal: {{kcal}} kcal/day", { kcal }));
    } catch {
      toast.error(tr("Failed to save profile"));
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async (type: "csv" | "pdf") => {
    if (!user) return;
    setExporting(true);
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const { data } = await supabase
        .from("food_logs")
        .select("*")
        .eq("user_id", user.id)
        .gte("created_at", thirtyDaysAgo.toISOString())
        .order("created_at", { ascending: false });

      if (!data || data.length === 0) {
        toast.info(tr("No meals in the last 30 days to export"));
        return;
      }

      const rows = data.map((m: any) => ({
        date: new Date(m.created_at).toISOString().slice(0, 10),
        food_name: m.food_name,
        calories: m.calories,
        protein_g: Number(m.protein_g),
        carbs_g: Number(m.carbs_g),
        fat_g: Number(m.fat_g),
        input_method: m.input_method || "photo",
      }));

      if (type === "csv") exportCSV(rows);
      else exportPDF(rows);
      toast.success(tr("{{format}} exported!", { format: type.toUpperCase() }));
    } catch {
      toast.error(tr("Export failed"));
    } finally {
      setExporting(false);
    }
  };

  const initials = displayName ? displayName.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) : "?";

  if (profileLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-hud-blue" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="min-h-screen px-6 pt-6 pb-32">
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-hud-card flex items-center justify-center text-hud-text-dim hover:text-hud-text active:scale-95 transition-all">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-headline font-bold text-hud-text"> {tr("Profile & Goals")} </h1>
      </div>

      <div className="flex flex-col items-center gap-6">
        {/* Avatar */}
        <div className="relative">
          <Avatar className="w-28 h-28 border-4 border-hud-orange/30">
            {avatarUrl && <AvatarImage src={avatarUrl} alt={tr("Avatar")} />}
            <AvatarFallback className="text-2xl font-bold bg-hud-card-high text-hud-blue">{initials}</AvatarFallback>
          </Avatar>
          <button onClick={() => fileInputRef.current?.click()}
            className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-hud-blue text-white flex items-center justify-center shadow-md active:scale-95">
            <Camera className="w-4 h-4" />
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
        </div>

        {/* Email */}
        <div className="w-full space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Email")} </label>
          <div className="w-full py-3 px-4 rounded-2xl bg-hud-card text-hud-text-dim text-sm">{user?.email || ""}</div>
        </div>

        {/* Display name */}
        <div className="w-full space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Display Name")} </label>
          <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder={tr("Your name")}
            className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50" />
        </div>

        {/* Body stats */}
        <div className="w-full grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Age")} </label>
            <input type="number" value={age} onChange={(e) => setAge(e.target.value)} placeholder="25"
              className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50" />
          </div>
          <div className="space-y-1.5">
            <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Gender")} </label>
            <select value={gender} onChange={(e) => setGender(e.target.value)}
              className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none">
              <option value="male"> {tr("Male")} </option>
              <option value="female"> {tr("Female")} </option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Height (cm)")} </label>
            <input type="number" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="175"
              className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50" />
          </div>
          <div className="space-y-1.5">
            <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Weight (kg)")} </label>
            <input type="number" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="70"
              className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50" />
          </div>
        </div>

        {/* Goal selector */}
        <div className="w-full space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Goal")} </label>
          <div className="flex gap-2">
            {[{ v: "lose", l: "🔥 Lose" }, { v: "maintain", l: "⚖️ Maintain" }, { v: "gain", l: "💪 Gain" }].map((g) => (
              <button key={g.v} onClick={() => setGoal(g.v)}
                className={`flex-1 py-2.5 rounded-2xl font-label text-xs font-bold transition-all ${goal === g.v ? "bg-hud-blue text-white" : "bg-hud-card text-hud-text-dim"}`}>
                {tr(g.l)}
              </button>
            ))}
          </div>
        </div>

        {/* Activity */}
        <div className="w-full space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Activity Level")} </label>
          <select value={activity} onChange={(e) => setActivity(e.target.value)}
            className="w-full py-3 px-4 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none">
            <option value="sedentary"> {tr("Sedentary")} </option>
            <option value="lightly_active"> {tr("Lightly Active")} </option>
            <option value="very_active"> {tr("Very Active")} </option>
          </select>
        </div>

        {/* Calorie preview */}
        {age && height && weight && (
          <div className="w-full p-4 rounded-2xl bg-hud-card text-center">
            <p className="text-xs text-hud-text-dim font-label uppercase tracking-wider mb-1"> {tr("Calculated Daily Goal")} </p>
            <p className="text-2xl font-headline font-bold text-gradient-hud">
              {calculateDailyGoal(parseFloat(weight), parseFloat(height), parseInt(age), gender, activity, goal)} kcal
            </p>
          </div>
        )}

        <section className="w-full space-y-2">
          <h2 className="font-headline font-bold"> {tr("Language")} </h2>
          <p className="text-sm text-hud-text-dim"> {tr("Choose your app language")} </p>
          <LanguageSelector />
        </section>

        {/* Notifications */}
        <div className="w-full">
          <NotificationSettings />
        </div>

        {/* Theme */}
        <div className="w-full">
          <ThemeCustomizer />
        </div>

        {/* Save */}
        <button onClick={handleSave} disabled={saving}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider active:scale-95 transition-transform flex items-center justify-center gap-2 mt-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
           {tr("Save Changes")} </button>

        {/* Export */}
        <div className="w-full space-y-1.5">
          <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Export Data (Last 30 Days)")} </label>
          <div className="flex gap-3">
            <button onClick={() => handleExport("pdf")} disabled={exporting}
              className="flex-1 py-3 rounded-2xl bg-hud-card text-hud-text-dim font-label text-xs font-bold uppercase flex items-center justify-center gap-2 active:scale-95 hover:bg-hud-card-high transition-colors">
              <FileText className="w-4 h-4" />  {tr("PDF Report")} </button>
            <button onClick={() => handleExport("csv")} disabled={exporting}
              className="flex-1 py-3 rounded-2xl bg-hud-card text-hud-text-dim font-label text-xs font-bold uppercase flex items-center justify-center gap-2 active:scale-95 hover:bg-hud-card-high transition-colors">
              <Download className="w-4 h-4" />  {tr("CSV Export")} </button>
          </div>
        </div>

        {/* Admin */}
        {isAdmin && (
          <button onClick={() => navigate("/admin")}
            className="w-full py-4 rounded-2xl bg-hud-card border border-hud-orange/40 text-hud-orange font-label text-sm uppercase tracking-wider hover:bg-hud-card-high transition-colors active:scale-95 flex items-center justify-center gap-2">
            <Crown className="w-4 h-4" />  {tr("Gestion des rôles (Admin)")} </button>
        )}

        {/* Logout */}
        <button onClick={signOut}
          className="w-full py-4 rounded-2xl border border-hud-outline/30 text-hud-text-dim font-label text-sm uppercase tracking-wider hover:bg-hud-card transition-colors active:scale-95 flex items-center justify-center gap-2 mt-2">
          <LogOut className="w-4 h-4" />  {tr("Sign Out")} </button>
      </div>
    </motion.div>
  );
};

export default ProfileScreen;
