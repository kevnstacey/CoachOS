import { useState } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import AuthLayout from "@/components/AuthLayout";
import CoachDashboard from "@/components/CoachDashboard";
import ClientPortalDashboard from "@/components/ClientPortalDashboard";
import ChatInterface from "@/components/ChatInterface";
import CheckInForm from "@/components/CheckInForm";
import { Sparkles, Users, User } from "lucide-react";

function ComponentShowcase() {
  const [currentView, setCurrentView] = useState<'selector' | 'auth' | 'coach' | 'client' | 'chat' | 'checkin'>('selector');

  if (currentView === 'auth') {
    return (
      <div>
        <div className="fixed top-4 left-4 z-50">
          <Button onClick={() => setCurrentView('selector')} variant="outline" data-testid="button-back">
            ← Back to Menu
          </Button>
        </div>
        <AuthLayout />
      </div>
    );
  }

  if (currentView === 'coach') {
    return (
      <div>
        <div className="fixed top-4 right-4 z-50">
          <Button onClick={() => setCurrentView('selector')} variant="outline" data-testid="button-back">
            ← Back to Menu
          </Button>
        </div>
        <CoachDashboard />
      </div>
    );
  }

  if (currentView === 'client') {
    return (
      <div>
        <div className="fixed top-20 right-4 z-50">
          <Button onClick={() => setCurrentView('selector')} variant="outline" data-testid="button-back">
            ← Back to Menu
          </Button>
        </div>
        <ClientPortalDashboard />
      </div>
    );
  }

  if (currentView === 'chat') {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          <Button onClick={() => setCurrentView('selector')} variant="outline" data-testid="button-back">
            ← Back to Menu
          </Button>
          <ChatInterface />
        </div>
      </div>
    );
  }

  if (currentView === 'checkin') {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          <Button onClick={() => setCurrentView('selector')} variant="outline" data-testid="button-back">
            ← Back to Menu
          </Button>
          <CheckInForm />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <div className="h-16 w-16 rounded-xl bg-primary flex items-center justify-center">
              <Sparkles className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-2">CoachOS</h1>
          <p className="text-xl text-muted-foreground">AI-Powered Coaching Platform - Design Prototype</p>
          <p className="text-sm text-muted-foreground mt-2">Select a view to explore the interface</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="hover-elevate active-elevate-2 cursor-pointer" onClick={() => setCurrentView('auth')} data-testid="card-view-auth">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Authentication</CardTitle>
              <CardDescription>Login and signup flow with modern design</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" data-testid="button-view-auth">View Authentication</Button>
            </CardContent>
          </Card>

          <Card className="hover-elevate active-elevate-2 cursor-pointer" onClick={() => setCurrentView('coach')} data-testid="card-view-coach">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Coach Dashboard</CardTitle>
              <CardDescription>Full coach interface with client roster and analytics</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" data-testid="button-view-coach">View Coach Dashboard</Button>
            </CardContent>
          </Card>

          <Card className="hover-elevate active-elevate-2 cursor-pointer" onClick={() => setCurrentView('client')} data-testid="card-view-client">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                <User className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Client Portal</CardTitle>
              <CardDescription>Streamlined client dashboard with goals and progress</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" data-testid="button-view-client">View Client Portal</Button>
            </CardContent>
          </Card>

          <Card className="hover-elevate active-elevate-2 cursor-pointer" onClick={() => setCurrentView('chat')} data-testid="card-view-chat">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>AI Companion</CardTitle>
              <CardDescription>Interactive AI chat interface for clients</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" data-testid="button-view-chat">View AI Chat</Button>
            </CardContent>
          </Card>

          <Card className="hover-elevate active-elevate-2 cursor-pointer" onClick={() => setCurrentView('checkin')} data-testid="card-view-checkin">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Daily Check-In</CardTitle>
              <CardDescription>Track mood and focus with interactive sliders</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" data-testid="button-view-checkin">View Check-In Form</Button>
            </CardContent>
          </Card>
        </div>

        <div className="mt-12 text-center">
          <Card className="inline-block">
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground">
                This is a high-fidelity design prototype showcasing the dual-interface system for CoachOS.
                <br />
                All interactions are functional with console logging for demonstration purposes.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <ComponentShowcase />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
