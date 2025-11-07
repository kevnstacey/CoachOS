import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, Target, MessageSquare, TrendingUp, ArrowRight } from 'lucide-react';

interface OverviewStats {
  totalClients: number;
  activeClients: number;
  totalGoals: number;
  activeGoals: number;
  completedGoals: number;
  unreadMessages: number;
}

export function CoachOverview() {
  const { data: clients = [] } = useQuery<any[]>({
    queryKey: ['/api/coach/clients'],
  });

  const { data: goals = [] } = useQuery<any[]>({
    queryKey: ['/api/coach/goals'],
  });

  const { data: conversations = [] } = useQuery<any[]>({
    queryKey: ['/api/coach/conversations'],
  });

  const stats: OverviewStats = {
    totalClients: clients.length,
    activeClients: clients.filter(c => c.status === 'active').length,
    totalGoals: goals.length,
    activeGoals: goals.filter(g => !g.completed).length,
    completedGoals: goals.filter(g => g.completed).length,
    unreadMessages: conversations.reduce((sum: number, conv: any) => sum + conv.unreadCount, 0),
  };

  const quickActions = [
    {
      title: 'Client Roster',
      description: `${stats.activeClients} active clients out of ${stats.totalClients} total`,
      icon: Users,
      link: '#clients',
      color: 'bg-blue-500',
      stats: [
        { label: 'Total', value: stats.totalClients },
        { label: 'Active', value: stats.activeClients },
      ],
    },
    {
      title: 'Goals Management',
      description: `${stats.activeGoals} active goals with ${stats.completedGoals} completed`,
      icon: Target,
      link: '#goals',
      color: 'bg-green-500',
      stats: [
        { label: 'Active', value: stats.activeGoals },
        { label: 'Completed', value: stats.completedGoals },
      ],
    },
    {
      title: 'Messages',
      description: stats.unreadMessages > 0 
        ? `${stats.unreadMessages} unread message${stats.unreadMessages !== 1 ? 's' : ''}`
        : 'All caught up!',
      icon: MessageSquare,
      link: '#messages',
      color: 'bg-purple-500',
      stats: [
        { label: 'Conversations', value: conversations.length },
        { label: 'Unread', value: stats.unreadMessages },
      ],
    },
  ];

  const completionRate = stats.totalGoals > 0 
    ? Math.round((stats.completedGoals / stats.totalGoals) * 100) 
    : 0;

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-6 space-y-6">
        <div>
          <h2 className="text-3xl font-bold" data-testid="heading-dashboard">Dashboard</h2>
          <p className="text-muted-foreground mt-1">Welcome back! Here's your coaching practice overview.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                      View
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
                <CardTitle className="mt-4">{action.title}</CardTitle>
                <CardDescription>{action.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-6">
                  {action.stats.map((stat) => (
                    <div key={stat.label}>
                      <p className="text-2xl font-bold" data-testid={`stat-${action.title.toLowerCase().replace(/ /g, '-')}-${stat.label.toLowerCase()}`}>
                        {stat.value}
                      </p>
                      <p className="text-xs text-muted-foreground">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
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
              <CardDescription>Overall completion rate across all clients</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Completion Rate</span>
                    <span className="text-2xl font-bold" data-testid="text-completion-rate">{completionRate}%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-3">
                    <div 
                      className="bg-primary rounded-full h-3 transition-all"
                      style={{ width: `${completionRate}%` }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Goals</p>
                    <p className="text-xl font-bold" data-testid="text-total-goals">{stats.totalGoals}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Completed</p>
                    <p className="text-xl font-bold" data-testid="text-completed-goals">{stats.completedGoals}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-recent-activity">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks and shortcuts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button 
                variant="outline" 
                className="w-full justify-start gap-2" 
                asChild
                data-testid="button-quick-action-clients"
              >
                <a href="#clients">
                  <Users className="h-4 w-4" />
                  View All Clients
                </a>
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start gap-2" 
                asChild
                data-testid="button-quick-action-goals"
              >
                <a href="#goals">
                  <Target className="h-4 w-4" />
                  Manage Goals
                </a>
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start gap-2" 
                asChild
                data-testid="button-quick-action-messages"
              >
                <a href="#messages">
                  <MessageSquare className="h-4 w-4" />
                  Check Messages
                  {stats.unreadMessages > 0 && (
                    <span className="ml-auto bg-primary text-primary-foreground px-2 py-0.5 rounded-full text-xs">
                      {stats.unreadMessages}
                    </span>
                  )}
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
