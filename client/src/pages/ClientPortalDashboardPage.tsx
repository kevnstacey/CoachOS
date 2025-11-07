import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation } from '@tanstack/react-query';
import { 
  Target, 
  MessageSquare, 
  BookOpen, 
  TrendingUp,
  Flame,
  Sparkles,
  Moon,
  Sun,
  Dumbbell,
  Heart,
  Briefcase,
} from 'lucide-react';
import { useState } from 'react';
import ProgressRing from '@/components/ProgressRing';
import GoalCard from '@/components/GoalCard';
import ClientResourcesSection from '@/components/ClientResourcesSection';
import ClientExercisesSection from '@/components/ClientExercisesSection';
import CheckInForm from '@/components/CheckInForm';
import CheckInHistory from '@/components/CheckInHistory';
import AIChatPanel from '@/components/AIChatPanel';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

export default function ClientPortalDashboardPage() {
  const [darkMode, setDarkMode] = useState(false);
  const [activeView, setActiveView] = useState<'dashboard' | 'goals' | 'messages' | 'resources' | 'exercises' | 'checkin' | 'ai-chat'>('dashboard');
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: goals = [] } = useQuery<any[]>({
    queryKey: ['/api/goals'],
    enabled: !!user,
  });

  const { data: checkIns = [] } = useQuery<any[]>({
    queryKey: ['/api/check-ins'],
    enabled: !!user,
  });

  const becomeCoachMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/become-coach', { 
      businessName: 'My Coaching Business',
      specialization: 'Life Coaching'
    }),
    onSuccess: () => {
      toast({
        title: "Success!",
        description: "You are now a coach. Refreshing...",
      });
      setTimeout(() => window.location.reload(), 1000);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to become a coach. Please try again.",
        variant: "destructive",
      });
    },
  });

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
  };

  const completedGoals = goals.filter(g => g.completed).length;
  const totalGoals = goals.length;
  const goalProgress = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

  const recentCheckIns = checkIns.slice(0, 30);
  const checkInProgress = Math.round((recentCheckIns.length / 30) * 100);

  const avgMood = recentCheckIns.length > 0
    ? (recentCheckIns.reduce((sum: number, c: any) => sum + c.mood, 0) / recentCheckIns.length).toFixed(1)
    : '0.0';

  const avgFocus = recentCheckIns.length > 0
    ? (recentCheckIns.reduce((sum: number, c: any) => sum + c.focus, 0) / recentCheckIns.length).toFixed(1)
    : '0.0';

  const streakDays = 7;

  const getInitials = (firstName?: string, lastName?: string) => {
    if (!firstName && !lastName) return '?';
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold">My Journey</h1>
          </div>
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={toggleDarkMode}
              data-testid="button-theme-toggle"
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2" data-testid="button-profile">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {getInitials(user?.firstName, user?.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline">{user?.firstName || 'You'}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem data-testid="menu-profile">Profile</DropdownMenuItem>
                <DropdownMenuItem data-testid="menu-settings">Settings</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => becomeCoachMutation.mutate()}
                  disabled={becomeCoachMutation.isPending}
                  data-testid="menu-become-coach"
                >
                  <Briefcase className="h-4 w-4 mr-2" />
                  {becomeCoachMutation.isPending ? "Switching..." : "Become a Coach"}
                </DropdownMenuItem>
                <DropdownMenuItem asChild data-testid="menu-logout">
                  <a href="/api/logout">Log out</a>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <nav className="max-w-7xl mx-auto px-4">
          <div className="flex gap-6 overflow-x-auto">
            <Button 
              variant={activeView === 'dashboard' ? 'default' : 'ghost'} 
              className="shrink-0" 
              data-testid="nav-dashboard"
              onClick={() => setActiveView('dashboard')}
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Dashboard
            </Button>
            <Button 
              variant={activeView === 'goals' ? 'default' : 'ghost'} 
              className="shrink-0" 
              data-testid="nav-goals"
              onClick={() => setActiveView('goals')}
            >
              <Target className="h-4 w-4 mr-2" />
              Goals
            </Button>
            <Button 
              variant={activeView === 'messages' ? 'default' : 'ghost'} 
              className="shrink-0" 
              data-testid="nav-messages"
              onClick={() => setActiveView('messages')}
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              Messages
              {activeView !== 'messages' && <Badge className="ml-2 bg-primary text-primary-foreground">0</Badge>}
            </Button>
            <Button 
              variant={activeView === 'resources' ? 'default' : 'ghost'} 
              className="shrink-0" 
              data-testid="nav-resources"
              onClick={() => setActiveView('resources')}
            >
              <BookOpen className="h-4 w-4 mr-2" />
              Resources
            </Button>
            <Button 
              variant={activeView === 'exercises' ? 'default' : 'ghost'} 
              className="shrink-0" 
              data-testid="nav-exercises"
              onClick={() => setActiveView('exercises')}
            >
              <Dumbbell className="h-4 w-4 mr-2" />
              Exercises
            </Button>
            <Button 
              variant={activeView === 'checkin' ? 'default' : 'ghost'} 
              className="shrink-0" 
              data-testid="nav-checkin"
              onClick={() => setActiveView('checkin')}
            >
              <Heart className="h-4 w-4 mr-2" />
              Check-Ins
            </Button>
            <Button 
              variant={activeView === 'ai-chat' ? 'default' : 'ghost'} 
              className="shrink-0" 
              data-testid="nav-ai-chat"
              onClick={() => setActiveView('ai-chat')}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              AI Chat
            </Button>
          </div>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {activeView === 'resources' ? (
          <ClientResourcesSection />
        ) : activeView === 'exercises' ? (
          <ClientExercisesSection />
        ) : activeView === 'checkin' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CheckInForm />
            <CheckInHistory />
          </div>
        ) : activeView === 'ai-chat' ? (
          <AIChatPanel />
        ) : activeView === 'goals' ? (
          <div className="text-center py-12">
            <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Full goals view coming soon</p>
          </div>
        ) : activeView === 'messages' ? (
          <div className="text-center py-12">
            <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Messages view coming soon</p>
          </div>
        ) : (
          <>
            <Card className="bg-gradient-to-br from-primary/10 via-background to-accent/10">
          <CardContent className="p-8">
            <div className="flex items-center justify-between flex-wrap gap-6">
              <div>
                <h2 className="text-3xl font-bold mb-2">Welcome back, {user?.firstName || 'there'}! 👋</h2>
                <p className="text-muted-foreground text-lg">
                  You're on a <span className="font-semibold text-foreground">{streakDays}-day check-in streak</span>. Keep it up!
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Flame className="h-8 w-8 text-orange-500" />
                <span className="text-4xl font-bold">{streakDays}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6 flex flex-col items-center">
              <ProgressRing progress={goalProgress} label="Goals" value={`${completedGoals}/${totalGoals}`} size={100} strokeWidth={8} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex flex-col items-center">
              <ProgressRing progress={checkInProgress} label="Check-ins" value={`${recentCheckIns.length}/30`} size={100} strokeWidth={8} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">This Month</p>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Mood Average</span>
                      <span className="font-semibold">{avgMood}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-green-500" style={{ width: `${(parseFloat(avgMood) / 10) * 100}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Focus Average</span>
                      <span className="font-semibold">{avgFocus}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500" style={{ width: `${(parseFloat(avgFocus) / 10) * 100}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="hover-elevate active-elevate-2 cursor-pointer" onClick={() => console.log('Navigate to check-in')}>
            <CardContent className="p-6">
              <div className="text-center">
                <Sparkles className="h-12 w-12 mx-auto mb-3 text-primary" />
                <h3 className="font-semibold mb-2">Daily Check-In</h3>
                <p className="text-sm text-muted-foreground mb-4">Share how you're feeling today</p>
                <Button className="w-full" size="sm" data-testid="button-daily-checkin">Start Check-In</Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle>Active Goals</CardTitle>
            <Button data-testid="button-add-goal">
              <Target className="h-4 w-4 mr-2" />
              New Goal
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {goals.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Target className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No goals yet. Create your first goal to get started!</p>
              </div>
            ) : (
              goals.slice(0, 5).map((goal: any) => (
                <GoalCard 
                  key={goal.id} 
                  id={goal.id}
                  title={goal.title}
                  dueDate={goal.dueDate ? new Date(goal.dueDate).toLocaleDateString() : undefined}
                  priority={goal.priority as 'low' | 'medium' | 'high'}
                  completed={goal.completed}
                />
              ))
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Messages
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No messages yet</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                AI Companion
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Your AI companion is ready to help you reflect, set goals, and navigate challenges.
              </p>
              <Button 
                className="w-full" 
                variant="outline" 
                data-testid="button-open-chat"
                onClick={() => setActiveView('ai-chat')}
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Start Conversation
              </Button>
            </CardContent>
          </Card>
        </div>
      </>
      )}
      </main>
    </div>
  );
}
