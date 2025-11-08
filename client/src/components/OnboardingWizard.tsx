import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Loader2, ChevronRight, ChevronLeft, CheckCircle2, Target, User, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const profileSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  phoneNumber: z.string().optional(),
  bio: z.string().optional(),
});

const goalSchema = z.object({
  title: z.string().min(1, 'Goal title is required'),
  description: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']),
  dueDate: z.string().optional(),
});

type ProfileData = z.infer<typeof profileSchema>;
type GoalData = z.infer<typeof goalSchema>;

interface OnboardingWizardProps {
  onComplete: () => void;
}

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState(1);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [goals, setGoals] = useState<GoalData[]>([]);
  const { toast } = useToast();

  const profileForm = useForm<ProfileData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      phoneNumber: '',
      bio: '',
    },
  });

  const goalForm = useForm<GoalData>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'medium',
      dueDate: '',
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileData) => {
      return apiRequest('PATCH', '/api/profile', data);
    },
  });

  const createGoalMutation = useMutation({
    mutationFn: async (goal: GoalData) => {
      return apiRequest('POST', '/api/client/goals', goal);
    },
  });

  const handleProfileSubmit = async (data: ProfileData) => {
    try {
      await updateProfileMutation.mutateAsync(data);
      setProfileData(data);
      setStep(2);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update profile',
        variant: 'destructive',
      });
    }
  };

  const handleAddGoal = async (data: GoalData) => {
    setGoals([...goals, data]);
    goalForm.reset();
    toast({
      title: 'Goal Added',
      description: 'You can add more goals or continue to finish',
    });
  };

  const handleFinish = async () => {
    try {
      for (const goal of goals) {
        await createGoalMutation.mutateAsync(goal);
      }
      
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/client/goals'] });
      
      toast({
        title: 'Welcome to CoachOS!',
        description: 'Your profile has been set up successfully',
      });
      
      onComplete();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create goals',
        variant: 'destructive',
      });
    }
  };

  const handleSkipGoals = () => {
    onComplete();
  };

  const totalSteps = 2;
  const progress = (step / totalSteps) * 100;

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full">
        <CardHeader>
          <div className="flex items-center justify-between mb-2">
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Welcome to CoachOS
            </CardTitle>
            <span className="text-sm text-muted-foreground">Step {step} of {totalSteps}</span>
          </div>
          <Progress value={progress} className="h-2" />
          <CardDescription className="mt-2">
            {step === 1 && 'Complete your profile to get started'}
            {step === 2 && 'Set your initial goals (optional)'}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {step === 1 && (
            <form onSubmit={profileForm.handleSubmit(handleProfileSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    {...profileForm.register('firstName')}
                    data-testid="input-firstname"
                  />
                  {profileForm.formState.errors.firstName && (
                    <p className="text-sm text-destructive">{profileForm.formState.errors.firstName.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    {...profileForm.register('lastName')}
                    data-testid="input-lastname"
                  />
                  {profileForm.formState.errors.lastName && (
                    <p className="text-sm text-destructive">{profileForm.formState.errors.lastName.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  {...profileForm.register('phoneNumber')}
                  data-testid="input-phone"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">About You</Label>
                <Textarea
                  id="bio"
                  rows={4}
                  placeholder="Tell your coach a bit about yourself..."
                  {...profileForm.register('bio')}
                  data-testid="input-bio"
                />
              </div>

              <div className="flex justify-end">
                <Button 
                  type="submit" 
                  disabled={updateProfileMutation.isPending}
                  data-testid="button-continue-profile"
                >
                  {updateProfileMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Continue
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-6">
              {goals.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-medium flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Your Goals ({goals.length})
                  </h3>
                  <div className="space-y-2">
                    {goals.map((goal, index) => (
                      <Card key={index}>
                        <CardContent className="p-4">
                          <p className="font-medium">{goal.title}</p>
                          {goal.description && (
                            <p className="text-sm text-muted-foreground mt-1">{goal.description}</p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              goal.priority === 'high' ? 'bg-destructive/10 text-destructive' :
                              goal.priority === 'medium' ? 'bg-primary/10 text-primary' :
                              'bg-muted text-muted-foreground'
                            }`}>
                              {goal.priority}
                            </span>
                            {goal.dueDate && (
                              <span className="text-xs text-muted-foreground">
                                Target: {new Date(goal.dueDate).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={goalForm.handleSubmit(handleAddGoal)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Goal Title *</Label>
                  <Input
                    id="title"
                    placeholder="e.g., Improve work-life balance"
                    {...goalForm.register('title')}
                    data-testid="input-goal-title"
                  />
                  {goalForm.formState.errors.title && (
                    <p className="text-sm text-destructive">{goalForm.formState.errors.title.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    rows={3}
                    placeholder="Describe your goal in more detail..."
                    {...goalForm.register('description')}
                    data-testid="input-goal-description"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="priority">Priority</Label>
                    <Select
                      value={goalForm.watch('priority')}
                      onValueChange={(value) => goalForm.setValue('priority', value as 'low' | 'medium' | 'high')}
                    >
                      <SelectTrigger data-testid="select-goal-priority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dueDate">Target Date</Label>
                    <Input
                      id="dueDate"
                      type="date"
                      {...goalForm.register('dueDate')}
                      data-testid="input-goal-date"
                    />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  variant="outline" 
                  className="w-full"
                  data-testid="button-add-goal"
                >
                  Add Goal
                </Button>
              </form>
            </div>
          )}
        </CardContent>

        {step === 2 && (
          <CardFooter className="flex justify-between">
            <Button 
              variant="ghost" 
              onClick={() => setStep(1)}
              data-testid="button-back"
            >
              <ChevronLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={handleSkipGoals}
                data-testid="button-skip-goals"
              >
                Skip
              </Button>
              <Button 
                onClick={handleFinish}
                disabled={createGoalMutation.isPending}
                data-testid="button-finish-onboarding"
              >
                {createGoalMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Finish
                <CheckCircle2 className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
