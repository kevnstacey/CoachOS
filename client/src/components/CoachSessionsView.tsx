import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Calendar, Clock, Plus, Edit, Trash2, Check, Sparkles, TrendingUp, Lightbulb, Heart } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import type { StrategySession, InsertStrategySession } from '@shared/schema';
import { insertStrategySessionSchema } from '@shared/schema';

interface Client {
  id: string;
  user: {
    firstName: string | null;
    lastName: string | null;
  };
}

interface SessionAnalysis {
  summary: string;
  keyInsights: string[];
  followUpActions: string[];
  emotionalTone: string;
  progressIndicators: string[];
}

export default function CoachSessionsView() {
  const [selectedSession, setSelectedSession] = useState<StrategySession | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: sessions = [], isLoading } = useQuery<StrategySession[]>({
    queryKey: ['/api/coach/sessions'],
  });

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ['/api/coach/clients'],
  });

  const createMutation = useMutation({
    mutationFn: (data: InsertStrategySession) =>
      apiRequest('POST', '/api/coach/sessions', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/sessions'] });
      setIsCreateDialogOpen(false);
      toast({ title: 'Session created successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to create session', variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: Partial<InsertStrategySession> & { id: string }) =>
      apiRequest('PATCH', `/api/coach/sessions/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/sessions'] });
      setIsEditDialogOpen(false);
      setSelectedSession(null);
      toast({ title: 'Session updated successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to update session', variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest('DELETE', `/api/coach/sessions/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/sessions'] });
      setSelectedSession(null);
      toast({ title: 'Session deleted successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to delete session', variant: 'destructive' });
    },
  });

  const now = new Date();
  const upcomingSessions = sessions.filter(s => new Date(s.scheduledAt) >= now && s.status !== 'completed' && s.status !== 'cancelled');
  const pastSessions = sessions.filter(s => new Date(s.scheduledAt) < now || s.status === 'completed' || s.status === 'cancelled');

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'scheduled': return 'default';
      case 'in_progress': return 'secondary';
      case 'completed': return 'outline';
      case 'cancelled': return 'outline';
      default: return 'default';
    }
  };

  const getClientName = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    if (!client) return 'Unknown Client';
    return `${client.user.firstName || ''} ${client.user.lastName || ''}`.trim() || 'Client';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Strategy Sessions</h2>
          <p className="text-muted-foreground">Manage your coaching sessions</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-session">
              <Plus className="h-4 w-4 mr-2" />
              Schedule Session
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Schedule New Session</DialogTitle>
              <DialogDescription>Create a new strategy session with a client</DialogDescription>
            </DialogHeader>
            <CreateSessionForm
              clients={clients}
              onSubmit={(data) => createMutation.mutate(data)}
              isPending={createMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="pt-6">
                <div className="h-32 bg-muted rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold mb-4">Upcoming Sessions ({upcomingSessions.length})</h3>
            {upcomingSessions.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No upcoming sessions scheduled</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {upcomingSessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    clientName={getClientName(session.clientId)}
                    onView={() => {
                      setSelectedSession(session);
                      setIsEditDialogOpen(true);
                    }}
                    getStatusBadgeVariant={getStatusBadgeVariant}
                  />
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xl font-semibold mb-4">Past Sessions ({pastSessions.length})</h3>
            {pastSessions.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No past sessions</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {pastSessions.slice(0, 10).map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    clientName={getClientName(session.clientId)}
                    onView={() => {
                      setSelectedSession(session);
                      setIsEditDialogOpen(true);
                    }}
                    getStatusBadgeVariant={getStatusBadgeVariant}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open);
        if (!open) setSelectedSession(null);
      }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Session Details</DialogTitle>
            <DialogDescription>
              View and edit session information
            </DialogDescription>
          </DialogHeader>
          {selectedSession && (
            <EditSessionForm
              session={selectedSession}
              clientName={getClientName(selectedSession.clientId)}
              onUpdate={(data) => updateMutation.mutate({ id: selectedSession.id, ...data })}
              onDelete={() => {
                if (confirm('Are you sure you want to delete this session?')) {
                  deleteMutation.mutate(selectedSession.id);
                }
              }}
              isPending={updateMutation.isPending || deleteMutation.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SessionCard({
  session,
  clientName,
  onView,
  getStatusBadgeVariant,
}: {
  session: StrategySession;
  clientName: string;
  onView: () => void;
  getStatusBadgeVariant: (status: string) => any;
}) {
  return (
    <Card
      className="hover-elevate active-elevate-2 cursor-pointer"
      onClick={onView}
      data-testid={`card-session-${session.id}`}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-2">
        <div className="flex-1 min-w-0">
          <CardTitle className="text-base line-clamp-1" data-testid={`text-session-title-${session.id}`}>
            {session.title}
          </CardTitle>
          <CardDescription className="line-clamp-1">
            {clientName}
          </CardDescription>
        </div>
        <Badge variant={getStatusBadgeVariant(session.status)}>
          {session.status}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span>{format(new Date(session.scheduledAt), 'MMM dd, yyyy')}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span>{format(new Date(session.scheduledAt), 'h:mm a')}</span>
          </div>
        </div>
        <div className="text-sm text-muted-foreground">
          Duration: {session.duration} minutes
        </div>
        {session.notes && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {session.notes}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function CreateSessionForm({
  clients,
  onSubmit,
  isPending,
}: {
  clients: Client[];
  onSubmit: (data: InsertStrategySession) => void;
  isPending: boolean;
}) {
  const form = useForm<InsertStrategySession>({
    resolver: zodResolver(insertStrategySessionSchema),
    defaultValues: {
      title: '',
      clientId: '',
      scheduledAt: new Date(),
      duration: 60,
      status: 'scheduled',
      notes: '',
      outcomes: '',
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="clientId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Client</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger data-testid="select-client">
                    <SelectValue placeholder="Select a client" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {`${client.user.firstName || ''} ${client.user.lastName || ''}`.trim() || 'Client'}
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
              <FormLabel>Session Title</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g., Q1 Goal Review" data-testid="input-session-title" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="scheduledAt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date & Time</FormLabel>
                <FormControl>
                  <Input
                    type="datetime-local"
                    {...field}
                    value={field.value instanceof Date ? format(field.value, "yyyy-MM-dd'T'HH:mm") : field.value}
                    onChange={(e) => field.onChange(new Date(e.target.value))}
                    data-testid="input-scheduled-at"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="duration"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Duration (minutes)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                    data-testid="input-duration"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  value={field.value || ''}
                  placeholder="Pre-session notes or agenda..."
                  className="resize-none"
                  rows={4}
                  data-testid="input-session-notes"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2">
          <Button type="submit" disabled={isPending} data-testid="button-submit-session">
            {isPending ? 'Creating...' : 'Create Session'}
          </Button>
        </div>
      </form>
    </Form>
  );
}

function EditSessionForm({
  session,
  clientName,
  onUpdate,
  onDelete,
  isPending,
}: {
  session: StrategySession;
  clientName: string;
  onUpdate: (data: Partial<InsertStrategySession>) => void;
  onDelete: () => void;
  isPending: boolean;
}) {
  const { toast } = useToast();
  const [analysis, setAnalysis] = useState<SessionAnalysis | null>(
    session.aiAnalysis as SessionAnalysis | null
  );

  const analyzeMutation = useMutation({
    mutationFn: () =>
      apiRequest('POST', `/api/coach/sessions/${session.id}/analyze`, undefined),
    onSuccess: (data: SessionAnalysis) => {
      setAnalysis(data);
      queryClient.invalidateQueries({ queryKey: ['/api/coach/sessions'] });
      toast({ title: 'AI analysis generated successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to generate AI analysis', variant: 'destructive' });
    },
  });

  const form = useForm<Partial<InsertStrategySession>>({
    resolver: zodResolver(insertStrategySessionSchema.partial()),
    defaultValues: {
      title: session.title,
      scheduledAt: new Date(session.scheduledAt),
      duration: session.duration,
      status: session.status as any,
      notes: session.notes || '',
      outcomes: session.outcomes || '',
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onUpdate)} className="space-y-4">
        <div className="flex items-center justify-between py-2 border-b">
          <div>
            <p className="text-sm text-muted-foreground">Client</p>
            <p className="font-medium">{clientName}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Created</p>
            <p className="font-medium">{format(new Date(session.createdAt), 'MMM dd, yyyy')}</p>
          </div>
        </div>

        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Session Title</FormLabel>
              <FormControl>
                <Input {...field} data-testid="input-edit-title" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="scheduledAt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date & Time</FormLabel>
                <FormControl>
                  <Input
                    type="datetime-local"
                    {...field}
                    value={field.value instanceof Date ? format(field.value, "yyyy-MM-dd'T'HH:mm") : field.value}
                    onChange={(e) => field.onChange(new Date(e.target.value))}
                    data-testid="input-edit-scheduled-at"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="duration"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Duration (minutes)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                    data-testid="input-edit-duration"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger data-testid="select-status">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  value={field.value || ''}
                  placeholder="Session notes, observations, discussion points..."
                  className="resize-none"
                  rows={5}
                  data-testid="input-edit-notes"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="outcomes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Outcomes & Action Items</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  value={field.value || ''}
                  placeholder="Key outcomes, decisions, and action items from the session..."
                  className="resize-none"
                  rows={5}
                  data-testid="input-edit-outcomes"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Separator className="my-6" />

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                AI Session Analysis
              </h3>
              <p className="text-sm text-muted-foreground">
                Get AI-powered insights from the session
              </p>
            </div>
            <Button
              type="button"
              onClick={() => analyzeMutation.mutate()}
              disabled={analyzeMutation.isPending || !session.notes}
              data-testid="button-analyze-session"
            >
              {analyzeMutation.isPending ? 'Analyzing...' : analysis ? 'Regenerate' : 'Generate Analysis'}
            </Button>
          </div>

          {analysis && (
            <div className="space-y-4 rounded-lg border p-4 bg-muted/50">
              <div>
                <h4 className="font-semibold mb-2">Summary</h4>
                <p className="text-sm text-muted-foreground">{analysis.summary}</p>
              </div>

              <div>
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <Lightbulb className="h-4 w-4" />
                  Key Insights
                </h4>
                <ul className="space-y-1">
                  {analysis.keyInsights.map((insight, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <Check className="h-4 w-4 mt-0.5 flex-shrink-0" />
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <Heart className="h-4 w-4" />
                  Emotional Tone
                </h4>
                <p className="text-sm text-muted-foreground">{analysis.emotionalTone}</p>
              </div>

              <div>
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Progress Indicators
                </h4>
                <ul className="space-y-1">
                  {analysis.progressIndicators.map((indicator, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <Badge variant="outline" className="mt-0.5">{i + 1}</Badge>
                      <span>{indicator}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Follow-Up Actions</h4>
                <ul className="space-y-1">
                  {analysis.followUpActions.map((action, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <Check className="h-4 w-4 mt-0.5 flex-shrink-0" />
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onDelete}
            disabled={isPending}
            data-testid="button-delete-session"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
          <Button type="submit" disabled={isPending} data-testid="button-update-session">
            {isPending ? 'Updating...' : 'Update Session'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
