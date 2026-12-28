import { localizedErrorText } from "@/lib/localizedErrors";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search, Users, Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { searchProfileDirectory } from "@/lib/profileDirectory";

const NewChatScreen = () => {
  useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [groupMode, setGroupMode] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selected, setSelected] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(async () => {
      if (!query.trim()) { setResults([]); return; }
      try {
        setResults(await searchProfileDirectory({ search: query.trim(), exclude: user.id, limit: 15 }));
      } catch {
        setResults([]);
        toast.error(tr("Impossible de rechercher les utilisateurs"));
      }
    }, 250);
    return () => clearTimeout(t);
  }, [query, user?.id]);

  const startDirect = async (profile: any) => {
    if (!user) return;
    setBusy(true);
    try {
      // Find existing direct conv between us
      const { data: mine } = await supabase
        .from("conversation_members")
        .select("conversation_id, conversations!inner(type)")
        .eq("user_id", user.id);
      const mineDirectIds = (mine ?? []).filter((m: any) => m.conversations?.type === "direct").map((m: any) => m.conversation_id);
      if (mineDirectIds.length) {
        const { data: shared } = await supabase
          .from("conversation_members")
          .select("conversation_id")
          .eq("user_id", profile.user_id)
          .in("conversation_id", mineDirectIds)
          .limit(1);
        if (shared?.[0]) { navigate(`/chat/${shared[0].conversation_id}`); return; }
      }

      const { data: conv, error } = await supabase
        .from("conversations").insert({ type: "direct", created_by: user.id }).select().single();
      if (error) throw error;
      await supabase.from("conversation_members").insert([
        { conversation_id: conv.id, user_id: user.id },
        { conversation_id: conv.id, user_id: profile.user_id },
      ]);
      navigate(`/chat/${conv.id}`);
    } catch (e: any) {
      toast.error(localizedErrorText(e.message, "Impossible de créer la discussion"));
    } finally {
      setBusy(false);
    }
  };

  const toggleSelect = (p: any) => {
    setSelected(s => s.some(x => x.user_id === p.user_id) ? s.filter(x => x.user_id !== p.user_id) : [...s, p]);
  };

  const createGroup = async () => {
    if (!user) return;
    if (!groupName.trim() || selected.length < 1) { toast.error(tr("Nom du groupe et au moins 1 membre requis")); return; }
    setBusy(true);
    try {
      const { data: conv, error } = await supabase.from("conversations").insert({
        type: "group", name: groupName.trim(), created_by: user.id,
      }).select().single();
      if (error) throw error;
      await supabase.from("conversation_members").insert([
        { conversation_id: conv.id, user_id: user.id, is_admin: true },
        ...selected.map(s => ({ conversation_id: conv.id, user_id: s.user_id })),
      ]);
      navigate(`/chat/${conv.id}`);
    } catch (e: any) {
      toast.error(localizedErrorText(e.message, "Création échouée"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-xl border-b border-border p-3 flex items-center gap-3">
        <button onClick={() => navigate("/chat")} className="p-2 rounded-full active:scale-95"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="font-heading font-bold flex-1">{groupMode ? tr("Nouveau groupe") : tr("Nouvelle discussion")}</h1>
        <button onClick={() => { setGroupMode(g => !g); setSelected([]); }} className="p-2 rounded-full bg-muted active:scale-95" aria-label={tr("Mode groupe")}>
          {groupMode ? <X className="w-4 h-4" /> : <Users className="w-4 h-4" />}
        </button>
      </header>

      <div className="p-3 space-y-3">
        {groupMode && (
          <input
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder={tr("Nom du groupe")}
            className="w-full bg-input rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        )}

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr("Rechercher un Snapper par nom…")}
            className="w-full bg-input rounded-xl pl-9 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {groupMode && selected.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {selected.map(s => (
              <button key={s.user_id} onClick={() => toggleSelect(s)} className="bg-primary/15 text-primary border border-primary/30 rounded-full px-2.5 py-1 text-xs flex items-center gap-1 shrink-0">
                {s.display_name ?? tr("Snapper")} <X className="w-3 h-3" />
              </button>
            ))}
          </div>
        )}

        <div className="space-y-2">
          {results.map(p => {
            const isSel = selected.some(s => s.user_id === p.user_id);
            return (
              <button
                key={p.user_id}
                onClick={() => groupMode ? toggleSelect(p) : startDirect(p)}
                disabled={busy}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left active:scale-[0.98] ${isSel ? "bg-primary/15 border border-primary/40" : "bg-card"}`}
              >
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center font-bold">
                  {(p.display_name ?? "S").charAt(0).toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="font-heading font-semibold">{p.display_name ?? tr("Snapper")}</p>
                </div>
                {groupMode && isSel && <span className="text-primary text-sm">✓</span>}
              </button>
            );
          })}
          {query && !results.length && (
            <p className="text-center text-sm text-muted-foreground py-6"> {tr("Aucun Snapper trouvé.")} </p>
          )}
        </div>

        {groupMode && (
          <button
            onClick={createGroup}
            disabled={busy || !groupName.trim() || selected.length === 0}
            className="w-full bg-primary text-primary-foreground rounded-2xl py-3 font-heading font-bold flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-40"
          >
            <Plus className="w-4 h-4" />  {tr("Créer le groupe")} </button>
        )}
      </div>
    </div>
  );
};

export default NewChatScreen;
