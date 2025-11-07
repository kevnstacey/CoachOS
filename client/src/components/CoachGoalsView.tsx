import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Plus, Target, Calendar, User, CheckCircle2, Circle, Clock } from 'lucide-react';
import { format } from 'date-fns';

interface Goal {
  id: string;
  clientId: string;
  title: string;
  description: string | null;
  priority: string | null;
  dueDate: string | null;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ClientWithMetrics {
  id: string;
  userId: string;
  status: string;
  user: {
    firstName: string | null;
    lastName: string | null;
    email: string | null;
  };
}

export function CoachGoalsView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [clientFilter, setClientFilter] = useState<string>('all');

  const { data: goals = [], isLoading: goalsLoading } = useQuery<Goal[]>({
    queryKey: ['/api/goals'],
  });

  const { data: clients = [] } = useQuery<ClientWithMetrics[]>({
    queryKey: ['/api/coach/clients'],
  });

  const filteredGoals = goals.filter(goal => {
    const matchesSearch = goal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         (goal.description?.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'completed' && goal.completed) ||
                         (statusFilter === 'active' && !goal.completed);
    const matchesPriority = priorityFilter === 'all' || goal.priority === priorityFilter;
    const matchesClient = clientFilter === 'all' || goal.clientId === clientFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesClient;
  });

  const getClientName = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    if (!client) return 'Unknown Client';
    const { firstName, lastName } = client.user;
    return `${firstName || ''} ${lastName || ''}`.trim() || client.user.email || 'Unknown Client';
  };

  const getPriorityVariant = (priority: string | null) => {
    switch (priority) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return 'No due date';
    return format(new Date(date), 'MMM d, yyyy');
  };

  if (goalsLoading) {
    return (
      <div className="flex-1 overflow-auto p-6">
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-6 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const activeGoals = goals.filter(g => !g.completed).length;
  const completedGoals = goals.filter(g => g.completed).length;
  const overdueGoals = goals.filter(g => 
    !g.completed && g.dueDate && new Date(g.dueDate) < new Date()
  ).length;

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold" data-testid="heading-goals">Goals Management</h2>
            <p className="text-muted-foreground mt-1">Track and manage client goals</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <div className="text-sm font-medium">Active Goals</div>
              <Circle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="stat-active-goals">{activeGoals}</div>
              <p className="text-xs text-muted-foreground">Currently in progress</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <div className="text-sm font-medium">Completed</div>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="stat-completed-goals">{completedGoals}</div>
              <p className="text-xs text-muted-foreground">Goals achieved</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <div className="text-sm font-medium">Overdue</div>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="stat-overdue-goals">{overdueGoals}</div>
              <p className="text-xs text-muted-foreground">Past due date</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search goals..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-goals"
                />
              </div>

              <Select value={clientFilter} onValueChange={setClientFilter}>
                <SelectTrigger className="w-full md:w-48" data-testid="select-filter-client">
                  <SelectValue placeholder="All Clients" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Clients</SelectItem>
                  {clients.map(client => (
                    <SelectItem key={client.id} value={client.id}>
                      {getClientName(client.id)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-40" data-testid="select-filter-status">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>

              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-full md:w-40" data-testid="select-filter-priority">
                  <SelectValue placeholder="All Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
        </Card>

        {filteredGoals.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Target className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No goals found</h3>
              <p className="text-sm text-muted-foreground text-center">
                {searchQuery || statusFilter !== 'all' || priorityFilter !== 'all' || clientFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Your clients haven\'t created any goals yet'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredGoals.map(goal => {
              const isOverdue = !goal.completed && goal.dueDate && new Date(goal.dueDate) < new Date();
              
              return (
                <Card key={goal.id} data-testid={`card-goal-${goal.id}`} className="hover-elevate">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          {goal.completed ? (
                            <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" data-testid={`icon-completed-${goal.id}`} />
                          ) : (
                            <Circle className="h-5 w-5 text-muted-foreground flex-shrink-0" data-testid={`icon-active-${goal.id}`} />
                          )}
                          <h3 className="font-semibold text-lg truncate" data-testid={`text-goal-title-${goal.id}`}>
                            {goal.title}
                          </h3>
                        </div>

                        {goal.description && (
                          <p className="text-sm text-muted-foreground ml-8 mb-3 line-clamp-2" data-testid={`text-goal-description-${goal.id}`}>
                            {goal.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-3 ml-8">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <User className="h-4 w-4" />
                            <span data-testid={`text-goal-client-${goal.id}`}>{getClientName(goal.clientId)}</span>
                          </div>

                          {goal.dueDate && (
                            <div className={`flex items-center gap-2 text-sm ${isOverdue ? 'text-destructive' : 'text-muted-foreground'}`}>
                              <Calendar className="h-4 w-4" />
                              <span data-testid={`text-goal-due-${goal.id}`}>{formatDate(goal.dueDate)}</span>
                            </div>
                          )}

                          {goal.priority && (
                            <Badge variant={getPriorityVariant(goal.priority)} data-testid={`badge-priority-${goal.id}`}>
                              {goal.priority}
                            </Badge>
                          )}

                          {goal.completed && goal.completedAt && (
                            <Badge variant="outline" data-testid={`badge-completed-${goal.id}`}>
                              Completed {format(new Date(goal.completedAt), 'MMM d')}
                            </Badge>
                          )}

                          {isOverdue && (
                            <Badge variant="destructive" data-testid={`badge-overdue-${goal.id}`}>
                              Overdue
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
