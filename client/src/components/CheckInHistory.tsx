import { useQuery } from '@tanstack/react-query';
import { type CheckIn } from '@shared/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Smile, Frown, Meh, Zap, Calendar } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function CheckInHistory() {
  const { data: checkIns = [], isLoading } = useQuery<CheckIn[]>({
    queryKey: ['/api/check-ins'],
  });

  const getMoodIcon = (mood: number) => {
    if (mood <= 3) return <Frown className="h-4 w-4 text-red-500" />;
    if (mood <= 7) return <Meh className="h-4 w-4 text-amber-500" />;
    return <Smile className="h-4 w-4 text-green-500" />;
  };

  const getMoodColor = (mood: number) => {
    if (mood <= 3) return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
    if (mood <= 7) return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
    return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
  };

  const getFocusColor = (focus: number) => {
    if (focus <= 3) return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
    if (focus <= 7) return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
    return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
  };

  return (
    <Card data-testid="card-checkin-history">
      <CardHeader>
        <CardTitle>Check-In History</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <p className="text-center text-muted-foreground py-8">Loading check-ins...</p>
        ) : checkIns.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No check-ins yet. Complete your first check-in!</p>
        ) : (
          checkIns.slice(0, 10).map((checkIn) => (
            <Card key={checkIn.id} className="overflow-hidden" data-testid={`checkin-${checkIn.id}`}>
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span data-testid="text-checkin-date">
                        {formatDistanceToNow(new Date(checkIn.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2 flex-wrap">
                    <Badge variant="outline" className={`${getMoodColor(checkIn.mood)} flex items-center gap-1`}>
                      {getMoodIcon(checkIn.mood)}
                      <span>Mood: {checkIn.mood}/10</span>
                    </Badge>
                    <Badge variant="outline" className={`${getFocusColor(checkIn.focus)} flex items-center gap-1`}>
                      <Zap className="h-3 w-3" />
                      <span>Focus: {checkIn.focus}/10</span>
                    </Badge>
                  </div>

                  {checkIn.notes && (
                    <p className="text-sm text-muted-foreground" data-testid="text-checkin-notes">
                      {checkIn.notes}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </CardContent>
    </Card>
  );
}
