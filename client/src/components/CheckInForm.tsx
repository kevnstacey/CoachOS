import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Smile, Frown, Meh, Zap } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

export default function CheckInForm() {
  const [mood, setMood] = useState([5]);
  const [focus, setFocus] = useState([5]);
  const [notes, setNotes] = useState('');
  const { toast } = useToast();

  const checkInMutation = useMutation({
    mutationFn: async (data: { mood: number; focus: number; notes: string }) => {
      return await apiRequest('POST', '/api/check-ins', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/check-ins'] });
      toast({
        title: 'Success',
        description: 'Check-in submitted successfully!',
      });
      setMood([5]);
      setFocus([5]);
      setNotes('');
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to submit check-in',
        variant: 'destructive',
      });
    },
  });

  const getMoodIcon = (value: number) => {
    if (value <= 3) return <Frown className="h-5 w-5 text-red-500" />;
    if (value <= 7) return <Meh className="h-5 w-5 text-amber-500" />;
    return <Smile className="h-5 w-5 text-green-500" />;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    checkInMutation.mutate({ 
      mood: mood[0], 
      focus: focus[0], 
      notes 
    });
  };

  return (
    <Card data-testid="card-checkin">
      <CardHeader>
        <CardTitle>Daily Check-In</CardTitle>
        <CardDescription>How are you feeling today?</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2">
                {getMoodIcon(mood[0])}
                Mood
              </Label>
              <span className="text-2xl font-bold text-primary" data-testid="text-mood-value">{mood[0]}</span>
            </div>
            <Slider
              value={mood}
              onValueChange={setMood}
              min={1}
              max={10}
              step={1}
              className="w-full"
              data-testid="slider-mood"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Low</span>
              <span>High</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                Focus
              </Label>
              <span className="text-2xl font-bold text-primary" data-testid="text-focus-value">{focus[0]}</span>
            </div>
            <Slider
              value={focus}
              onValueChange={setFocus}
              min={1}
              max={10}
              step={1}
              className="w-full"
              data-testid="slider-focus"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Scattered</span>
              <span>Focused</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="What's on your mind today?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-24"
              data-testid="textarea-notes"
            />
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={checkInMutation.isPending}
            data-testid="button-submit-checkin"
          >
            {checkInMutation.isPending ? 'Submitting...' : 'Submit Check-In'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
