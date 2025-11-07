import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, ArrowLeft } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  coachId: string;
  content: string;
  read: boolean;
  createdAt: string;
}

interface MessageThreadProps {
  conversationId: string;
  clientName: string;
  currentUserId: string;
  onBack: () => void;
}

export function MessageThread({ conversationId, clientName, currentUserId, onBack }: MessageThreadProps) {
  const [messageContent, setMessageContent] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const { data: messages = [], isLoading } = useQuery<Message[]>({
    queryKey: ['/api/conversations', conversationId, 'messages'],
    queryFn: () => fetch(`/api/conversations/${conversationId}/messages`).then(r => r.json()),
    refetchInterval: 3000,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', `/api/conversations/${conversationId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/conversations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/conversations', conversationId, 'messages'] });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const participants = conversationId.split('_');
      const recipientId = participants.find(id => id !== currentUserId);
      
      if (!recipientId) {
        throw new Error('Could not determine recipient');
      }

      return await apiRequest('POST', '/api/messages', {
        recipientId,
        content,
      });
    },
    onMutate: async (content: string) => {
      await queryClient.cancelQueries({ queryKey: ['/api/conversations', conversationId, 'messages'] });

      const previousMessages = queryClient.getQueryData<Message[]>(['/api/conversations', conversationId, 'messages']);

      const participants = conversationId.split('_');
      const recipientId = participants.find(id => id !== currentUserId);

      const optimisticMessage: Message = {
        id: `temp-${Date.now()}`,
        conversationId,
        senderId: currentUserId,
        recipientId: recipientId || '',
        coachId: '',
        content,
        read: false,
        createdAt: new Date().toISOString(),
      };

      queryClient.setQueryData<Message[]>(
        ['/api/conversations', conversationId, 'messages'],
        (old = []) => [...old, optimisticMessage]
      );

      return { previousMessages };
    },
    onError: (err, variables, context) => {
      if (context?.previousMessages) {
        queryClient.setQueryData(
          ['/api/conversations', conversationId, 'messages'],
          context.previousMessages
        );
      }
      toast({
        title: 'Failed to send message',
        description: 'Please try again.',
        variant: 'destructive',
      });
    },
    onSuccess: () => {
      setMessageContent('');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/conversations', conversationId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/conversations'] });
    },
  });

  useEffect(() => {
    if (messages.some(m => !m.read && m.recipientId === currentUserId)) {
      markAsReadMutation.mutate();
    }
  }, [messages, currentUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = () => {
    if (!messageContent.trim()) return;
    sendMessageMutation.mutate(messageContent);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading conversation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      <Card className="flex-1 flex flex-col">
        <CardHeader className="border-b">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              data-testid="button-back-to-conversations"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Avatar className="h-10 w-10">
              <AvatarFallback>{getInitials(clientName)}</AvatarFallback>
            </Avatar>
            <CardTitle data-testid="text-conversation-client-name">{clientName}</CardTitle>
          </div>
        </CardHeader>

        <CardContent className="flex-1 overflow-auto p-6 space-y-4" data-testid="container-messages">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map((message) => {
              const isCurrentUser = message.senderId === currentUserId;
              const timeAgo = formatDistanceToNow(new Date(message.createdAt), { addSuffix: true });

              return (
                <div
                  key={message.id}
                  className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
                  data-testid={`message-${message.id}`}
                >
                  <div className={`flex gap-3 max-w-[70%] ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}>
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      <AvatarFallback>
                        {isCurrentUser ? 'You' : getInitials(clientName)}
                      </AvatarFallback>
                    </Avatar>

                    <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`rounded-lg px-4 py-2 ${
                          isCurrentUser
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted'
                        }`}
                        data-testid={`message-content-${message.id}`}
                      >
                        <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                      </div>
                      <span className="text-xs text-muted-foreground mt-1" data-testid={`message-time-${message.id}`}>
                        {timeAgo}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </CardContent>

        <div className="border-t p-4">
          <div className="flex gap-2">
            <Textarea
              placeholder="Type your message... (Shift+Enter for new line)"
              value={messageContent}
              onChange={(e) => setMessageContent(e.target.value)}
              onKeyDown={handleKeyDown}
              className="resize-none"
              rows={3}
              data-testid="input-message-content"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!messageContent.trim() || sendMessageMutation.isPending}
              size="icon"
              data-testid="button-send-message"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Press Enter to send, Shift+Enter for new line
          </p>
        </div>
      </Card>
    </div>
  );
}
