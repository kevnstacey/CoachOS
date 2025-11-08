import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Heart, TrendingUp, Target, Smile, Zap, Brain, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

interface CheckIn {
  id: string;
  mood: number;
  energy: number;
  focus: number;
  progressNotes: string | null;
  challenges: string | null;
  gratitude: string | null;
  createdAt: string;
}

const checkInFormSchema = z.object({
  mood: z.number().int().min(1).max(10),
  energy: z.number().int().min(1).max(10),
  focus: z.number().int().min(1).max(10),
  progressNotes: z.string().optional(),
  challenges: z.string().optional(),
  gratitude: z.string().optional(),
});

type CheckInFormData = z.infer<typeof checkInFormSchema>;

export function ClientCheckInsView() {
  const [showForm, setShowForm] = useState(false);
  const { toast } = useToast();

  const { data: checkIns = [], isLoading } = useQuery<CheckIn[]>({
    queryKey: ['/api/client/check-ins'],
  });

  const form = useForm<CheckInFormData>({
    resolver: zodResolver(checkInFormSchema),
    defaultValues: {
      mood: 5,
      energy: 5,
      focus: 5,
      progressNotes: '',
      challenges: '',
      gratitude: '',
    },
  });

  const createCheckInMutation = useMutation({
    mutationFn: async (data: CheckInFormData) => {
      return await apiRequest('POST', '/api/client/check-ins', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client/check-ins'] });
      queryClient.invalidateQueries({ queryKey: ['/api/client/overview'] });
      toast({ title: 'Check-in submitted successfully' });
      form.reset();
      setShowForm(false);
    },
    onError: () => {
      toast({ title: 'Failed to submit check-in', variant: 'destructive' });
    },
  });

  const onSubmit = (data: CheckInFormData) => {
    createCheckInMutation.mutate(data);
  };

  const getMetricColor = (value: number) => {
    if (value <= 3) return 'text-red-500';
    if (value <= 5) return 'text-yellow-500';
    if (value <= 7) return 'text-blue-500';
    return 'text-green-500';
  };

  if (isLoading) {
    return (
      <div className="flex-1 overflow-auto p-6">
        <div className="space-y-6">
          <div className="h-8 w-48 bg-muted animate-pulse rounded" />
          <div className="h-96 bg-muted animate-pulse rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-3xl font-bold" data-testid="heading-check-ins">Check-Ins</h2>
            <p className="text-muted-foreground mt-1">Track your daily well-being and progress.</p>
          </div>
          <Button
            onClick={() => setShowForm(!showForm)}
            data-testid="button-toggle-check-in-form"
          >
            <Heart className="h-4 w-4 mr-2" />
            {showForm ? 'Cancel' : 'New Check-In'}
          </Button>
        </div>

        {showForm && (
          <Card data-testid="card-check-in-form">
            <CardHeader>
              <CardTitle>Submit Check-In</CardTitle>
              <CardDescription>
                Rate your current state on a scale of 1-10 and share your thoughts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="mood"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Smile className="h-4 w-4" />
                          Mood: {field.value}/10
                        </FormLabel>
                        <FormControl>
                          <Slider
                            value={[field.value]}
                            onValueChange={([value]) => field.onChange(value)}
                            min={1}
                            max={10}
                            step={1}
                            className="cursor-pointer"
                            data-testid="slider-mood"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="energy"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Zap className="h-4 w-4" />
                          Energy Level: {field.value}/10
                        </FormLabel>
                        <FormControl>
                          <Slider
                            value={[field.value]}
                            onValueChange={([value]) => field.onChange(value)}
                            min={1}
                            max={10}
                            step={1}
                            className="cursor-pointer"
                            data-testid="slider-energy"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="focus"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Brain className="h-4 w-4" />
                          Focus Level: {field.value}/10
                        </FormLabel>
                        <FormControl>
                          <Slider
                            value={[field.value]}
                            onValueChange={([value]) => field.onChange(value)}
                            min={1}
                            max={10}
                            step={1}
                            className="cursor-pointer"
                            data-testid="slider-focus"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="progressNotes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <TrendingUp className="h-4 w-4" />
                          Progress Notes
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="What progress did you make today?"
                            className="resize-none"
                            rows={3}
                            {...field}
                            data-testid="input-progress-notes"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="challenges"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Target className="h-4 w-4" />
                          Challenges
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="What obstacles did you face?"
                            className="resize-none"
                            rows={3}
                            {...field}
                            data-testid="input-challenges"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="gratitude"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Heart className="h-4 w-4" />
                          Gratitude (Optional)
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="What are you grateful for today?"
                            className="resize-none"
                            rows={2}
                            {...field}
                            data-testid="input-gratitude"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={createCheckInMutation.isPending}
                    data-testid="button-submit-check-in"
                  >
                    {createCheckInMutation.isPending ? 'Submitting...' : 'Submit Check-In'}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          <h3 className="text-xl font-semibold">Check-In History</h3>
          {checkIns.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Heart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground" data-testid="text-no-check-ins">
                  No check-ins yet. Submit your first check-in to start tracking your well-being!
                </p>
              </CardContent>
            </Card>
          ) : (
            checkIns.map((checkIn) => (
              <Card key={checkIn.id} className="hover-elevate transition-all" data-testid={`card-check-in-${checkIn.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="h-5 w-5" />
                      {format(new Date(checkIn.createdAt), 'EEEE, MMMM dd, yyyy')}
                    </CardTitle>
                    <span className="text-sm text-muted-foreground" data-testid={`time-${checkIn.id}`}>
                      {format(new Date(checkIn.createdAt), 'h:mm a')}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-xs text-muted-foreground mb-1">Mood</div>
                      <div className={`text-2xl font-bold ${getMetricColor(checkIn.mood)}`} data-testid={`mood-${checkIn.id}`}>
                        {checkIn.mood}/10
                      </div>
                      <Smile className={`h-5 w-5 mx-auto ${getMetricColor(checkIn.mood)}`} />
                    </div>
                    <div className="text-center">
                      <div className="text-xs text-muted-foreground mb-1">Energy</div>
                      <div className={`text-2xl font-bold ${getMetricColor(checkIn.energy)}`} data-testid={`energy-${checkIn.id}`}>
                        {checkIn.energy}/10
                      </div>
                      <Zap className={`h-5 w-5 mx-auto ${getMetricColor(checkIn.energy)}`} />
                    </div>
                    <div className="text-center">
                      <div className="text-xs text-muted-foreground mb-1">Focus</div>
                      <div className={`text-2xl font-bold ${getMetricColor(checkIn.focus)}`} data-testid={`focus-${checkIn.id}`}>
                        {checkIn.focus}/10
                      </div>
                      <Brain className={`h-5 w-5 mx-auto ${getMetricColor(checkIn.focus)}`} />
                    </div>
                  </div>

                  {checkIn.progressNotes && (
                    <div>
                      <Label className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <TrendingUp className="h-3 w-3" />
                        Progress Notes
                      </Label>
                      <p className="text-sm" data-testid={`progress-notes-${checkIn.id}`}>
                        {checkIn.progressNotes}
                      </p>
                    </div>
                  )}

                  {checkIn.challenges && (
                    <div>
                      <Label className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <Target className="h-3 w-3" />
                        Challenges
                      </Label>
                      <p className="text-sm" data-testid={`challenges-${checkIn.id}`}>
                        {checkIn.challenges}
                      </p>
                    </div>
                  )}

                  {checkIn.gratitude && (
                    <div>
                      <Label className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <Heart className="h-3 w-3" />
                        Gratitude
                      </Label>
                      <p className="text-sm" data-testid={`gratitude-${checkIn.id}`}>
                        {checkIn.gratitude}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
