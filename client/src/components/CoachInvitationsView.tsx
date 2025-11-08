import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Invitation } from '@shared/schema';
import { Mail, Copy, X, CheckCircle, Clock, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { format } from 'date-fns';

const invitationFormSchema = z.object({
  email: z.string().email('Valid email is required'),
});

type InvitationFormData = z.infer<typeof invitationFormSchema>;

export default function CoachInvitationsView() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { toast } = useToast();

  const { data: invitations = [], isLoading } = useQuery<Invitation[]>({
    queryKey: ['/api/invitations'],
  });

  const form = useForm<InvitationFormData>({
    resolver: zodResolver(invitationFormSchema),
    defaultValues: {
      email: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: InvitationFormData) => apiRequest('/api/invitations', 'POST', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/invitations'] });
      setIsCreateOpen(false);
      form.reset();
      toast({
        title: 'Invitation sent',
        description: 'The invitation has been created. Share the invitation link with your client.',
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Failed to send invitation',
        description: error.message || 'Please try again',
      });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/invitations/${id}/revoke`, 'POST'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/invitations'] });
      toast({
        title: 'Invitation revoked',
        description: 'The invitation has been revoked.',
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Failed to revoke invitation',
        description: error.message || 'Please try again',
      });
    },
  });

  const onSubmit = (data: InvitationFormData) => {
    createMutation.mutate(data);
  };

  const copyInvitationLink = (code: string) => {
    const inviteUrl = `${window.location.origin}/invite/${code}`;
    navigator.clipboard.writeText(inviteUrl);
    toast({
      title: 'Link copied',
      description: 'Invitation link copied to clipboard',
    });
  };

  const getStatusBadge = (invitation: Invitation) => {
    if (invitation.status === 'accepted') {
      return <Badge className="bg-green-500/10 text-green-500 border-green-500/20"><CheckCircle className="h-3 w-3 mr-1" /> Accepted</Badge>;
    }
    if (invitation.status === 'revoked') {
      return <Badge className="bg-red-500/10 text-red-500 border-red-500/20"><XCircle className="h-3 w-3 mr-1" /> Revoked</Badge>;
    }
    if (new Date() > new Date(invitation.expiresAt)) {
      return <Badge className="bg-gray-500/10 text-gray-500 border-gray-500/20"><Clock className="h-3 w-3 mr-1" /> Expired</Badge>;
    }
    return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20"><Clock className="h-3 w-3 mr-1" /> Pending</Badge>;
  };

  const canRevoke = (invitation: Invitation) => {
    return invitation.status === 'pending' && new Date() <= new Date(invitation.expiresAt);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Invitations</h2>
          <p className="text-muted-foreground">Invite new clients to join your practice</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-invitation">
              <Mail className="h-4 w-4 mr-2" />
              Send Invitation
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite New Client</DialogTitle>
              <DialogDescription>
                Send an invitation to a new client. They will receive a unique link to join your practice.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input placeholder="client@example.com" {...field} data-testid="input-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsCreateOpen(false)}
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit">
                    {createMutation.isPending ? 'Sending...' : 'Send Invitation'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-6 bg-muted rounded w-1/3 mb-2" />
                <div className="h-4 bg-muted rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : invitations.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Mail className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No invitations yet</h3>
            <p className="text-muted-foreground mb-4">
              Send your first invitation to start growing your client base
            </p>
            <Button onClick={() => setIsCreateOpen(true)} data-testid="button-empty-state-create">
              <Mail className="h-4 w-4 mr-2" />
              Send Your First Invitation
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {invitations.map((invitation) => (
            <Card key={invitation.id} data-testid={`card-invitation-${invitation.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      {invitation.email}
                      {getStatusBadge(invitation)}
                    </CardTitle>
                    <CardDescription>
                      Sent {format(new Date(invitation.createdAt), 'MMM d, yyyy')} • 
                      Expires {format(new Date(invitation.expiresAt), 'MMM d, yyyy')}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    {canRevoke(invitation) && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyInvitationLink(invitation.invitationCode)}
                          data-testid={`button-copy-${invitation.id}`}
                        >
                          <Copy className="h-3 w-3 mr-1" />
                          Copy Link
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => revokeMutation.mutate(invitation.id)}
                          disabled={revokeMutation.isPending}
                          data-testid={`button-revoke-${invitation.id}`}
                        >
                          <X className="h-3 w-3 mr-1" />
                          Revoke
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
