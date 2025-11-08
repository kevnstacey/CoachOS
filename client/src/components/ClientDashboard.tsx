import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Target, MessageSquare, Heart, Sparkles, TrendingUp, Flame, ArrowRight } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface ClientOverviewData {
  activeGoalsCount: number;
  completedGoalsCount: number;
  totalCheckIns: number;
  checkInStreak: number;
  unreadMessagesCount: number;
}

export function ClientDashboard() {
  const { data, isLoading } = useQuery<ClientOverviewData>({
    queryKey: ['/api/client/overview'],
  });

  if (isLoading) {
    return (
      <div className="flex-1 overflow-auto p-6">
        <div className="space-y-6">
          <div className="h-8 w-48 bg-muted animate-pulse rounded" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-muted animate-pulse rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const overview = data || {
    activeGoalsCount: 0,
    completedGoalsCount: 0,
    totalCheckIns: 0,
    checkInStreak: 0,
    unreadMessagesCount: 0,
  };

  const totalGoals = overview.activeGoalsCount + overview.completedGoalsCount;
  const goalProgress = totalGoals > 0 
    ? Math.round((overview.completedGoalsCount / totalGoals) * 100) 
    : 0;

  const quickActions = [
    {
      title: 'My Goals',
      description: `${overview.activeGoalsCount} active goal${overview.activeGoalsCount !== 1 ? 's' : ''} in progress`,
      icon: Target,
      link: '#goals',
      color: 'bg-blue-500',
      value: overview.activeGoalsCount,
      total: totalGoals,
    },
    {
      title: 'Messages',
      description: overview.unreadMessagesCount > 0 
        ? `${overview.unreadMessagesCount} unread message${overview.unreadMessagesCount !== 1 ? 's' : ''}`
        : 'All caught up!',
      icon: MessageSquare,
      link: '#messages',
      color: 'bg-purple-500',
      value: overview.unreadMessagesCount,
    },
    {
      title: 'AI Companion',
      description: 'Get personalized coaching guidance',
      icon: Sparkles,
      link: '#ai-companion',
      color: 'bg-amber-500',
    },
  ];

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-6 space-y-6">
        <div>
          <h2 className="text-3xl font-bold" data-testid="heading-dashboard">Dashboard</h2>
          <p className="text-muted-foreground mt-1">Track your progress and stay motivated on your journey.</p>
        </div>

        {overview.checkInStreak > 0 && (
          <Card className="bg-gradient-to-br from-orange-500/10 via-background to-background border-orange-500/20" data-testid="card-streak">
            <CardContent className="p-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h3 className="text-2xl font-bold mb-1">
                    {overview.checkInStreak}-day check-in streak!
                  </h3>
                  <p className="text-muted-foreground">
                    You're building great habits. Keep it up!
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Flame className="h-12 w-12 text-orange-500" />
                  <span className="text-5xl font-bold text-orange-500" data-testid="text-streak-count">
                    {overview.checkInStreak}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {quickActions.map((action) => (
            <Card key={action.title} className="hover-elevate transition-all" data-testid={`card-quick-action-${action.title.toLowerCase().replace(/ /g, '-')}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className={`h-12 w-12 rounded-lg ${action.color} flex items-center justify-center`}>
                    <action.icon className="h-6 w-6 text-white" />
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    asChild
                    data-testid={`button-go-to-${action.title.toLowerCase().replace(/ /g, '-')}`}
                  >
                    <a href={action.link} className="gap-2">
                      Open
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
                <CardTitle className="mt-4">{action.title}</CardTitle>
                <CardDescription>{action.description}</CardDescription>
              </CardHeader>
              {action.value !== undefined && (
                <CardContent>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold" data-testid={`stat-${action.title.toLowerCase().replace(/ /g, '-')}`}>
                      {action.value}
                    </span>
                    {action.total !== undefined && (
                      <span className="text-sm text-muted-foreground">/ {action.total}</span>
                    )}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card data-testid="card-goal-progress">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Goal Progress
              </CardTitle>
              <CardDescription>
                {overview.completedGoalsCount} of {totalGoals} goals completed
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Completion Rate</span>
                  <span className="font-semibold" data-testid="text-completion-rate">
                    {goalProgress}%
                  </span>
                </div>
                <Progress value={goalProgress} className="h-3" />
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <p className="text-sm text-muted-foreground">Active</p>
                  <p className="text-2xl font-bold text-blue-500" data-testid="stat-active-goals">
                    {overview.activeGoalsCount}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-green-500" data-testid="stat-completed-goals">
                    {overview.completedGoalsCount}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-check-in-prompt">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5" />
                Daily Check-In
              </CardTitle>
              <CardDescription>
                {overview.totalCheckIns > 0 
                  ? `You've completed ${overview.totalCheckIns} check-in${overview.totalCheckIns !== 1 ? 's' : ''}`
                  : 'Start your first check-in today'
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Regular check-ins help you stay accountable and track your emotional and mental well-being.
              </p>
              <Button 
                className="w-full" 
                asChild
                data-testid="button-start-checkin"
              >
                <a href="#check-ins">
                  <Heart className="h-4 w-4 mr-2" />
                  {overview.totalCheckIns > 0 ? 'Continue Check-Ins' : 'Start First Check-In'}
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
