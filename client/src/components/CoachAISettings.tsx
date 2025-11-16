import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Plus, X, Save, Info } from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import {
  Form,
  FormControl,
  FormDescription,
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

interface CoachAISettings {
  id: string;
  coachId: string;
  globalPrompt: string | null;
  methodology: string | null;
  settings: {
    tone?: string;
    focusAreas?: string[];
    avoidTopics?: string[];
    customInstructions?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

const formSchema = z.object({
  globalPrompt: z.string().optional(),
  methodology: z.string().optional(),
  tone: z.string().optional(),
  focusAreas: z.array(z.string()),
  avoidTopics: z.array(z.string()),
  customInstructions: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function CoachAISettings() {
  const { toast } = useToast();
  const [newFocusArea, setNewFocusArea] = useState('');
  const [newAvoidTopic, setNewAvoidTopic] = useState('');

  const { data: settings, isLoading } = useQuery<CoachAISettings | null>({
    queryKey: ['/api/coach/ai-settings'],
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      globalPrompt: '',
      methodology: '',
      tone: 'none',
      focusAreas: [],
      avoidTopics: [],
      customInstructions: '',
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        globalPrompt: settings.globalPrompt || '',
        methodology: settings.methodology || '',
        tone: settings.settings?.tone || 'none',
        focusAreas: settings.settings?.focusAreas || [],
        avoidTopics: settings.settings?.avoidTopics || [],
        customInstructions: settings.settings?.customInstructions || '',
      });
    }
  }, [settings, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const tone = data.tone === 'none' ? null : (data.tone?.trim() || null);
      const focusAreas = data.focusAreas.length > 0 ? data.focusAreas : null;
      const avoidTopics = data.avoidTopics.length > 0 ? data.avoidTopics : null;
      const customInstructions = data.customInstructions?.trim() || null;
      
      const allSettingsNull = !tone && !focusAreas && !avoidTopics && !customInstructions;
      
      return await apiRequest('PUT', '/api/coach/ai-settings', {
        globalPrompt: data.globalPrompt?.trim() || null,
        methodology: data.methodology?.trim() || null,
        settings: allSettingsNull ? null : {
          tone,
          focusAreas,
          avoidTopics,
          customInstructions,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/ai-settings'] });
      toast({
        title: 'Settings saved',
        description: 'Your AI settings have been updated successfully.',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save AI settings',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (data: FormValues) => {
    updateMutation.mutate(data);
  };

  const addFocusArea = () => {
    const currentAreas = form.getValues('focusAreas');
    if (newFocusArea.trim() && !currentAreas.includes(newFocusArea.trim())) {
      form.setValue('focusAreas', [...currentAreas, newFocusArea.trim()]);
      setNewFocusArea('');
    }
  };

  const removeFocusArea = (area: string) => {
    const currentAreas = form.getValues('focusAreas');
    form.setValue('focusAreas', currentAreas.filter(a => a !== area));
  };

  const addAvoidTopic = () => {
    const currentTopics = form.getValues('avoidTopics');
    if (newAvoidTopic.trim() && !currentTopics.includes(newAvoidTopic.trim())) {
      form.setValue('avoidTopics', [...currentTopics, newAvoidTopic.trim()]);
      setNewAvoidTopic('');
    }
  };

  const removeAvoidTopic = (topic: string) => {
    const currentTopics = form.getValues('avoidTopics');
    form.setValue('avoidTopics', currentTopics.filter(t => t !== topic));
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-muted animate-pulse rounded" />
        <div className="grid gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold" data-testid="heading-ai-settings">AI Settings</h2>
        <p className="text-muted-foreground mt-1">
          Configure how AI assists you across CoachOS. These settings apply to session prep, client insights, and AI companion features.
        </p>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-primary mt-0.5" />
            <div className="text-sm space-y-1">
              <p className="font-medium">How AI Settings Work</p>
              <p className="text-muted-foreground">
                Your global AI settings establish the foundation for all AI-powered features. You can override these settings for individual clients to personalize their experience.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <Card data-testid="card-global-prompt">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Global AI Prompt
              </CardTitle>
              <CardDescription>
                Core instructions that shape how AI understands and responds to your coaching practice
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="globalPrompt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Global Prompt</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="e.g., You are an AI assistant helping a professional coach support their clients. Always prioritize client wellbeing, respect confidentiality, and provide actionable insights."
                        className="min-h-[100px]"
                        data-testid="input-global-prompt"
                      />
                    </FormControl>
                    <FormDescription>
                      This forms the foundation of all AI interactions
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="methodology"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Coaching Methodology</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="e.g., I use a solution-focused approach combined with elements of positive psychology and mindfulness practices."
                        className="min-h-[80px]"
                        data-testid="input-methodology"
                      />
                    </FormControl>
                    <FormDescription>
                      Describe your coaching philosophy and approach
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card data-testid="card-ai-behavior">
            <CardHeader>
              <CardTitle>AI Behavior & Tone</CardTitle>
              <CardDescription>
                Fine-tune how AI communicates and what it emphasizes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="tone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Communication Tone</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-ai-tone">
                          <SelectValue placeholder="Select tone" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none" data-testid="option-tone-none">None (Default)</SelectItem>
                        <SelectItem value="supportive" data-testid="option-tone-supportive">Supportive & Empathetic</SelectItem>
                        <SelectItem value="direct" data-testid="option-tone-direct">Direct & Action-Oriented</SelectItem>
                        <SelectItem value="reflective" data-testid="option-tone-reflective">Reflective & Thoughtful</SelectItem>
                        <SelectItem value="motivational" data-testid="option-tone-motivational">Motivational & Energizing</SelectItem>
                        <SelectItem value="analytical" data-testid="option-tone-analytical">Analytical & Data-Driven</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="focusAreas"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Focus Areas</FormLabel>
                    <div className="flex gap-2 mb-2">
                      <Input
                        value={newFocusArea}
                        onChange={(e) => setNewFocusArea(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFocusArea())}
                        placeholder="e.g., Goal achievement, Work-life balance"
                        data-testid="input-focus-area"
                      />
                      <Button
                        type="button"
                        onClick={addFocusArea}
                        variant="outline"
                        size="icon"
                        data-testid="button-add-focus-area"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {field.value.map((area, index) => (
                        <Badge key={index} variant="secondary" className="gap-1" data-testid={`badge-focus-area-${index}`}>
                          {area}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-4 w-4 p-0 hover:bg-transparent hover:text-destructive"
                            onClick={() => removeFocusArea(area)}
                            data-testid={`button-remove-focus-area-${index}`}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                    <FormDescription>
                      Topics and themes AI should emphasize in insights
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="avoidTopics"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Topics to Avoid</FormLabel>
                    <div className="flex gap-2 mb-2">
                      <Input
                        value={newAvoidTopic}
                        onChange={(e) => setNewAvoidTopic(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addAvoidTopic())}
                        placeholder="e.g., Politics, Religion"
                        data-testid="input-avoid-topic"
                      />
                      <Button
                        type="button"
                        onClick={addAvoidTopic}
                        variant="outline"
                        size="icon"
                        data-testid="button-add-avoid-topic"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {field.value.map((topic, index) => (
                        <Badge key={index} variant="destructive" className="gap-1" data-testid={`badge-avoid-topic-${index}`}>
                          {topic}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-4 w-4 p-0 hover:bg-transparent hover:text-destructive-foreground/80"
                            onClick={() => removeAvoidTopic(topic)}
                            data-testid={`button-remove-avoid-topic-${index}`}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                    <FormDescription>
                      Sensitive topics AI should not reference in suggestions
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card data-testid="card-custom-instructions">
            <CardHeader>
              <CardTitle>Custom Instructions</CardTitle>
              <CardDescription>
                Additional guidelines for AI-generated content
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="customInstructions"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="e.g., Always suggest practical exercises, reference evidence-based techniques, avoid jargon"
                        className="min-h-[100px]"
                        data-testid="input-custom-instructions"
                      />
                    </FormControl>
                    <FormDescription>
                      Specific instructions for AI behavior and content generation
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Button
              type="submit"
              disabled={updateMutation.isPending}
              data-testid="button-save-settings"
            >
              <Save className="h-4 w-4 mr-2" />
              {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
