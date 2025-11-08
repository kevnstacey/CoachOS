import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { MessageSquare } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { MessageThread } from './MessageThread';
import { useAuth } from '@/hooks/useAuth';

interface Conversation {
  conversationId: string;
  coachId: string;
  coachUserId: string;
  coachName: string;
  coachEmail: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export function ClientMessagesView() {
  const [selectedConversation, setSelectedConversation] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const { user } = useAuth();

  const { data: conversations = [], isLoading } = useQuery<Conversation[]>({
    queryKey: ['/api/client/conversations'],
    refetchInterval: 5000,
  });

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleSelectConversation = (conv: Conversation) => {
    setSelectedConversation({
      id: conv.conversationId,
      name: conv.coachName,
    });
  };

  const handleBack = () => {
    setSelectedConversation(null);
  };

  const totalUnread = conversations.reduce((sum, conv) => sum + conv.unreadCount, 0);

  if (selectedConversation && user?.id) {
    return (
      <MessageThread
        conversationId={selectedConversation.id}
        clientName={selectedConversation.name}
        currentUserId={user.id}
        onBack={handleBack}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="flex-1 overflow-auto p-6">
        <div className="space-y-4">
          {[1].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 bg-muted rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-muted rounded w-32 mb-2"></div>
                    <div className="h-3 bg-muted rounded w-48"></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex-1 overflow-auto">
        <div className="p-6">
          <h2 className="text-3xl font-bold mb-6" data-testid="heading-messages">Messages</h2>
          <Card>
            <CardContent className="py-12 text-center">
              <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground" data-testid="text-no-conversations">
                No messages yet. Your coach will reach out soon!
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-3xl font-bold" data-testid="heading-messages">Messages</h2>
            <p className="text-muted-foreground mt-1">
              {totalUnread > 0 ? `${totalUnread} unread message${totalUnread !== 1 ? 's' : ''}` : 'All caught up!'}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {conversations.map((conv) => (
            <Card
              key={conv.conversationId}
              className="hover-elevate active-elevate-2 cursor-pointer transition-all"
              onClick={() => handleSelectConversation(conv)}
              data-testid={`card-conversation-${conv.conversationId}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-12 w-12" data-testid={`avatar-${conv.conversationId}`}>
                    <AvatarFallback>{getInitials(conv.coachName)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="font-semibold truncate" data-testid={`name-${conv.conversationId}`}>
                        {conv.coachName}
                      </h3>
                      <span className="text-xs text-muted-foreground shrink-0" data-testid={`time-${conv.conversationId}`}>
                        {formatDistanceToNow(new Date(conv.lastMessageTime), { addSuffix: true })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm text-muted-foreground truncate" data-testid={`last-message-${conv.conversationId}`}>
                        {conv.lastMessage}
                      </p>
                      {conv.unreadCount > 0 && (
                        <Badge variant="default" className="shrink-0" data-testid={`badge-unread-${conv.conversationId}`}>
                          {conv.unreadCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
