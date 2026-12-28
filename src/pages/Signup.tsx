import { localizedErrorText } from "@/lib/localizedErrors";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { motion } from "framer-motion";

const Signup = () => {
  useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: fullName },
      },
    });
    setLoading(false);
    if (error) {
      toast.error(localizedErrorText(error.message));
    } else {
      toast.success(tr("Check your email for a verification link!"));
      navigate("/login");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center min-h-screen px-6 pt-16 pb-8 gap-6"
    >
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-heading font-bold text-gradient-primary">DaveSnap</h1>
        <p className="text-muted-foreground text-sm"> {tr("Create your account")} </p>
      </div>

      <form onSubmit={handleSignup} className="w-full max-w-sm space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name"> {tr("Full name")} </Label>
          <Input
            id="name"
            type="text"
            placeholder={tr("Dave")}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email"> {tr("Email")} </Label>
          <Input
            id="email"
            type="email"
            placeholder={tr("you@example.com")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password"> {tr("Password")} </Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </div>
        <Button type="submit" variant="snap" className="w-full rounded-xl" disabled={loading}>
          {loading ? tr("Creating account...") : tr("Sign Up")}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
           {tr("Already have an account?")} {" "}
          <Link to="/login" className="text-primary hover:underline"> {tr("Sign in")} </Link>
        </p>
      </form>
    </motion.div>
  );
};

export default Signup;
