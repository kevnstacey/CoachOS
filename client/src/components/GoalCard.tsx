import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, MoreVertical, Flag } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface GoalCardProps {
  id: string;
  title: string;
  dueDate?: string;
  priority?: 'low' | 'medium' | 'high';
  completed?: boolean;
  onToggle?: (id: string, completed: boolean) => void;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}

const priorityConfig = {
  low: { label: 'Low', className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  medium: { label: 'Medium', className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' },
  high: { label: 'High', className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
};

export default function GoalCard({
  id,
  title,
  dueDate,
  priority,
  completed = false,
  onToggle,
  onEdit,
  onDelete,
}: GoalCardProps) {
  const [isCompleted, setIsCompleted] = useState(completed);

  const handleToggle = (checked: boolean) => {
    setIsCompleted(checked);
    onToggle?.(id, checked);
    console.log(`Goal ${id} ${checked ? 'completed' : 'uncompleted'}`);
  };

  return (
    <Card className={`${isCompleted ? 'opacity-60' : ''} transition-opacity`} data-testid={`card-goal-${id}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <Checkbox
            checked={isCompleted}
            onCheckedChange={handleToggle}
            className="mt-1"
            data-testid={`checkbox-goal-${id}`}
          />
          <div className="flex-1 min-w-0">
            <p className={`font-medium ${isCompleted ? 'line-through text-muted-foreground' : ''}`} data-testid="text-goal-title">
              {title}
            </p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {dueDate && (
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  <span data-testid="text-goal-due">{dueDate}</span>
                </div>
              )}
              {priority && (
                <Badge variant="outline" className={`${priorityConfig[priority].className} text-xs`} data-testid="badge-priority">
                  <Flag className="h-3 w-3 mr-1" />
                  {priorityConfig[priority].label}
                </Badge>
              )}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" data-testid="button-goal-menu">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => {
                onEdit?.(id);
                console.log(`Edit goal ${id}`);
              }} data-testid="menu-edit">
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => {
                  onDelete?.(id);
                  console.log(`Delete goal ${id}`);
                }}
                className="text-destructive"
                data-testid="menu-delete"
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
