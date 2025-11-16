import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { format } from 'date-fns';
import { 
  Dumbbell, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Search, 
  PlayCircle,
  FileText,
} from 'lucide-react';

type Exercise = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  videoUrl: string | null;
  attachments: Array<{ fileName: string; fileUrl: string; fileSize?: number; fileType?: string }> | null;
};

type ExerciseAssignment = {
  id: string;
  exerciseId: string;
  assignedAt: Date;
  dueDate: Date | null;
  status: 'assigned' | 'completed';
  completedAt: Date | null;
  notes: string | null;
  exercise: Exercise;
};

export default function ClientExercisesView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'assigned' | 'completed'>('all');
  const { toast } = useToast();

  const { data: assignments = [], isLoading, error } = useQuery<ExerciseAssignment[]>({
    queryKey: ['/api/client/exercises'],
  });

  const completeMutation = useMutation({
    mutationFn: async (assignmentId: string) => {
      return await apiRequest('PATCH', `/api/client/exercises/${assignmentId}/complete`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client/exercises'] });
      toast({ title: 'Success', description: 'Exercise marked as completed' });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const filteredAssignments = assignments.filter(assignment => {
    const matchesSearch = 
      assignment.exercise.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      assignment.exercise.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      assignment.exercise.category?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = 
      statusFilter === 'all' || 
      assignment.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: assignments.length,
    assigned: assignments.filter(a => a.status === 'assigned').length,
    completed: assignments.filter(a => a.status === 'completed').length,
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100';
      case 'advanced': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100';
    }
  };

  const isOverdue = (assignment: ExerciseAssignment) => {
    if (!assignment.dueDate || assignment.status === 'completed') return false;
    return new Date(assignment.dueDate) < new Date();
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-12">
            <p className="text-destructive font-medium mb-2">Failed to load exercises</p>
            <p className="text-sm text-muted-foreground">{(error as Error).message}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card data-testid="card-exercises-total">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Exercises</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-exercises-total">{stats.total}</div>
          </CardContent>
        </Card>

        <Card data-testid="card-exercises-assigned">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-exercises-assigned">{stats.assigned}</div>
          </CardContent>
        </Card>

        <Card data-testid="card-exercises-completed">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-exercises-completed">{stats.completed}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <CardTitle>My Exercises</CardTitle>
              <CardDescription>Track and complete exercises assigned by your coach</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:flex-initial">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search exercises..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-full md:w-64"
                  data-testid="input-search-exercises"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={statusFilter === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter('all')}
                  data-testid="button-filter-all"
                >
                  All
                </Button>
                <Button
                  variant={statusFilter === 'assigned' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter('assigned')}
                  data-testid="button-filter-assigned"
                >
                  In Progress
                </Button>
                <Button
                  variant={statusFilter === 'completed' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter('completed')}
                  data-testid="button-filter-completed"
                >
                  Completed
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredAssignments.length === 0 ? (
            <div className="text-center py-12" data-testid="text-no-exercises">
              <Dumbbell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {searchQuery || statusFilter !== 'all'
                  ? 'No exercises match your filters'
                  : 'No exercises assigned yet'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAssignments.map((assignment) => (
                <Card 
                  key={assignment.id} 
                  className={isOverdue(assignment) ? 'border-destructive' : ''}
                  data-testid={`card-exercise-${assignment.id}`}
                >
                  <CardHeader>
                    <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                      <div className="flex-1">
                        <div className="flex items-start gap-3 mb-2">
                          <Dumbbell className="h-5 w-5 text-primary mt-1" />
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg" data-testid={`text-exercise-title-${assignment.id}`}>
                              {assignment.exercise.title}
                            </h3>
                            {assignment.exercise.description && (
                              <p className="text-sm text-muted-foreground mt-1" data-testid={`text-exercise-description-${assignment.id}`}>
                                {assignment.exercise.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-3">
                          <Badge 
                            className={getDifficultyColor(assignment.exercise.difficulty)}
                            data-testid={`badge-difficulty-${assignment.id}`}
                          >
                            {assignment.exercise.difficulty}
                          </Badge>
                          {assignment.exercise.category && (
                            <Badge variant="outline" data-testid={`badge-category-${assignment.id}`}>
                              {assignment.exercise.category}
                            </Badge>
                          )}
                          <Badge 
                            variant={assignment.status === 'completed' ? 'default' : 'secondary'}
                            data-testid={`badge-status-${assignment.id}`}
                          >
                            {assignment.status === 'completed' ? 'Completed' : 'In Progress'}
                          </Badge>
                          {isOverdue(assignment) && (
                            <Badge variant="destructive" data-testid={`badge-overdue-${assignment.id}`}>
                              Overdue
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 w-full md:w-auto">
                        {assignment.status === 'assigned' && (
                          <Button
                            onClick={() => completeMutation.mutate(assignment.id)}
                            disabled={completeMutation.isPending}
                            className="w-full md:w-auto"
                            data-testid={`button-complete-${assignment.id}`}
                          >
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            Mark Complete
                          </Button>
                        )}
                        {assignment.exercise.videoUrl && (
                          <Button
                            variant="outline"
                            asChild
                            className="w-full md:w-auto"
                            data-testid={`button-video-${assignment.id}`}
                          >
                            <a href={assignment.exercise.videoUrl} target="_blank" rel="noopener noreferrer">
                              <PlayCircle className="h-4 w-4 mr-2" />
                              Watch Video
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Assigned:</span>
                        <span data-testid={`text-assigned-date-${assignment.id}`}>
                          {format(new Date(assignment.assignedAt), 'MMM d, yyyy')}
                        </span>
                      </div>
                      {assignment.dueDate && (
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Due:</span>
                          <span 
                            className={isOverdue(assignment) ? 'text-destructive font-medium' : ''}
                            data-testid={`text-due-date-${assignment.id}`}
                          >
                            {format(new Date(assignment.dueDate), 'MMM d, yyyy')}
                          </span>
                        </div>
                      )}
                      {assignment.completedAt && (
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Completed:</span>
                          <span data-testid={`text-completed-date-${assignment.id}`}>
                            {format(new Date(assignment.completedAt), 'MMM d, yyyy')}
                          </span>
                        </div>
                      )}
                    </div>
                    {assignment.notes && (
                      <div className="flex gap-2 p-3 bg-muted rounded-md">
                        <FileText className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm font-medium mb-1">Coach Notes:</p>
                          <p className="text-sm text-muted-foreground" data-testid={`text-notes-${assignment.id}`}>
                            {assignment.notes}
                          </p>
                        </div>
                      </div>
                    )}
                    {assignment.exercise.attachments && assignment.exercise.attachments.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Exercise Materials:</p>
                        <div className="space-y-1">
                          {assignment.exercise.attachments.map((attachment, idx) => (
                            <a
                              key={idx}
                              href={`/objects/${attachment.fileUrl}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-2 border rounded-md hover:bg-accent text-sm"
                              data-testid={`link-attachment-${assignment.id}-${idx}`}
                            >
                              <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                              <span className="truncate flex-1">{attachment.fileName}</span>
                              {attachment.fileSize && (
                                <span className="text-xs text-muted-foreground">
                                  ({(attachment.fileSize / 1024).toFixed(1)} KB)
                                </span>
                              )}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
