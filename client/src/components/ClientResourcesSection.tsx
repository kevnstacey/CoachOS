import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Resource } from '@shared/schema';

export default function ClientResourcesSection() {
  const { data: resources = [], isLoading } = useQuery<Resource[]>({
    queryKey: ['/api/resources/published'],
  });

  const handleViewResource = (resource: Resource) => {
    if (resource.content.startsWith('http://') || resource.content.startsWith('https://')) {
      window.open(resource.content, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold tracking-tight">Knowledge Base</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Resources and materials from your coach
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-3 bg-muted rounded w-full mb-2"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : resources.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No resources available</h3>
            <p className="text-sm text-muted-foreground text-center">
              Your coach hasn't published any resources yet
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {resources.map((resource) => (
            <Card key={resource.id} data-testid={`card-resource-${resource.id}`} className="hover-elevate">
              <CardHeader>
                <div className="flex items-start gap-2">
                  <BookOpen className="h-4 w-4 shrink-0 mt-1" />
                  <CardTitle className="text-base line-clamp-2">{resource.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {resource.description && (
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {resource.description}
                  </p>
                )}
                {resource.category && (
                  <Badge variant="secondary" className="text-xs">
                    {resource.category}
                  </Badge>
                )}
                {(resource.content.startsWith('http://') || resource.content.startsWith('https://')) ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => handleViewResource(resource)}
                    data-testid={`button-view-resource-${resource.id}`}
                  >
                    <ExternalLink className="h-3 w-3 mr-2" />
                    View Resource
                  </Button>
                ) : (
                  <div className="text-xs text-muted-foreground max-h-32 overflow-y-auto p-3 bg-muted rounded-md">
                    {resource.content.slice(0, 200)}
                    {resource.content.length > 200 && '...'}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
