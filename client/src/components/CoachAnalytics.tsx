import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, MessageSquare, Target, TrendingUp, BarChart3, Smile, Meh, Frown } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface PracticeAnalytics {
  totalClients: number;
  totalCheckIns: number;
  goalCompletionRate: number;
  clientEngagement: Array<{ clientId: string; clientName: string; checkInCount: number }>;
  moodDistribution: { good: number; okay: number; low: number };
}

export function CoachAnalytics() {
  const { data, isLoading } = useQuery<PracticeAnalytics>({
    queryKey: ['/api/coach/analytics'],
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-muted animate-pulse rounded" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-96 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  const analytics = data || {
    totalClients: 0,
    totalCheckIns: 0,
    goalCompletionRate: 0,
    clientEngagement: [],
    moodDistribution: { good: 0, okay: 0, low: 0 },
  };

  const totalMoodEntries = analytics.moodDistribution.good + analytics.moodDistribution.okay + analytics.moodDistribution.low;
  const avgCheckInsPerClient = analytics.totalClients > 0 ? Math.round(analytics.totalCheckIns / analytics.totalClients) : 0;

  const topClients = [...analytics.clientEngagement]
    .sort((a, b) => b.checkInCount - a.checkInCount)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold" data-testid="heading-analytics">Practice Analytics</h2>
        <p className="text-muted-foreground mt-1">Get insights into your coaching practice performance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card data-testid="card-stat-clients">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-total-clients">{analytics.totalClients}</div>
            <p className="text-xs text-muted-foreground mt-1">Active clients in your practice</p>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-checkins">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
            <CardTitle className="text-sm font-medium">Total Check-ins</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-total-checkins">{analytics.totalCheckIns}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Avg {avgCheckInsPerClient} per client
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-goal-completion">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
            <CardTitle className="text-sm font-medium">Goal Completion</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-goal-completion-rate">
              {Math.round(analytics.goalCompletionRate)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">Of all goals completed</p>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-engagement">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
            <CardTitle className="text-sm font-medium">Engagement Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-engagement-rate">
              {analytics.totalClients > 0 ? Math.round((analytics.clientEngagement.filter(c => c.checkInCount > 0).length / analytics.totalClients) * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">Clients actively checking in</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card data-testid="card-client-engagement">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Client Engagement
            </CardTitle>
            <CardDescription>Top 5 clients by check-in activity</CardDescription>
          </CardHeader>
          <CardContent>
            {topClients.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No engagement data yet
              </div>
            ) : (
              <div className="space-y-4">
                {topClients.map((client, index) => (
                  <div key={client.clientId} className="space-y-2" data-testid={`engagement-client-${index}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{client.clientName}</span>
                      <span className="text-sm text-muted-foreground" data-testid={`engagement-count-${index}`}>
                        {client.checkInCount} check-ins
                      </span>
                    </div>
                    <Progress 
                      value={analytics.totalCheckIns > 0 ? (client.checkInCount / analytics.totalCheckIns) * 100 : 0} 
                      className="h-2" 
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card data-testid="card-mood-distribution">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smile className="h-5 w-5" />
              Mood Distribution
            </CardTitle>
            <CardDescription>Client emotional wellbeing overview</CardDescription>
          </CardHeader>
          <CardContent>
            {totalMoodEntries === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No mood data yet
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Smile className="h-4 w-4 text-green-500" />
                      <span className="text-sm font-medium">Good</span>
                    </div>
                    <span className="text-sm text-muted-foreground" data-testid="mood-good-count">
                      {analytics.moodDistribution.good} ({totalMoodEntries > 0 ? Math.round((analytics.moodDistribution.good / totalMoodEntries) * 100) : 0}%)
                    </span>
                  </div>
                  <Progress 
                    value={totalMoodEntries > 0 ? (analytics.moodDistribution.good / totalMoodEntries) * 100 : 0} 
                    className="h-2 [&>div]:bg-green-500" 
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Meh className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm font-medium">Okay</span>
                    </div>
                    <span className="text-sm text-muted-foreground" data-testid="mood-okay-count">
                      {analytics.moodDistribution.okay} ({totalMoodEntries > 0 ? Math.round((analytics.moodDistribution.okay / totalMoodEntries) * 100) : 0}%)
                    </span>
                  </div>
                  <Progress 
                    value={totalMoodEntries > 0 ? (analytics.moodDistribution.okay / totalMoodEntries) * 100 : 0} 
                    className="h-2 [&>div]:bg-yellow-500" 
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Frown className="h-4 w-4 text-red-500" />
                      <span className="text-sm font-medium">Low</span>
                    </div>
                    <span className="text-sm text-muted-foreground" data-testid="mood-low-count">
                      {analytics.moodDistribution.low} ({totalMoodEntries > 0 ? Math.round((analytics.moodDistribution.low / totalMoodEntries) * 100) : 0}%)
                    </span>
                  </div>
                  <Progress 
                    value={totalMoodEntries > 0 ? (analytics.moodDistribution.low / totalMoodEntries) * 100 : 0} 
                    className="h-2 [&>div]:bg-red-500" 
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {analytics.totalClients > 0 && (
        <Card data-testid="card-insights">
          <CardHeader>
            <CardTitle>Key Insights</CardTitle>
            <CardDescription>Automated observations from your practice data</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>
                  You have <strong>{analytics.totalClients}</strong> active client{analytics.totalClients !== 1 ? 's' : ''} with an average of <strong>{avgCheckInsPerClient}</strong> check-ins per client.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>
                  Goal completion rate is at <strong>{Math.round(analytics.goalCompletionRate)}%</strong>, 
                  {analytics.goalCompletionRate >= 70 ? ' which is excellent!' : analytics.goalCompletionRate >= 50 ? ' showing good progress.' : ' consider reviewing goal-setting strategies.'}
                </span>
              </li>
              {totalMoodEntries > 0 && (
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  <span>
                    Most clients report {analytics.moodDistribution.good > analytics.moodDistribution.okay && analytics.moodDistribution.good > analytics.moodDistribution.low ? 'good' : analytics.moodDistribution.okay > analytics.moodDistribution.low ? 'okay' : 'low'} moods, 
                    indicating overall {analytics.moodDistribution.good > analytics.moodDistribution.low ? 'positive' : 'challenging'} emotional wellbeing.
                  </span>
                </li>
              )}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
