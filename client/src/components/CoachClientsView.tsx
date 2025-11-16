import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Users, Target, Heart, Zap, CalendarClock } from 'lucide-react';
import { format } from 'date-fns';
import SessionPrepView from '@/components/SessionPrepView';

interface ClientMetrics {
  goalsCount: number;
  activeGoalsCount: number;
  checkInsCount: number;
  lastCheckInDate: string | null;
  lastActivityDate: string | null;
}

interface ClientWithMetrics {
  id: string;
  userId: string;
  status: string;
  createdAt: string;
  user: {
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    profileImageUrl: string | null;
  };
  metrics: ClientMetrics;
}

interface ClientTimeline {
  checkIns: any[];
  goals: any[];
  messages: any[];
}

export default function CoachClientsView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClient, setSelectedClient] = useState<ClientWithMetrics | null>(null);

  const { data: clients = [], isLoading } = useQuery<ClientWithMetrics[]>({
    queryKey: ['/api/coach/clients'],
  });

  const { data: timeline } = useQuery<ClientTimeline>({
    queryKey: ['/api/coach/clients', selectedClient?.id, 'timeline'],
    enabled: !!selectedClient,
  });

  const filteredClients = clients.filter((client) =>
    client.user?.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.user?.lastName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.user?.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    if (!firstName && !lastName) return '?';
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active':
        return 'default';
      case 'pending':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return 'Never';
    return format(new Date(date), 'MMM d, yyyy');
  };

  const formatRelativeDate = (date: string | null) => {
    if (!date) return 'No recent activity';
    const now = new Date();
    const then = new Date(date);
    const diff = now.getTime() - then.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return '1 day ago';
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    return `${Math.floor(days / 30)} months ago`;
  };

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold" data-testid="heading-clients">Clients</h1>
            <p className="text-muted-foreground">Manage and track your coaching clients</p>
          </div>
          <Button data-testid="button-add-client">
            <Users className="h-4 w-4 mr-2" />
            Add Client
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search clients..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-clients"
          />
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="pt-6">
                  <div className="h-20 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredClients.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No clients found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredClients.map((client) => (
              <Card
                key={client.id}
                className="hover-elevate active-elevate-2 cursor-pointer"
                onClick={() => setSelectedClient(client)}
                data-testid={`card-client-${client.id}`}
              >
                <CardHeader className="flex flex-row items-center gap-4 space-y-0 pb-2">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={client.user.profileImageUrl || undefined} />
                    <AvatarFallback>
                      {getInitials(client.user.firstName, client.user.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base truncate" data-testid={`text-client-name-${client.id}`}>
                      {client.user.firstName} {client.user.lastName}
                    </CardTitle>
                    <CardDescription className="truncate">
                      {client.user.email}
                    </CardDescription>
                  </div>
                  <Badge variant={getStatusBadgeVariant(client.status)}>
                    {client.status}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        {client.metrics.activeGoalsCount}/{client.metrics.goalsCount} goals
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Heart className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        {client.metrics.checkInsCount} check-ins
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CalendarClock className="h-4 w-4" />
                    <span>{formatRelativeDate(client.metrics.lastActivityDate)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!selectedClient} onOpenChange={() => setSelectedClient(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={selectedClient?.user.profileImageUrl || undefined} />
                  <AvatarFallback>
                    {getInitials(selectedClient?.user.firstName, selectedClient?.user.lastName)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <DialogTitle className="text-2xl">
                    {selectedClient?.user.firstName} {selectedClient?.user.lastName}
                  </DialogTitle>
                  <DialogDescription>{selectedClient?.user.email}</DialogDescription>
                </div>
              </div>
              {selectedClient && (
                <SessionPrepView 
                  clientId={selectedClient.id} 
                  clientName={`${selectedClient.user.firstName} ${selectedClient.user.lastName}`}
                />
              )}
            </div>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-4 py-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-2xl font-bold">{selectedClient?.metrics.activeGoalsCount}</p>
                    <p className="text-sm text-muted-foreground">Active Goals</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-2xl font-bold">{selectedClient?.metrics.checkInsCount}</p>
                    <p className="text-sm text-muted-foreground">Check-Ins</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-medium">
                      {formatDate(selectedClient?.metrics.lastActivityDate)}
                    </p>
                    <p className="text-sm text-muted-foreground">Last Activity</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="check-ins" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="check-ins" data-testid="tab-checkins">Check-Ins</TabsTrigger>
              <TabsTrigger value="goals" data-testid="tab-goals">Goals</TabsTrigger>
              <TabsTrigger value="messages" data-testid="tab-messages">Messages</TabsTrigger>
            </TabsList>
            
            <TabsContent value="check-ins" className="space-y-4">
              {timeline?.checkIns && timeline.checkIns.length > 0 ? (
                timeline.checkIns.map((checkIn) => (
                  <Card key={checkIn.id}>
                    <CardContent className="pt-6">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex gap-4">
                          <div className="flex items-center gap-2">
                            <Heart className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">Mood: {checkIn.mood}/10</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Zap className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">Focus: {checkIn.focus}/10</span>
                          </div>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(checkIn.createdAt), 'MMM d, yyyy h:mm a')}
                        </span>
                      </div>
                      {checkIn.notes && (
                        <p className="text-sm text-muted-foreground">{checkIn.notes}</p>
                      )}
                    </CardContent>
                  </Card>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-8">No check-ins yet</p>
              )}
            </TabsContent>

            <TabsContent value="goals" className="space-y-4">
              {timeline?.goals && timeline.goals.length > 0 ? (
                timeline.goals.map((goal) => (
                  <Card key={goal.id}>
                    <CardContent className="pt-6">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold">{goal.title}</h4>
                          {goal.description && (
                            <p className="text-sm text-muted-foreground mt-1">{goal.description}</p>
                          )}
                          <div className="flex gap-2 mt-2">
                            <Badge variant={goal.completed ? "default" : "secondary"}>
                              {goal.completed ? 'Completed' : 'Active'}
                            </Badge>
                            {goal.priority && (
                              <Badge variant="outline">{goal.priority}</Badge>
                            )}
                          </div>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(goal.createdAt), 'MMM d, yyyy')}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-8">No goals yet</p>
              )}
            </TabsContent>

            <TabsContent value="messages" className="space-y-4">
              {timeline?.messages && timeline.messages.length > 0 ? (
                timeline.messages.map((message) => (
                  <Card key={message.id}>
                    <CardContent className="pt-6">
                      <div className="flex justify-between items-start">
                        <p className="text-sm">{message.content}</p>
                        <span className="text-sm text-muted-foreground whitespace-nowrap ml-4">
                          {format(new Date(message.createdAt), 'MMM d, h:mm a')}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-8">No messages yet</p>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
