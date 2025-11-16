import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Edit, Trash2, Eye, EyeOff, BookOpen, FileText, X, Upload } from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { Resource } from '@shared/schema';
import { ObjectUploader } from '@/components/ObjectUploader';
import type { UploadResult } from '@uppy/core';

const resourceFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  category: z.string().optional(),
  content: z.string().min(1, 'Content is required'),
  description: z.string().optional(),
  isPublished: z.boolean().default(false),
});

type ResourceFormData = z.infer<typeof resourceFormSchema>;

export default function ResourcesSection() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [attachments, setAttachments] = useState<Array<{ fileName: string; fileUrl: string; fileSize?: number; fileType?: string }>>([]);
  const { toast } = useToast();

  const { data: resources = [], isLoading } = useQuery<Resource[]>({
    queryKey: ['/api/resources'],
  });

  const form = useForm<ResourceFormData>({
    resolver: zodResolver(resourceFormSchema),
    defaultValues: {
      title: '',
      category: '',
      content: '',
      description: '',
      isPublished: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: ResourceFormData) => apiRequest('POST', '/api/resources', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
      setIsCreateOpen(false);
      form.reset();
      toast({
        title: 'Resource created',
        description: 'Your resource has been created successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to create resource. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ResourceFormData> }) =>
      apiRequest('PATCH', `/api/resources/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
      setEditingResource(null);
      toast({
        title: 'Resource updated',
        description: 'Your resource has been updated successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update resource. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest('DELETE', `/api/resources/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
      toast({
        title: 'Resource deleted',
        description: 'Your resource has been deleted successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to delete resource. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      apiRequest('PATCH', `/api/resources/${id}`, { isPublished: !isPublished }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
    },
  });

  const handleSubmit = (data: ResourceFormData) => {
    const resourceData = {
      ...data,
      attachments: attachments.length > 0 ? attachments : null,
    };
    
    if (editingResource) {
      updateMutation.mutate({ id: editingResource.id, data: resourceData });
    } else {
      createMutation.mutate(resourceData);
    }
  };

  const handleEdit = (resource: Resource) => {
    setEditingResource(resource);
    setAttachments(resource.attachments || []);
    form.reset({
      title: resource.title,
      category: resource.category || '',
      content: resource.content,
      description: resource.description || '',
      isPublished: resource.isPublished,
    });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this resource?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleGetUploadParameters = async () => {
    const response = await apiRequest('POST', '/api/objects/upload');
    const data = await response.json();
    return {
      method: 'PUT' as const,
      url: data.uploadURL,
    };
  };

  const handleUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    for (const file of result.successful) {
      try {
        const response = await apiRequest('PUT', '/api/attachments', {
          fileURL: file.uploadURL,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
        });
        const data = await response.json();
        
        setAttachments(prev => [...prev, {
          fileName: data.fileName,
          fileUrl: data.objectPath,
          fileSize: data.fileSize,
          fileType: data.fileType,
        }]);

        toast({
          title: 'File uploaded',
          description: `${file.name} has been uploaded successfully.`,
        });
      } catch (error) {
        toast({
          title: 'Upload failed',
          description: `Failed to upload ${file.name}. Please try again.`,
          variant: 'destructive',
        });
      }
    }
  };

  const handleRemoveAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleCloseDialog = () => {
    setIsCreateOpen(false);
    setEditingResource(null);
    setAttachments([]);
    form.reset();
  };


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight">Knowledge Base</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Create and manage resources for your clients
          </p>
        </div>
        <Dialog open={isCreateOpen || !!editingResource} onOpenChange={(open) => !open && handleCloseDialog()}>
          <DialogTrigger asChild>
            <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-resource">
              <Plus className="h-4 w-4 mr-2" />
              New Resource
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingResource ? 'Edit Resource' : 'Create New Resource'}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Resource title" data-testid="input-resource-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category (Optional)</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., Mindfulness, Nutrition, Productivity" data-testid="input-resource-category" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Brief description of the resource"
                          className="min-h-20"
                          data-testid="input-resource-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Content</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Resource content (URL for videos/PDFs/links, article text for articles)"
                          className="min-h-32"
                          data-testid="input-resource-content"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isPublished"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          className="h-4 w-4"
                          data-testid="checkbox-resource-published"
                        />
                      </FormControl>
                      <FormLabel className="!mt-0">Publish immediately</FormLabel>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-2">
                  <FormLabel>Attachments (optional)</FormLabel>
                  <div className="space-y-2">
                    {attachments.map((attachment, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 border rounded-md"
                        data-testid={`attachment-${index}`}
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="text-sm truncate">{attachment.fileName}</span>
                          {attachment.fileSize && (
                            <span className="text-xs text-muted-foreground">
                              ({(attachment.fileSize / 1024).toFixed(1)} KB)
                            </span>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveAttachment(index)}
                          data-testid={`button-remove-attachment-${index}`}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <ObjectUploader
                      maxNumberOfFiles={5}
                      maxFileSize={10485760}
                      onGetUploadParameters={handleGetUploadParameters}
                      onComplete={handleUploadComplete}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Files
                    </ObjectUploader>
                  </div>
                </div>

                <div className="flex gap-2 justify-end pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCloseDialog}
                    data-testid="button-cancel-resource"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    data-testid="button-save-resource"
                  >
                    {editingResource ? 'Update' : 'Create'} Resource
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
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
            <h3 className="text-lg font-semibold mb-2">No resources yet</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">
              Create your first resource to share with your clients
            </p>
            <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-first-resource">
              <Plus className="h-4 w-4 mr-2" />
              Create Resource
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {resources.map((resource) => (
            <Card key={resource.id} data-testid={`card-resource-${resource.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 flex-1 min-w-0">
                    <BookOpen className="h-4 w-4 shrink-0 mt-1" />
                    <CardTitle className="text-base line-clamp-2">{resource.title}</CardTitle>
                  </div>
                  <Badge variant={resource.isPublished ? 'default' : 'secondary'} className="shrink-0">
                    {resource.isPublished ? 'Published' : 'Draft'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {resource.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {resource.description}
                  </p>
                )}
                {resource.category && (
                  <p className="text-xs text-muted-foreground">
                    Category: {resource.category}
                  </p>
                )}
                {resource.attachments && resource.attachments.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground font-medium">Attachments:</p>
                    {resource.attachments.map((attachment, idx) => (
                      <a
                        key={idx}
                        href={`/objects/${attachment.fileUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-primary hover:underline"
                        data-testid={`link-attachment-${resource.id}-${idx}`}
                      >
                        <FileText className="h-3 w-3" />
                        <span className="truncate">{attachment.fileName}</span>
                      </a>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 flex-wrap">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(resource)}
                    data-testid={`button-edit-resource-${resource.id}`}
                  >
                    <Edit className="h-3 w-3 mr-1" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => togglePublishMutation.mutate({ id: resource.id, isPublished: resource.isPublished })}
                    disabled={togglePublishMutation.isPending}
                    data-testid={`button-toggle-publish-resource-${resource.id}`}
                  >
                    {resource.isPublished ? (
                      <>
                        <EyeOff className="h-3 w-3 mr-1" />
                        Unpublish
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3 mr-1" />
                        Publish
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(resource.id)}
                    disabled={deleteMutation.isPending}
                    data-testid={`button-delete-resource-${resource.id}`}
                  >
                    <Trash2 className="h-3 w-3 mr-1" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
