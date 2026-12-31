import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { initOneSignal, syncOneSignalUser } from "@/lib/onesignal";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { useProfile } from "@/hooks/useProfile";
import { useTheme } from "@/hooks/useTheme";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import { useNotifications } from "@/hooks/useNotifications";
import SnapScreen from "./pages/SnapScreen";
import LocalFoodsScreen from "./pages/LocalFoodsScreen";
import DaveBotScreen from "./pages/DaveBotScreen";
import ChatListScreen from "./pages/ChatListScreen";
import ConversationScreen from "./pages/ConversationScreen";
import NewChatScreen from "./pages/NewChatScreen";
import DashboardScreen from "./pages/DashboardScreen";
import StreakScreen from "./pages/StreakScreen";
import WeeklyReportScreen from "./pages/WeeklyReportScreen";
import HistoryScreen from "@/components/HistoryScreen";
import ProfileScreen from "@/components/ProfileScreen";
import LoadingScreen from "@/components/LoadingScreen";
import ResultsScreen from "@/components/ResultsScreen";
import Onboarding from "@/components/Onboarding";
import OfflineBanner from "@/components/OfflineBanner";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import BottomNav from "@/components/BottomNav";
import InstallPrompt from "@/components/InstallPrompt";
import SplashScreen from "@/components/SplashScreen";
import Tutorial from "@/components/Tutorial";
import AdminScreen from "./pages/AdminScreen";
import WeightTrackerScreen from "./pages/WeightTrackerScreen";
import NutritionistScreen from "./pages/NutritionistScreen";
import BudgetMealsScreen from "./pages/BudgetMealsScreen";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
};

const OnboardingGate = ({ children }: { children: React.ReactNode }) => {
  const { profile, isLoading } = useProfile();
  if (isLoading) return null;
  if (profile && !profile.onboarding_completed) {
    return <Navigate to="/onboarding" replace />;
  }
  return <>{children}</>;
};

const OnboardingPage = () => {
  const { profile, isLoading } = useProfile();
  const navigate = (window as any).__navigate;
  
  if (isLoading) return null;
  if (profile?.onboarding_completed) {
    return <Navigate to="/" replace />;
  }
  return <Onboarding onComplete={() => window.location.href = "/"} />;
};

const AppContent = () => {
  // Initialize theme + global notification scheduler
  useTheme();
  useNotifications();
  const { isOnline, pendingCount } = useOfflineSync();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => { void initOneSignal(); }, []);
  useEffect(() => {
    if (!authLoading) void syncOneSignalUser(user?.id ?? null);
  }, [user?.id, authLoading]);

  return (
    <>
      {!isOnline && <OfflineBanner pendingCount={pendingCount} />}
      <Routes>
        <Route path="/" element={<ProtectedRoute><OnboardingGate><SnapScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/local-foods" element={<ProtectedRoute><OnboardingGate><LocalFoodsScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/budget-meals" element={<ProtectedRoute><OnboardingGate><BudgetMealsScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/davebot" element={<ProtectedRoute><OnboardingGate><DaveBotScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/chat" element={<ProtectedRoute><OnboardingGate><ChatListScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/chat/new" element={<ProtectedRoute><OnboardingGate><NewChatScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/chat/:id" element={<ProtectedRoute><OnboardingGate><ConversationScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><OnboardingGate><DashboardScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><OnboardingGate><HistoryScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/streak" element={<ProtectedRoute><OnboardingGate><StreakScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfileScreen /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute><AdminScreen /></ProtectedRoute>} />
        <Route path="/weight" element={<ProtectedRoute><OnboardingGate><WeightTrackerScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/nutritionist" element={<ProtectedRoute><OnboardingGate><NutritionistScreen /></OnboardingGate></ProtectedRoute>} />
        <Route path="/loading" element={<ProtectedRoute><LoadingScreen /></ProtectedRoute>} />
        <Route path="/results" element={<ProtectedRoute><ResultsScreen /></ProtectedRoute>} />
        <Route path="/weekly-report" element={<ProtectedRoute><WeeklyReportScreen /></ProtectedRoute>} />
        <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <BottomNav />
      <InstallPrompt />
      <SplashScreen />
      <Tutorial />
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <LanguageProvider><AppContent /></LanguageProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
