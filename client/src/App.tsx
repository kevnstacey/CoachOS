import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import Landing from "@/pages/Landing";
import CoachDashboardPage from "@/pages/CoachDashboardPage";
import ClientPortalDashboardPage from "@/pages/ClientPortalDashboardPage";
import AcceptInvitationPage from "@/pages/AcceptInvitationPage";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading, isCoach, isClient } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-12 w-12 rounded-lg bg-primary/10 animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/accept-invitation" component={AcceptInvitationPage} />
      {!isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : isCoach ? (
        <Route path="/" component={CoachDashboardPage} />
      ) : isClient ? (
        <Route path="/" component={ClientPortalDashboardPage} />
      ) : (
        <Route path="/" component={Landing} />
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
