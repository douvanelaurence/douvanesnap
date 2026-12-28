import { localizedErrorText } from "@/lib/localizedErrors";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Search, Shield, ShieldOff, Loader2, Crown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import BroadcastPanel from "@/components/BroadcastPanel";
import { searchProfileDirectory } from "@/lib/profileDirectory";

type AppRole = Database["public"]["Enums"]["app_role"];
const ROLES: AppRole[] = ["admin", "moderator", "user"];

const AdminScreen = () => {
  useTranslation();
  const navigate = useNavigate();
  const { isAdmin, isLoading: checkingAdmin } = useIsAdmin();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const { data: profiles = [], isLoading: loadingProfiles } = useQuery({
    queryKey: ["admin-profiles", search],
    enabled: isAdmin,
    queryFn: async () => {
      return searchProfileDirectory({ search: search.trim() || undefined, limit: 50 });
    },
  });

  const { data: roles = [] } = useQuery({
    queryKey: ["admin-all-roles"],
    enabled: isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("user_id, role, id");
      if (error) throw error;
      return data || [];
    },
  });

  const rolesByUser = roles.reduce<Record<string, AppRole[]>>((acc, r) => {
    (acc[r.user_id] ||= []).push(r.role);
    return acc;
  }, {});

  const grant = async (userId: string, role: AppRole) => {
    setBusy(`${userId}:${role}:add`);
    const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
    setBusy(null);
    if (error) return toast.error(localizedErrorText(error.message));
    toast.success(tr("Role {{role}} granted", { role: tr(role) }));
    qc.invalidateQueries({ queryKey: ["admin-all-roles"] });
  };

  const revoke = async (userId: string, role: AppRole) => {
    setBusy(`${userId}:${role}:rm`);
    const { error } = await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role);
    setBusy(null);
    if (error) return toast.error(localizedErrorText(error.message));
    toast.success(tr("Role {{role}} revoked", { role: tr(role) }));
    qc.invalidateQueries({ queryKey: ["admin-all-roles"] });
  };

  if (checkingAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-hud-blue" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen px-6 pt-6 pb-32">
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-hud-card flex items-center justify-center text-hud-text-dim">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-headline font-bold text-hud-text"> {tr("Admin")} </h1>
        </div>
        <div className="p-6 rounded-2xl bg-hud-card text-center">
          <Shield className="w-10 h-10 text-hud-text-dim mx-auto mb-3" />
          <p className="text-hud-text-dim text-sm"> {tr("Accès refusé. Vous n'êtes pas administrateur.")} </p>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} className="min-h-screen px-6 pt-6 pb-32">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-hud-card flex items-center justify-center text-hud-text-dim hover:text-hud-text active:scale-95 transition-all">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-headline font-bold text-hud-text flex items-center gap-2">
          <Crown className="w-5 h-5 text-hud-orange" />  {tr("Admin")} </h1>
      </div>

      <div className="mb-8">
        <BroadcastPanel />
      </div>

      <h2 className="text-base font-headline font-bold text-hud-text flex items-center gap-2 mb-3">
        <Crown className="w-4 h-4 text-hud-orange" />  {tr("Gestion des rôles")} </h2>

      <div className="relative mb-5">
        <Search className="w-4 h-4 text-hud-text-dim absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr("Rechercher par nom...")}
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50"
        />
      </div>

      {loadingProfiles ? (
        <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-hud-blue" /></div>
      ) : profiles.length === 0 ? (
        <p className="text-hud-text-dim text-sm text-center py-10"> {tr("Aucun utilisateur trouvé.")} </p>
      ) : (
        <div className="space-y-3">
          {profiles.map((p) => {
            const userRoles = rolesByUser[p.user_id] || [];
            return (
              <div key={p.user_id} className="p-4 rounded-2xl bg-hud-card space-y-3">
                <div className="flex items-center gap-3">
                  {p.avatar_url ? (
                    <img src={p.avatar_url} alt="" className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-hud-card-high flex items-center justify-center text-hud-blue font-bold text-sm">
                      {(p.display_name || "?").slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-hud-text font-bold text-sm truncate">{p.display_name || tr("Sans nom")}</p>
                    <p className="text-hud-text-dim text-xs truncate">{p.user_id}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ROLES.map((role) => {
                    const has = userRoles.includes(role);
                    const key = `${p.user_id}:${role}:${has ? "rm" : "add"}`;
                    const isBusy = busy === key;
                    return (
                      <button
                        key={role}
                        onClick={() => (has ? revoke(p.user_id, role) : grant(p.user_id, role))}
                        disabled={isBusy}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-label font-bold uppercase tracking-wider transition-all active:scale-95 ${
                          has
                            ? role === "admin"
                              ? "bg-hud-orange text-white"
                              : "bg-hud-blue text-white"
                            : "bg-hud-card-high text-hud-text-dim hover:text-hud-text"
                        }`}
                      >
                        {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : has ? <ShieldOff className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                        {tr(role)}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};

export default AdminScreen;
