import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BookOpen, Search, CheckCircle2, Eye, Circle, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

interface ResourceEngagement {
  id: string;
  resourceId: string;
  clientId: string;
  coachId: string;
  assignedAt: string;
  viewedAt: string | null;
  completedAt: string | null;
}

interface Resource {
  id: string;
  coachId: string;
  title: string;
  description: string | null;
  content: string;
  category: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  engagement: ResourceEngagement | null;
  attachments: Array<{ fileName: string; fileUrl: string; fileSize?: number; fileType?: string }> | null;
}

export function ClientResourcesView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const { toast } = useToast();

  const { data: resources = [], isLoading } = useQuery<Resource[]>({
    queryKey: ['/api/client/resources'],
  });

  const markViewedMutation = useMutation({
    mutationFn: async (resourceId: string) => {
      return await apiRequest('POST', `/api/client/resources/${resourceId}/view`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client/resources'] });
    },
  });

  const markCompletedMutation = useMutation({
    mutationFn: async (resourceId: string) => {
      return await apiRequest('POST', `/api/client/resources/${resourceId}/complete`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client/resources'] });
      toast({ title: 'Resource marked as completed' });
    },
    onError: () => {
      toast({ title: 'Failed to mark resource as completed', variant: 'destructive' });
    },
  });

  const handleViewResource = (resource: Resource) => {
    setSelectedResource(resource);
    if (resource.engagement && !resource.engagement.viewedAt) {
      markViewedMutation.mutate(resource.id);
    }
  };

  const handleCompleteResource = (resourceId: string) => {
    markCompletedMutation.mutate(resourceId);
  };

  const getStatusBadge = (engagement: ResourceEngagement | null) => {
    if (!engagement) return <Badge variant="outline" data-testid="badge-status-unknown">Unknown</Badge>;
    if (engagement.completedAt) return <Badge className="bg-green-500 hover:bg-green-600" data-testid="badge-status-completed"><CheckCircle2 className="h-3 w-3 mr-1" />Completed</Badge>;
    if (engagement.viewedAt) return <Badge variant="secondary" data-testid="badge-status-viewed"><Eye className="h-3 w-3 mr-1" />Viewed</Badge>;
    return <Badge variant="outline" data-testid="badge-status-assigned"><Circle className="h-3 w-3 mr-1" />Assigned</Badge>;
  };

  const categories = Array.from(new Set(resources.map(r => r.category).filter(Boolean))) as string[];

  const filteredResources = resources.filter(resource => {
    const matchesSearch = resource.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         resource.description?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' ||
                         (statusFilter === 'completed' && resource.engagement?.completedAt) ||
                         (statusFilter === 'viewed' && resource.engagement?.viewedAt && !resource.engagement?.completedAt) ||
                         (statusFilter === 'assigned' && resource.engagement && !resource.engagement?.viewedAt);
    
    const matchesCategory = categoryFilter === 'all' || resource.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  const stats = {
    total: resources.length,
    completed: resources.filter(r => r.engagement?.completedAt).length,
    viewed: resources.filter(r => r.engagement?.viewedAt && !r.engagement?.completedAt).length,
    assigned: resources.filter(r => r.engagement && !r.engagement?.viewedAt).length,
  };

  if (isLoading) {
    return (
      <div className="flex-1 overflow-auto p-6">
        <div className="space-y-6">
          <div className="h-8 w-48 bg-muted animate-pulse rounded" />
          <div className="h-96 bg-muted animate-pulse rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-6 space-y-6">
        <div>
          <h2 className="text-3xl font-bold" data-testid="heading-resources">Resources</h2>
          <p className="text-muted-foreground mt-1">Access learning materials and guidance from your coach.</p>
        </div>

        <div className="grid grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold" data-testid="stat-total-resources">{stats.total}</div>
              <p className="text-xs text-muted-foreground">Total Resources</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-500" data-testid="stat-completed">{stats.completed}</div>
              <p className="text-xs text-muted-foreground">Completed</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-blue-500" data-testid="stat-viewed">{stats.viewed}</div>
              <p className="text-xs text-muted-foreground">Viewed</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-yellow-500" data-testid="stat-assigned">{stats.assigned}</div>
              <p className="text-xs text-muted-foreground">Assigned</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search resources..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-resources"
              />
            </div>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]" data-testid="select-status-filter">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" data-testid="option-status-all">All Status</SelectItem>
              <SelectItem value="assigned" data-testid="option-status-assigned">Assigned</SelectItem>
              <SelectItem value="viewed" data-testid="option-status-viewed">Viewed</SelectItem>
              <SelectItem value="completed" data-testid="option-status-completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          {categories.length > 0 && (
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-category-filter">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" data-testid="option-category-all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category} value={category} data-testid={`option-category-${category}`}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {filteredResources.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground" data-testid="text-no-resources">
                {resources.length === 0
                  ? 'No resources assigned yet. Your coach will share learning materials with you.'
                  : 'No resources match your filters.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredResources.map((resource) => (
              <Card
                key={resource.id}
                className="hover-elevate cursor-pointer transition-all"
                onClick={() => handleViewResource(resource)}
                data-testid={`card-resource-${resource.id}`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <CardTitle className="text-xl" data-testid={`resource-title-${resource.id}`}>
                          {resource.title}
                        </CardTitle>
                        {resource.category && (
                          <Badge variant="outline" data-testid={`resource-category-${resource.id}`}>
                            {resource.category}
                          </Badge>
                        )}
                      </div>
                      {resource.description && (
                        <CardDescription data-testid={`resource-description-${resource.id}`}>
                          {resource.description}
                        </CardDescription>
                      )}
                    </div>
                    {getStatusBadge(resource.engagement)}
                  </div>
                </CardHeader>
                {resource.engagement && (
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span data-testid={`resource-assigned-${resource.id}`}>
                        Assigned {format(new Date(resource.engagement.assignedAt), 'MMM dd, yyyy')}
                      </span>
                      {resource.engagement.viewedAt && (
                        <span data-testid={`resource-viewed-${resource.id}`}>
                          Viewed {format(new Date(resource.engagement.viewedAt), 'MMM dd, yyyy')}
                        </span>
                      )}
                      {resource.engagement.completedAt && (
                        <span data-testid={`resource-completed-${resource.id}`}>
                          Completed {format(new Date(resource.engagement.completedAt), 'MMM dd, yyyy')}
                        </span>
                      )}
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!selectedResource} onOpenChange={() => setSelectedResource(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto" data-testid="dialog-resource-detail">
          {selectedResource && (
            <>
              <DialogHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <DialogTitle className="text-2xl mb-2" data-testid="dialog-resource-title">
                      {selectedResource.title}
                    </DialogTitle>
                    {selectedResource.description && (
                      <DialogDescription data-testid="dialog-resource-description">
                        {selectedResource.description}
                      </DialogDescription>
                    )}
                  </div>
                  {getStatusBadge(selectedResource.engagement)}
                </div>
              </DialogHeader>
              <div className="space-y-4">
                <div className="prose dark:prose-invert max-w-none">
                  <div className="whitespace-pre-wrap" data-testid="dialog-resource-content">
                    {selectedResource.content}
                  </div>
                </div>
                {selectedResource.attachments && selectedResource.attachments.length > 0 && (
                  <div className="space-y-2 pt-2 border-t">
                    <p className="text-sm font-medium">Resource Materials:</p>
                    <div className="space-y-1">
                      {selectedResource.attachments.map((attachment, idx) => (
                        <a
                          key={idx}
                          href={`/objects/${attachment.fileUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 p-2 border rounded-md hover:bg-accent text-sm"
                          data-testid={`link-attachment-${selectedResource.id}-${idx}`}
                        >
                          <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="truncate flex-1">{attachment.fileName}</span>
                          {attachment.fileSize && (
                            <span className="text-xs text-muted-foreground">
                              ({(attachment.fileSize / 1024).toFixed(1)} KB)
                            </span>
                          )}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {selectedResource.engagement && !selectedResource.engagement.completedAt && (
                  <Button
                    onClick={() => {
                      handleCompleteResource(selectedResource.id);
                      setSelectedResource(null);
                    }}
                    disabled={markCompletedMutation.isPending}
                    className="w-full"
                    data-testid="button-mark-completed"
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    {markCompletedMutation.isPending ? 'Marking as Completed...' : 'Mark as Completed'}
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
