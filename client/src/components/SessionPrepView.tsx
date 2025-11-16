import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { 
  Sparkles, 
  TrendingUp, 
  AlertCircle, 
  MessageSquare, 
  Target,
  Heart,
  CheckCircle2,
} from 'lucide-react';

type SessionInsights = {
  progressSummary: string;
  keyWins: string[];
  challengesIdentified: string[];
  discussionTopics: string[];
  suggestedActions: string[];
  emotionalWellbeing: string;
};

type SessionPrepViewProps = {
  clientId: string;
  clientName: string;
};

export default function SessionPrepView({ clientId, clientName }: SessionPrepViewProps) {
  const [insights, setInsights] = useState<SessionInsights | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const generateMutation = useMutation<SessionInsights, Error, void>({
    mutationFn: async () => {
      const response = await apiRequest('POST', `/api/coach/clients/${clientId}/session-prep`);
      return response as SessionInsights;
    },
    onSuccess: (data) => {
      setInsights(data);
      toast({ title: 'Success', description: 'Session insights generated successfully' });
    },
    onError: (error) => {
      toast({ 
        title: 'Error', 
        description: error.message || 'Failed to generate session insights', 
        variant: 'destructive' 
      });
    },
  });

  const handleGenerateInsights = () => {
    setInsights(null);
    generateMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="default" 
          className="gap-2" 
          data-testid={`button-session-prep-${clientId}`}
        >
          <Sparkles className="h-4 w-4" />
          Prepare Session
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Session Preparation: {clientName}
          </DialogTitle>
          <DialogDescription>
            AI-generated insights based on recent goals, check-ins, messages, and exercise progress
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!insights && !generateMutation.isPending && (
            <div className="text-center py-12">
              <Sparkles className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">
                Generate AI-powered insights for your upcoming session with {clientName}
              </p>
              <Button 
                onClick={handleGenerateInsights} 
                data-testid="button-generate-insights"
                className="gap-2"
              >
                <Sparkles className="h-4 w-4" />
                Generate Session Insights
              </Button>
            </div>
          )}

          {generateMutation.isPending && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Sparkles className="h-4 w-4 animate-pulse" />
                <span>Analyzing client data and generating insights...</span>
              </div>
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          )}

          {insights && (
            <ScrollArea className="h-[60vh]">
              <div className="space-y-4 pr-4">
                <Card data-testid="card-progress-summary">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <TrendingUp className="h-5 w-5 text-primary" />
                              Progress Overview
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm" data-testid="text-progress-summary">{insights.progressSummary}</p>
                  </CardContent>
                </Card>

                <Card data-testid="card-emotional-wellbeing">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Heart className="h-5 w-5 text-primary" />
                      Emotional Wellbeing
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm" data-testid="text-emotional-wellbeing">{insights.emotionalWellbeing}</p>
                  </CardContent>
                </Card>

                <Card data-testid="card-key-wins">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                      Recent Wins & Achievements
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {insights.keyWins.map((win, index) => (
                        <li 
                          key={index} 
                          className="flex items-start gap-2 text-sm"
                          data-testid={`text-key-win-${index}`}
                        >
                          <Badge variant="default" className="mt-0.5">✓</Badge>
                          <span>{win}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card data-testid="card-challenges">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <AlertCircle className="h-5 w-5 text-primary" />
                      Current Challenges
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {insights.challengesIdentified.map((challenge, index) => (
                        <li 
                          key={index} 
                          className="flex items-start gap-2 text-sm"
                          data-testid={`text-challenge-${index}`}
                        >
                          <Badge variant="secondary" className="mt-0.5">!</Badge>
                          <span>{challenge}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card data-testid="card-discussion-topics">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <MessageSquare className="h-5 w-5 text-primary" />
                      Suggested Discussion Topics
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {insights.discussionTopics.map((topic, index) => (
                        <li 
                          key={index} 
                          className="flex items-start gap-2 text-sm p-3 bg-muted rounded-md"
                          data-testid={`text-topic-${index}`}
                        >
                          <span className="font-medium text-primary">{index + 1}.</span>
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card data-testid="card-suggested-actions">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Target className="h-5 w-5 text-primary" />
                      Coaching Actions & Interventions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {insights.suggestedActions.map((action, index) => (
                        <li 
                          key={index} 
                          className="flex items-start gap-2 text-sm"
                          data-testid={`text-action-${index}`}
                        >
                          <Badge variant="outline" className="mt-0.5">→</Badge>
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <div className="flex justify-center pt-4">
                  <Button 
                    variant="outline" 
                    onClick={handleGenerateInsights}
                    disabled={generateMutation.isPending}
                    data-testid="button-regenerate-insights"
                    className="gap-2"
                  >
                    <Sparkles className="h-4 w-4" />
                    Regenerate Insights
                  </Button>
                </div>
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
