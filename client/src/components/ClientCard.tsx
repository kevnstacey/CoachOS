import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Clock, TrendingUp, MessageSquare } from 'lucide-react';

interface ClientCardProps {
  name: string;
  lastActivity: string;
  goalsCompleted: number;
  totalGoals: number;
  status: 'active' | 'inactive' | 'at-risk';
  initials: string;
  unreadMessages?: number;
  onClick?: () => void;
}

const statusConfig = {
  active: { label: 'Active', className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  inactive: { label: 'Inactive', className: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400' },
  'at-risk': { label: 'At Risk', className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' },
};

export default function ClientCard({
  name,
  lastActivity,
  goalsCompleted,
  totalGoals,
  status,
  initials,
  unreadMessages,
  onClick,
}: ClientCardProps) {
  const statusInfo = statusConfig[status];
  const progressPercent = totalGoals > 0 ? (goalsCompleted / totalGoals) * 100 : 0;

  return (
    <Card 
      className="hover-elevate active-elevate-2 cursor-pointer transition-shadow"
      onClick={onClick}
      data-testid={`card-client-${name.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="h-12 w-12">
            <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-lg truncate" data-testid={`text-client-name`}>{name}</h3>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span className="truncate">{lastActivity}</span>
            </div>
          </div>
        </div>
        <Badge className={`${statusInfo.className} shrink-0`} data-testid="badge-status">
          {statusInfo.label}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1 text-muted-foreground">
              <TrendingUp className="h-4 w-4" />
              <span>Goal Progress</span>
            </div>
            <span className="font-medium" data-testid="text-goals">{goalsCompleted}/{totalGoals}</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
              data-testid="progress-goals"
            />
          </div>
        </div>
        {unreadMessages !== undefined && unreadMessages > 0 && (
          <div className="flex items-center gap-2 text-sm">
            <MessageSquare className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">
              {unreadMessages} unread {unreadMessages === 1 ? 'message' : 'messages'}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
