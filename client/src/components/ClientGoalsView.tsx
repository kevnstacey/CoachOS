import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Search, Target, Calendar, CheckCircle2, Circle, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface Goal {
  id: string;
  clientId: string;
  title: string;
  description: string | null;
  priority: string | null;
  progress: number;
  dueDate: string | null;
  timeframe?: 'today' | 'week' | 'month' | 'unscheduled';
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface GoalCardProps {
  goal: Goal;
  editingGoalId: string | null;
  tempProgress: number;
  getPriorityColor: (priority: string | null) => string;
  startEditingProgress: (goal: Goal) => void;
  setTempProgress: (value: number) => void;
  saveProgress: (goalId: string) => void;
  cancelEditing: () => void;
  updateProgressMutation: any;
}

function GoalCard({
  goal,
  editingGoalId,
  tempProgress,
  getPriorityColor,
  startEditingProgress,
  setTempProgress,
  saveProgress,
  cancelEditing,
  updateProgressMutation,
}: GoalCardProps) {
  return (
    <Card className="hover-elevate transition-all" data-testid={`card-goal-${goal.id}`}>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {goal.completed ? (
                <CheckCircle2 className="h-5 w-5 text-green-500" data-testid={`icon-completed-${goal.id}`} />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground" data-testid={`icon-active-${goal.id}`} />
              )}
              <CardTitle className="text-xl" data-testid={`title-goal-${goal.id}`}>
                {goal.title}
              </CardTitle>
            </div>
            {goal.description && (
              <CardDescription className="mt-2" data-testid={`description-goal-${goal.id}`}>
                {goal.description}
              </CardDescription>
            )}
          </div>
          <div className="flex gap-2">
            {goal.priority && (
              <Badge variant="outline" className={getPriorityColor(goal.priority)} data-testid={`badge-priority-${goal.id}`}>
                {goal.priority}
              </Badge>
            )}
            {goal.completed && (
              <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20" data-testid={`badge-completed-${goal.id}`}>
                Completed
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {goal.dueDate && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span data-testid={`due-date-${goal.id}`}>
              Due: {format(new Date(goal.dueDate), 'MMM dd, yyyy')}
            </span>
          </div>
        )}
        
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              <span>Progress</span>
            </div>
            <span className="font-semibold" data-testid={`progress-value-${goal.id}`}>
              {editingGoalId === goal.id ? tempProgress : goal.progress}%
            </span>
          </div>
          {editingGoalId === goal.id ? (
            <div className="space-y-4">
              <Slider
                value={[tempProgress]}
                onValueChange={([value]) => setTempProgress(value)}
                max={100}
                step={5}
                className="cursor-pointer"
                data-testid={`slider-progress-${goal.id}`}
              />
              <div className="flex gap-2">
                <Button
                  onClick={() => saveProgress(goal.id)}
                  disabled={updateProgressMutation.isPending}
                  size="sm"
                  data-testid={`button-save-progress-${goal.id}`}
                >
                  {updateProgressMutation.isPending ? 'Saving...' : 'Save Progress'}
                </Button>
                <Button
                  onClick={cancelEditing}
                  variant="outline"
                  size="sm"
                  data-testid={`button-cancel-progress-${goal.id}`}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <>
              <Progress value={goal.progress} className="h-2" />
              {!goal.completed && (
                <Button
                  onClick={() => startEditingProgress(goal)}
                  variant="outline"
                  size="sm"
                  className="w-full"
                  data-testid={`button-update-progress-${goal.id}`}
                >
                  Update Progress
                </Button>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function ClientGoalsView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [tempProgress, setTempProgress] = useState<number>(0);
  const { toast } = useToast();

  const { data: goals = [], isLoading } = useQuery<Goal[]>({
    queryKey: ['/api/client/goals'],
  });

  const updateProgressMutation = useMutation({
    mutationFn: async ({ goalId, progress }: { goalId: string; progress: number }) => {
      return await apiRequest('PATCH', `/api/goals/${goalId}/progress`, { progress });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client/goals'] });
      queryClient.invalidateQueries({ queryKey: ['/api/client/overview'] });
      toast({ title: 'Progress updated successfully' });
      setEditingGoalId(null);
    },
    onError: () => {
      toast({ title: 'Failed to update progress', variant: 'destructive' });
    },
  });

  const filteredGoals = goals.filter(goal => {
    const matchesSearch = goal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (goal.description && goal.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'active' && !goal.completed) ||
      (statusFilter === 'completed' && goal.completed);
    const matchesPriority = priorityFilter === 'all' || goal.priority === priorityFilter;
    
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const goalsByTimeframe = {
    today: filteredGoals.filter(g => (g.timeframe || 'unscheduled') === 'today'),
    week: filteredGoals.filter(g => (g.timeframe || 'unscheduled') === 'week'),
    month: filteredGoals.filter(g => (g.timeframe || 'unscheduled') === 'month'),
    unscheduled: filteredGoals.filter(g => (g.timeframe || 'unscheduled') === 'unscheduled'),
  };

  const activeGoals = goals.filter(g => !g.completed);
  const completedGoals = goals.filter(g => g.completed);
  const completionRate = goals.length > 0 
    ? Math.round((completedGoals.length / goals.length) * 100) 
    : 0;

  const getPriorityColor = (priority: string | null) => {
    switch (priority) {
      case 'high':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'medium':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'low':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const startEditingProgress = (goal: Goal) => {
    setEditingGoalId(goal.id);
    setTempProgress(goal.progress);
  };

  const saveProgress = (goalId: string) => {
    updateProgressMutation.mutate({ goalId, progress: tempProgress });
  };

  const cancelEditing = () => {
    setEditingGoalId(null);
    setTempProgress(0);
  };

  if (isLoading) {
    return (
      <div className="flex-1 overflow-auto p-6">
        <div className="space-y-6">
          <div className="h-8 w-48 bg-muted animate-pulse rounded" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />
            ))}
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-muted animate-pulse rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-6 space-y-6">
        <div>
          <h2 className="text-3xl font-bold" data-testid="heading-goals">My Goals</h2>
          <p className="text-muted-foreground mt-1">Track and update your progress toward your goals.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card data-testid="card-stat-total-goals">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Goals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold" data-testid="stat-total-goals">{goals.length}</div>
            </CardContent>
          </Card>
          <Card data-testid="card-stat-active-goals">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Goals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-500" data-testid="stat-active-goals">{activeGoals.length}</div>
            </CardContent>
          </Card>
          <Card data-testid="card-stat-completion-rate">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Completion Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-500" data-testid="stat-completion-rate">{completionRate}%</div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search goals..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-goals"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-status-filter">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-priority-filter">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {filteredGoals.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground" data-testid="text-no-goals">
                {goals.length === 0 
                  ? "No goals assigned yet. Your coach will create goals for you."
                  : "No goals match your search criteria."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {goalsByTimeframe.today.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xl font-semibold flex items-center gap-2" data-testid="heading-today">
                  <Calendar className="h-5 w-5" />
                  Today
                </h3>
                <div className="space-y-4">
                  {goalsByTimeframe.today.map((goal) => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      editingGoalId={editingGoalId}
                      tempProgress={tempProgress}
                      getPriorityColor={getPriorityColor}
                      startEditingProgress={startEditingProgress}
                      setTempProgress={setTempProgress}
                      saveProgress={saveProgress}
                      cancelEditing={cancelEditing}
                      updateProgressMutation={updateProgressMutation}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {goalsByTimeframe.week.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xl font-semibold flex items-center gap-2" data-testid="heading-week">
                  <Calendar className="h-5 w-5" />
                  This Week
                </h3>
                <div className="space-y-4">
                  {goalsByTimeframe.week.map((goal) => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      editingGoalId={editingGoalId}
                      tempProgress={tempProgress}
                      getPriorityColor={getPriorityColor}
                      startEditingProgress={startEditingProgress}
                      setTempProgress={setTempProgress}
                      saveProgress={saveProgress}
                      cancelEditing={cancelEditing}
                      updateProgressMutation={updateProgressMutation}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {goalsByTimeframe.month.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xl font-semibold flex items-center gap-2" data-testid="heading-month">
                  <Calendar className="h-5 w-5" />
                  This Month
                </h3>
                <div className="space-y-4">
                  {goalsByTimeframe.month.map((goal) => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      editingGoalId={editingGoalId}
                      tempProgress={tempProgress}
                      getPriorityColor={getPriorityColor}
                      startEditingProgress={startEditingProgress}
                      setTempProgress={setTempProgress}
                      saveProgress={saveProgress}
                      cancelEditing={cancelEditing}
                      updateProgressMutation={updateProgressMutation}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {goalsByTimeframe.unscheduled.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xl font-semibold flex items-center gap-2" data-testid="heading-unscheduled">
                  <Target className="h-5 w-5" />
                  Unscheduled
                </h3>
                <div className="space-y-4">
                  {goalsByTimeframe.unscheduled.map((goal) => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      editingGoalId={editingGoalId}
                      tempProgress={tempProgress}
                      getPriorityColor={getPriorityColor}
                      startEditingProgress={startEditingProgress}
                      setTempProgress={setTempProgress}
                      saveProgress={saveProgress}
                      cancelEditing={cancelEditing}
                      updateProgressMutation={updateProgressMutation}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
