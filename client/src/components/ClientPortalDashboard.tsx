import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Target, 
  MessageSquare, 
  BookOpen, 
  TrendingUp,
  Flame,
  Sparkles,
  Moon,
  Sun,
} from 'lucide-react';
import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { type Goal } from '@shared/schema';
import ProgressRing from './ProgressRing';
import GoalCard from './GoalCard';
import GoalFormDialog from './GoalFormDialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

export default function ClientPortalDashboard() {
  const [darkMode, setDarkMode] = useState(false);
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<Goal | undefined>();
  const { toast } = useToast();

  const { data: goals = [], isLoading: goalsLoading } = useQuery<Goal[]>({
    queryKey: ['/api/goals'],
  });

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
  };

  const toggleMutation = useMutation({
    mutationFn: async (goalId: string) => {
      return await apiRequest('POST', `/api/goals/${goalId}/toggle`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/goals'] });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update goal',
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (goalId: string) => {
      return await apiRequest('DELETE', `/api/goals/${goalId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/goals'] });
      toast({
        title: 'Success',
        description: 'Goal deleted successfully',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to delete goal',
        variant: 'destructive',
      });
    },
  });

  const handleEditGoal = (goalId: string) => {
    const goal = goals.find(g => g.id === goalId);
    if (goal) {
      setSelectedGoal(goal);
      setGoalDialogOpen(true);
    }
  };

  const handleDeleteGoal = (goalId: string) => {
    deleteMutation.mutate(goalId);
  };

  const handleToggleGoal = (goalId: string) => {
    toggleMutation.mutate(goalId);
  };

  const handleNewGoal = () => {
    setSelectedGoal(undefined);
    setGoalDialogOpen(true);
  };

  const activeGoals = goals.filter(g => !g.completed);
  const completedGoalsCount = goals.filter(g => g.completed).length;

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
                    <AvatarFallback className="bg-primary text-primary-foreground">SJ</AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline">Sarah</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem data-testid="menu-profile">Profile</DropdownMenuItem>
                <DropdownMenuItem data-testid="menu-settings">Settings</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem data-testid="menu-logout">Log out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <nav className="max-w-7xl mx-auto px-4">
          <div className="flex gap-6 overflow-x-auto">
            <Button variant="ghost" className="shrink-0" data-testid="nav-dashboard">
              <TrendingUp className="h-4 w-4 mr-2" />
              Dashboard
            </Button>
            <Button variant="ghost" className="shrink-0" data-testid="nav-goals">
              <Target className="h-4 w-4 mr-2" />
              Goals
            </Button>
            <Button variant="ghost" className="shrink-0" data-testid="nav-messages">
              <MessageSquare className="h-4 w-4 mr-2" />
              Messages
              <Badge className="ml-2 bg-primary text-primary-foreground">3</Badge>
            </Button>
            <Button variant="ghost" className="shrink-0" data-testid="nav-resources">
              <BookOpen className="h-4 w-4 mr-2" />
              Resources
            </Button>
          </div>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        <Card className="bg-gradient-to-br from-primary/10 via-background to-accent/10">
          <CardContent className="p-8">
            <div className="flex items-center justify-between flex-wrap gap-6">
              <div>
                <h2 className="text-3xl font-bold mb-2">Welcome back, Sarah! 👋</h2>
                <p className="text-muted-foreground text-lg">
                  You're on a <span className="font-semibold text-foreground">7-day check-in streak</span>. Keep it up!
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Flame className="h-8 w-8 text-orange-500" />
                <span className="text-4xl font-bold">7</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6 flex flex-col items-center">
              <ProgressRing 
                progress={goals.length > 0 ? Math.round((completedGoalsCount / goals.length) * 100) : 0} 
                label="Goals" 
                value={`${completedGoalsCount}/${goals.length}`} 
                size={100} 
                strokeWidth={8} 
              />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex flex-col items-center">
              <ProgressRing progress={90} label="Check-ins" value="27/30" size={100} strokeWidth={8} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex flex-col items-center">
              <ProgressRing progress={45} label="Exercises" value="9/20" size={100} strokeWidth={8} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">This Week</p>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Mood Average</span>
                      <span className="font-semibold">7.5</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-green-500" style={{ width: '75%' }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Focus Average</span>
                      <span className="font-semibold">6.8</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500" style={{ width: '68%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle>Active Goals</CardTitle>
            <Button onClick={handleNewGoal} data-testid="button-add-goal">
              <Target className="h-4 w-4 mr-2" />
              New Goal
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {goalsLoading ? (
              <p className="text-center text-muted-foreground py-8">Loading goals...</p>
            ) : activeGoals.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No active goals yet. Create your first goal!</p>
            ) : (
              activeGoals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  id={goal.id}
                  title={goal.title}
                  dueDate={goal.dueDate ? new Date(goal.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : undefined}
                  priority={goal.priority as 'low' | 'medium' | 'high' | undefined}
                  completed={goal.completed}
                  onToggle={handleToggleGoal}
                  onEdit={handleEditGoal}
                  onDelete={handleDeleteGoal}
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
                Recent Messages
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3 p-3 rounded-lg hover-elevate cursor-pointer">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary text-primary-foreground">JC</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm">Jane Coach</p>
                    <span className="text-xs text-muted-foreground">2h ago</span>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">Great progress on your meditation goal! Let's discuss...</p>
                </div>
              </div>
              <div className="flex gap-3 p-3 rounded-lg hover-elevate cursor-pointer">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary text-primary-foreground">JC</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm">Jane Coach</p>
                    <span className="text-xs text-muted-foreground">1d ago</span>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">I've added a new resource about mindfulness...</p>
                </div>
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
              <Button className="w-full" variant="outline" data-testid="button-open-chat">
                <MessageSquare className="h-4 w-4 mr-2" />
                Start Conversation
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>

      <GoalFormDialog
        open={goalDialogOpen}
        onOpenChange={setGoalDialogOpen}
        goal={selectedGoal}
      />
    </div>
  );
}
