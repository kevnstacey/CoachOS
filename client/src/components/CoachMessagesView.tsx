import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Search, MessageSquare } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { MessageThread } from './MessageThread';
import { useAuth } from '@/hooks/useAuth';

interface Conversation {
  conversationId: string;
  clientId: string;
  clientUserId: string;
  clientName: string;
  clientEmail: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export function CoachMessagesView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConversation, setSelectedConversation] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const { user } = useAuth();

  const { data: conversations = [], isLoading } = useQuery<Conversation[]>({
    queryKey: ['/api/coach/conversations'],
    refetchInterval: 5000,
  });

  const filteredConversations = conversations.filter(conv =>
    conv.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
      name: conv.clientName,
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
          {[1, 2, 3].map(i => (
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

        <Card>
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-conversations"
              />
            </div>
          </CardContent>
        </Card>

        {filteredConversations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No conversations found</h3>
              <p className="text-sm text-muted-foreground text-center">
                {searchQuery
                  ? 'Try adjusting your search'
                  : 'Start messaging your clients to see conversations here'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {filteredConversations.map(conv => {
              const isSelected = selectedConversation?.id === conv.conversationId;
              const timeAgo = formatDistanceToNow(new Date(conv.lastMessageTime), { addSuffix: true });

              return (
                <Card
                  key={conv.conversationId}
                  className={`hover-elevate cursor-pointer transition-colors ${
                    isSelected ? 'border-primary' : ''
                  }`}
                  onClick={() => handleSelectConversation(conv)}
                  data-testid={`card-conversation-${conv.conversationId}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-12 w-12" data-testid={`avatar-${conv.conversationId}`}>
                        <AvatarFallback>{getInitials(conv.clientName)}</AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <h3 className="font-semibold truncate" data-testid={`text-client-name-${conv.conversationId}`}>
                            {conv.clientName}
                          </h3>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {conv.unreadCount > 0 && (
                              <Badge variant="default" data-testid={`badge-unread-${conv.conversationId}`}>
                                {conv.unreadCount}
                              </Badge>
                            )}
                            <span className="text-xs text-muted-foreground" data-testid={`text-time-${conv.conversationId}`}>
                              {timeAgo}
                            </span>
                          </div>
                        </div>

                        <p
                          className={`text-sm truncate ${
                            conv.unreadCount > 0 ? 'font-medium text-foreground' : 'text-muted-foreground'
                          }`}
                          data-testid={`text-last-message-${conv.conversationId}`}
                        >
                          {conv.lastMessage}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
