import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Search, Plus, Target, Calendar, User, CheckCircle2, Circle, Clock, Edit, Trash2, MoreVertical } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { format } from 'date-fns';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { insertGoalSchema } from '@shared/schema';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface Goal {
  id: string;
  clientId: string;
  title: string;
  description: string | null;
  priority: string | null;
  dueDate: string | null;
  timeframe?: 'today' | 'week' | 'month' | 'unscheduled';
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

const goalFormSchema = z.object({
  clientId: z.string().min(1, 'Please select a client'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  priority: z.string().optional(),
  dueDate: z.string().optional(),
  timeframe: z.enum(['today', 'week', 'month', 'unscheduled']).default('unscheduled'),
});

type GoalFormData = z.infer<typeof goalFormSchema>;

export function CoachGoalsView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [clientFilter, setClientFilter] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const { toast } = useToast();

  const { data: goals = [], isLoading: goalsLoading } = useQuery<Goal[]>({
    queryKey: ['/api/goals'],
  });

  const { data: clients = [] } = useQuery<ClientWithMetrics[]>({
    queryKey: ['/api/coach/clients'],
  });

  const form = useForm<GoalFormData>({
    resolver: zodResolver(goalFormSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'medium',
      dueDate: '',
      timeframe: 'unscheduled',
      clientId: '',
    },
  });

  const createGoalMutation = useMutation({
    mutationFn: async (data: GoalFormData) => {
      const payload = {
        ...data,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      };
      return await apiRequest('POST', '/api/coach/goals', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/goals'] });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/clients'] });
      toast({ title: 'Goal created successfully' });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({ title: 'Failed to create goal', variant: 'destructive' });
    },
  });

  const updateGoalMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<GoalFormData> }) => {
      const payload = {
        ...data,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      };
      return await apiRequest('PATCH', `/api/goals/${id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/goals'] });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/clients'] });
      toast({ title: 'Goal updated successfully' });
      setIsDialogOpen(false);
      setEditingGoal(null);
      form.reset();
    },
    onError: () => {
      toast({ title: 'Failed to update goal', variant: 'destructive' });
    },
  });

  const deleteGoalMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest('DELETE', `/api/goals/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/goals'] });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/clients'] });
      toast({ title: 'Goal deleted successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to delete goal', variant: 'destructive' });
    },
  });

  const toggleGoalMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest('POST', `/api/goals/${id}/toggle`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/goals'] });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/clients'] });
    },
  });

  const handleSubmit = (data: GoalFormData) => {
    if (editingGoal) {
      updateGoalMutation.mutate({ id: editingGoal.id, data });
    } else {
      createGoalMutation.mutate(data);
    }
  };

  const handleEdit = (goal: Goal) => {
    setEditingGoal(goal);
    form.reset({
      title: goal.title,
      description: goal.description || '',
      priority: goal.priority || 'medium',
      dueDate: goal.dueDate ? format(new Date(goal.dueDate), 'yyyy-MM-dd') : '',
      timeframe: goal.timeframe || 'unscheduled',
      clientId: goal.clientId,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (goal: Goal) => {
    if (confirm(`Are you sure you want to delete "${goal.title}"?`)) {
      deleteGoalMutation.mutate(goal.id);
    }
  };

  const handleDialogClose = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      setEditingGoal(null);
      form.reset();
    }
  };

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

  const getPriorityVariant = (priority: string | null): "default" | "destructive" | "secondary" | "outline" => {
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

  const getClientGoals = (clientId: string) => {
    return goals.filter(g => g.clientId === clientId);
  };

  const getClientProgress = (clientId: string) => {
    const clientGoals = getClientGoals(clientId);
    if (clientGoals.length === 0) return 0;
    const completed = clientGoals.filter(g => g.completed).length;
    return Math.round((completed / clientGoals.length) * 100);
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
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-3xl font-bold" data-testid="heading-goals">Goals Management</h2>
            <p className="text-muted-foreground mt-1">Track and manage client goals</p>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-goal">
                <Plus className="h-4 w-4 mr-2" />
                Assign Goal
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl" data-testid="dialog-goal-form">
              <DialogHeader>
                <DialogTitle data-testid="text-dialog-title">
                  {editingGoal ? 'Edit Goal' : 'Assign New Goal'}
                </DialogTitle>
                <DialogDescription>
                  {editingGoal ? 'Update goal details below' : 'Create and assign a goal to a client'}
                </DialogDescription>
              </DialogHeader>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={!!editingGoal}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-goal-client">
                              <SelectValue placeholder="Select a client" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {clients.map(client => (
                              <SelectItem key={client.id} value={client.id} data-testid={`option-client-${client.id}`}>
                                {getClientName(client.id)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Goal Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Improve work-life balance" {...field} data-testid="input-goal-title" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Describe the goal and desired outcomes..." 
                            className="min-h-24"
                            {...field}
                            value={field.value || ''}
                            data-testid="textarea-goal-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Priority</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value || 'medium'}>
                            <FormControl>
                              <SelectTrigger data-testid="select-goal-priority">
                                <SelectValue placeholder="Select priority" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="low" data-testid="option-priority-low">Low</SelectItem>
                              <SelectItem value="medium" data-testid="option-priority-medium">Medium</SelectItem>
                              <SelectItem value="high" data-testid="option-priority-high">High</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="timeframe"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Timeframe</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value || 'unscheduled'}>
                            <FormControl>
                              <SelectTrigger data-testid="select-goal-timeframe">
                                <SelectValue placeholder="Select timeframe" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="today" data-testid="option-timeframe-today">Today</SelectItem>
                              <SelectItem value="week" data-testid="option-timeframe-week">This Week</SelectItem>
                              <SelectItem value="month" data-testid="option-timeframe-month">This Month</SelectItem>
                              <SelectItem value="unscheduled" data-testid="option-timeframe-unscheduled">Unscheduled</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="dueDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Due Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} value={field.value || ''} data-testid="input-goal-due-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleDialogClose(false)}
                      data-testid="button-cancel-goal"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createGoalMutation.isPending || updateGoalMutation.isPending}
                      data-testid="button-submit-goal"
                    >
                      {createGoalMutation.isPending || updateGoalMutation.isPending
                        ? 'Saving...'
                        : editingGoal
                        ? 'Update Goal'
                        : 'Create Goal'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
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
              {goals.length > 0 && (
                <div className="mt-2">
                  <Progress value={(completedGoals / goals.length) * 100} className="h-2" data-testid="progress-completion-rate" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {Math.round((completedGoals / goals.length) * 100)}% completion rate
                  </p>
                </div>
              )}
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
                  <SelectItem value="all" data-testid="option-filter-client-all">All Clients</SelectItem>
                  {clients.map(client => (
                    <SelectItem key={client.id} value={client.id} data-testid={`option-filter-client-${client.id}`}>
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
                  <SelectItem value="all" data-testid="option-filter-status-all">All Status</SelectItem>
                  <SelectItem value="active" data-testid="option-filter-status-active">Active</SelectItem>
                  <SelectItem value="completed" data-testid="option-filter-status-completed">Completed</SelectItem>
                </SelectContent>
              </Select>

              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-full md:w-40" data-testid="select-filter-priority">
                  <SelectValue placeholder="All Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" data-testid="option-filter-priority-all">All Priority</SelectItem>
                  <SelectItem value="high" data-testid="option-filter-priority-high">High</SelectItem>
                  <SelectItem value="medium" data-testid="option-filter-priority-medium">Medium</SelectItem>
                  <SelectItem value="low" data-testid="option-filter-priority-low">Low</SelectItem>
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
                  : 'Click "Assign Goal" to create your first goal'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredGoals.map(goal => {
              const isOverdue = !goal.completed && goal.dueDate && new Date(goal.dueDate) < new Date();
              const clientProgress = getClientProgress(goal.clientId);
              
              return (
                <Card key={goal.id} data-testid={`card-goal-${goal.id}`} className="hover-elevate">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <button
                            onClick={() => toggleGoalMutation.mutate(goal.id)}
                            className="flex-shrink-0"
                            data-testid={`button-toggle-${goal.id}`}
                          >
                            {goal.completed ? (
                              <CheckCircle2 className="h-5 w-5 text-green-600" data-testid={`icon-completed-${goal.id}`} />
                            ) : (
                              <Circle className="h-5 w-5 text-muted-foreground hover-elevate" data-testid={`icon-active-${goal.id}`} />
                            )}
                          </button>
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

                        {clientProgress > 0 && (
                          <div className="ml-8 mt-3">
                            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                              <span>Client progress</span>
                              <span data-testid={`text-client-progress-${goal.id}`}>{clientProgress}%</span>
                            </div>
                            <Progress value={clientProgress} className="h-1.5" data-testid={`progress-client-${goal.id}`} />
                          </div>
                        )}
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" data-testid={`button-menu-${goal.id}`}>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(goal)} data-testid={`menu-edit-${goal.id}`}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => handleDelete(goal)} 
                            className="text-destructive"
                            data-testid={`menu-delete-${goal.id}`}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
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
