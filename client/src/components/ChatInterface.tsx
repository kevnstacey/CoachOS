import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Sparkles } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hi! I'm your AI companion. I'm here to help you reflect on your goals, track your progress, and support your growth journey. What's on your mind today?",
    },
  ]);
  const [input, setInput] = useState('');

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
    };

    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: "I hear you. Let's explore that together. Can you tell me more about what's making you feel this way?",
    };

    setMessages([...messages, userMessage, assistantMessage]);
    setInput('');
    console.log('Message sent:', input);
  };

  return (
    <div className="flex flex-col h-[600px] bg-background border rounded-lg" data-testid="chat-interface">
      <div className="flex items-center gap-3 p-4 border-b bg-card">
        <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
          <Sparkles className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h3 className="font-semibold">AI Companion</h3>
          <p className="text-sm text-muted-foreground">Always here to help</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
            data-testid={`message-${message.role}`}
          >
            <Avatar className="h-8 w-8 shrink-0">
              <AvatarFallback className={message.role === 'assistant' ? 'bg-primary text-primary-foreground' : 'bg-muted'}>
                {message.role === 'assistant' ? <Sparkles className="h-4 w-4" /> : 'U'}
              </AvatarFallback>
            </Avatar>
            <Card className={`max-w-[80%] ${message.role === 'user' ? 'bg-primary text-primary-foreground' : ''}`}>
              <div className="p-3">
                <p className="text-sm leading-relaxed">{message.content}</p>
              </div>
            </Card>
          </div>
        ))}
      </div>

      <div className="p-4 border-t bg-card">
        <div className="flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="min-h-[60px] resize-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            data-testid="textarea-chat-input"
          />
          <Button 
            size="icon" 
            onClick={handleSend}
            className="h-[60px] w-[60px] shrink-0"
            data-testid="button-send-message"
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
