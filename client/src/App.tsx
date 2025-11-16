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

  if (!isAuthenticated) {
    return (
      <Switch>
        <Route path="/accept-invitation/:code?" component={AcceptInvitationPage} />
        <Route path="/" component={Landing} />
        <Route component={NotFound} />
      </Switch>
    );
  }

  if (isCoach) {
    return (
      <Switch>
        <Route path="/accept-invitation/:code?" component={AcceptInvitationPage} />
        <Route path="/coach/:section" component={CoachDashboardPage} />
        <Route path="/coach" component={CoachDashboardPage} />
        <Route path="/" component={CoachDashboardPage} />
        <Route component={NotFound} />
      </Switch>
    );
  }

  if (isClient) {
    return (
      <Switch>
        <Route path="/accept-invitation/:code?" component={AcceptInvitationPage} />
        <Route path="/client/:section" component={ClientPortalDashboardPage} />
        <Route path="/client" component={ClientPortalDashboardPage} />
        <Route path="/" component={ClientPortalDashboardPage} />
        <Route component={NotFound} />
      </Switch>
    );
  }

  return (
    <Switch>
      <Route path="/accept-invitation/:code?" component={AcceptInvitationPage} />
      <Route path="/" component={Landing} />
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
