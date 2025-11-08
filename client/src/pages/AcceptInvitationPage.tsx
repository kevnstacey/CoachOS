import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle2, XCircle, Mail, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { OnboardingWizard } from '@/components/OnboardingWizard';

export default function AcceptInvitationPage() {
  const [, setLocation] = useLocation();
  const { user, isLoading: authLoading } = useAuth();
  const [showOnboarding, setShowOnboarding] = useState(false);
  
  const invitationCode = new URLSearchParams(window.location.search).get('code');

  const { data: invitation, isLoading, error } = useQuery({
    queryKey: ['/api/invitations/code', invitationCode],
    queryFn: async () => {
      const res = await fetch(`/api/invitations/code/${invitationCode}`);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to load invitation');
      }
      return res.json();
    },
    enabled: !!invitationCode,
  });

  const acceptMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/invitations/${invitationCode}/accept`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      setShowOnboarding(true);
    },
  });

  const handleAccept = () => {
    if (user) {
      acceptMutation.mutate();
    } else {
      window.location.href = `/api/login?redirect=/accept-invitation?code=${invitationCode}`;
    }
  };

  const handleOnboardingComplete = () => {
    setLocation('#/client/dashboard');
  };

  if (!invitationCode) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-destructive" />
              Invalid Invitation
            </CardTitle>
            <CardDescription>
              No invitation code provided. Please check your invitation link.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (isLoading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" data-testid="loader-invitation" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-destructive" />
              Invitation Error
            </CardTitle>
            <CardDescription>
              {(error as Error).message}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={() => setLocation('/')} data-testid="button-go-home">
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showOnboarding && acceptMutation.isSuccess) {
    return <OnboardingWizard onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Coaching Invitation
          </CardTitle>
          <CardDescription>
            You've been invited to join CoachOS
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <User className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-sm font-medium">Invited by</p>
                <p className="text-sm text-muted-foreground">{invitation?.email}</p>
              </div>
            </div>

            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                This invitation will connect you with your coach and give you access to goal tracking, 
                resources, and personalized guidance.
              </AlertDescription>
            </Alert>
          </div>

          {acceptMutation.error && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>
                {(acceptMutation.error as Error).message || 'Failed to accept invitation'}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleAccept} 
              disabled={acceptMutation.isPending}
              className="w-full"
              data-testid="button-accept-invitation"
            >
              {acceptMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {user ? 'Accept Invitation' : 'Sign In to Accept'}
            </Button>
            {!user && (
              <p className="text-xs text-center text-muted-foreground">
                You'll be redirected to sign in, then returned here to complete your profile
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
