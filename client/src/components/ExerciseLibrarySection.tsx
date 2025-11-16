import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { insertExerciseSchema, type Exercise } from '@shared/schema';
import { Dumbbell, Plus, Edit, Trash2, Search, FileText, X, Upload } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { z } from 'zod';
import { ObjectUploader } from '@/components/ObjectUploader';
import type { UploadResult } from '@uppy/core';

const exerciseFormSchema = insertExerciseSchema.extend({
  category: z.string().min(1, 'Category is required'),
});

type ExerciseFormData = z.infer<typeof exerciseFormSchema>;

export default function ExerciseLibrarySection() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [attachments, setAttachments] = useState<Array<{ fileName: string; fileUrl: string; fileSize?: number; fileType?: string }>>([]);
  const { toast } = useToast();

  const { data: exercises = [], isLoading } = useQuery<Exercise[]>({
    queryKey: ['/api/exercises'],
  });

  const form = useForm<ExerciseFormData>({
    resolver: zodResolver(exerciseFormSchema),
    defaultValues: {
      title: '',
      description: '',
      category: '',
      difficulty: 'beginner',
      instructions: '',
      videoUrl: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: ExerciseFormData) => apiRequest('/api/exercises', 'POST', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/exercises'] });
      setIsCreateOpen(false);
      form.reset();
      toast({
        title: 'Exercise created',
        description: 'The exercise has been added to your library.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to create exercise. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ExerciseFormData }) =>
      apiRequest(`/api/exercises/${id}`, 'PATCH', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/exercises'] });
      setEditingExercise(null);
      form.reset();
      toast({
        title: 'Exercise updated',
        description: 'The exercise has been updated successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update exercise. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/exercises/${id}`, 'DELETE'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/exercises'] });
      toast({
        title: 'Exercise deleted',
        description: 'The exercise has been removed from your library.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to delete exercise. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (data: ExerciseFormData) => {
    const exerciseData = {
      ...data,
      attachments: attachments.length > 0 ? attachments : null,
    };
    
    if (editingExercise) {
      updateMutation.mutate({ id: editingExercise.id, data: exerciseData });
    } else {
      createMutation.mutate(exerciseData);
    }
  };

  const handleEdit = (exercise: Exercise) => {
    setEditingExercise(exercise);
    setAttachments(exercise.attachments || []);
    form.reset({
      title: exercise.title,
      description: exercise.description || '',
      category: exercise.category || '',
      difficulty: exercise.difficulty,
      instructions: exercise.instructions || '',
      videoUrl: exercise.videoUrl || '',
    });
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

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this exercise?')) {
      deleteMutation.mutate(id);
    }
  };

  const categories = Array.from(new Set(exercises.map(e => e.category).filter((c): c is string => !!c)));
  const filteredExercises = exercises.filter(exercise => {
    const matchesSearch = exercise.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exercise.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || exercise.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'intermediate': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'advanced': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight">Exercise Library</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage exercises for your clients
          </p>
        </div>
        <Dialog open={isCreateOpen || !!editingExercise} onOpenChange={(open) => {
          if (!open) {
            setIsCreateOpen(false);
            setEditingExercise(null);
            setAttachments([]);
            form.reset();
          }
        }}>
          <DialogTrigger asChild>
            <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-exercise">
              <Plus className="h-4 w-4 mr-2" />
              Add Exercise
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingExercise ? 'Edit Exercise' : 'Create Exercise'}</DialogTitle>
              <DialogDescription>
                {editingExercise ? 'Update the exercise details below.' : 'Add a new exercise to your library.'}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Exercise Title</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Push-ups" {...field} data-testid="input-exercise-title" />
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
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Brief description of the exercise..."
                          {...field}
                          data-testid="input-exercise-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Strength" {...field} data-testid="input-exercise-category" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="difficulty"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Difficulty</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-exercise-difficulty">
                              <SelectValue placeholder="Select difficulty" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="beginner">Beginner</SelectItem>
                            <SelectItem value="intermediate">Intermediate</SelectItem>
                            <SelectItem value="advanced">Advanced</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="instructions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Instructions</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Step-by-step instructions..."
                          className="min-h-[120px]"
                          {...field}
                          data-testid="input-exercise-instructions"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="videoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Video URL (optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="https://..." {...field} value={field.value || ''} data-testid="input-exercise-video" />
                      </FormControl>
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

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsCreateOpen(false);
                      setEditingExercise(null);
                      setAttachments([]);
                      form.reset();
                    }}
                    data-testid="button-cancel-exercise"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    data-testid="button-save-exercise"
                  >
                    {createMutation.isPending || updateMutation.isPending ? 'Saving...' : 'Save Exercise'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search exercises..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-exercises"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[180px]" data-testid="select-filter-category">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map(category => (
              <SelectItem key={category} value={category}>{category}</SelectItem>
            ))}
          </SelectContent>
        </Select>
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
      ) : filteredExercises.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Dumbbell className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {searchQuery || categoryFilter !== 'all' ? 'No exercises found' : 'No exercises yet'}
            </h3>
            <p className="text-sm text-muted-foreground text-center">
              {searchQuery || categoryFilter !== 'all' 
                ? 'Try adjusting your search or filters' 
                : 'Create your first exercise to get started'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredExercises.map((exercise) => (
            <Card key={exercise.id} data-testid={`card-exercise-${exercise.id}`} className="hover-elevate">
              <CardHeader>
                <div className="flex items-start gap-2">
                  <Dumbbell className="h-4 w-4 shrink-0 mt-1" />
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base line-clamp-2">{exercise.title}</CardTitle>
                    {exercise.description && (
                      <CardDescription className="line-clamp-2 mt-1">
                        {exercise.description}
                      </CardDescription>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2 flex-wrap">
                  {exercise.category && (
                    <Badge variant="secondary" className="text-xs">
                      {exercise.category}
                    </Badge>
                  )}
                  <Badge variant="outline" className={`text-xs ${getDifficultyColor(exercise.difficulty)}`}>
                    {exercise.difficulty}
                  </Badge>
                </div>
                {exercise.instructions && (
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {exercise.instructions}
                  </p>
                )}
                {exercise.attachments && exercise.attachments.length > 0 && (
                  <div className="space-y-1 pt-2">
                    <p className="text-xs text-muted-foreground font-medium">Attachments:</p>
                    {exercise.attachments.map((attachment, idx) => (
                      <a
                        key={idx}
                        href={`/objects/${attachment.fileUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-primary hover:underline"
                        data-testid={`link-attachment-${exercise.id}-${idx}`}
                      >
                        <FileText className="h-3 w-3" />
                        <span className="truncate">{attachment.fileName}</span>
                      </a>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => handleEdit(exercise)}
                    data-testid={`button-edit-exercise-${exercise.id}`}
                  >
                    <Edit className="h-3 w-3 mr-1" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(exercise.id)}
                    data-testid={`button-delete-exercise-${exercise.id}`}
                  >
                    <Trash2 className="h-3 w-3" />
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
