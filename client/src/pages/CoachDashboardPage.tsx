import { useState } from 'react';
import { useRoute, Link } from 'wouter';
import { Button } from '@/components/ui/button';
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  Users, 
  Target, 
  MessageSquare, 
  BookOpen, 
  Settings, 
  Dumbbell,
  Sparkles,
  BarChart3,
  TrendingUp,
  Moon,
  Sun,
  Mail,
  Calendar,
} from 'lucide-react';
import ResourcesSection from '@/components/ResourcesSection';
import CoachExercisesView from '@/components/CoachExercisesView';
import CoachClientsView from '@/components/CoachClientsView';
import { CoachGoalsView } from '@/components/CoachGoalsView';
import { CoachMessagesView } from '@/components/CoachMessagesView';
import { CoachOverview } from '@/components/CoachOverview';
import CoachInvitationsView from '@/components/CoachInvitationsView';
import CoachSessionsView from '@/components/CoachSessionsView';
import { CoachAnalytics } from '@/components/CoachAnalytics';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';

const menuItems = [
  { title: 'Dashboard', icon: BarChart3, url: '/coach/dashboard' },
  { title: 'Analytics', icon: TrendingUp, url: '/coach/analytics' },
  { title: 'Clients', icon: Users, url: '/coach/clients' },
  { title: 'Sessions', icon: Calendar, url: '/coach/sessions' },
  { title: 'Goals', icon: Target, url: '/coach/goals' },
  { title: 'Messages', icon: MessageSquare, url: '/coach/messages' },
  { title: 'Invitations', icon: Mail, url: '/coach/invitations' },
  { title: 'Resources', icon: BookOpen, url: '/coach/resources' },
  { title: 'Exercises', icon: Dumbbell, url: '/coach/exercises' },
  { title: 'Settings', icon: Settings, url: '/coach/settings' },
];

export default function CoachDashboardPage() {
  const [darkMode, setDarkMode] = useState(false);
  const [match, params] = useRoute('/coach/:section');
  const activeSection = params?.section || 'dashboard';
  const { user } = useAuth();
  
  console.log('[CoachDashboard] Render - match:', match, 'params:', params, 'activeSection:', activeSection, 'window.location.pathname:', window.location.pathname);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
  };

  const style = {
    '--sidebar-width': '16rem',
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    if (!firstName && !lastName) return '?';
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <Sidebar>
          <SidebarHeader className="p-4 border-b">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h2 className="font-bold text-lg">CoachOS</h2>
                <p className="text-xs text-muted-foreground">Coach Portal</p>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Navigation</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {menuItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton asChild>
                        <Link href={item.url} data-testid={`link-${item.title.toLowerCase()}`}>
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between p-4 border-b bg-card">
            <div className="flex items-center gap-4">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <h1 className="text-2xl font-bold">
                {activeSection === 'dashboard' && 'Dashboard'}
                {activeSection === 'analytics' && 'Practice Analytics'}
                {activeSection === 'clients' && 'Client Roster'}
                {activeSection === 'sessions' && 'Strategy Sessions'}
                {activeSection === 'goals' && 'Goals'}
                {activeSection === 'messages' && 'Messages'}
                {activeSection === 'invitations' && 'Invitations'}
                {activeSection === 'resources' && 'Knowledge Base'}
                {activeSection === 'exercises' && 'Exercise Library'}
                {activeSection === 'settings' && 'Settings'}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={toggleDarkMode}
                data-testid="button-theme-toggle"
              >
                {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2" data-testid="button-profile">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {getInitials(user?.firstName || undefined, user?.lastName || undefined)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden md:inline">{user?.firstName || 'Coach'}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem data-testid="menu-profile">Profile</DropdownMenuItem>
                  <DropdownMenuItem data-testid="menu-settings">Settings</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild data-testid="menu-logout">
                    <a href="/api/logout">Log out</a>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 overflow-auto p-6">
            {activeSection === 'dashboard' && <CoachOverview />}

            {activeSection === 'analytics' && <CoachAnalytics />}

            {activeSection === 'clients' && <CoachClientsView />}

            {activeSection === 'sessions' && <CoachSessionsView />}

            {activeSection === 'goals' && <CoachGoalsView />}

            {activeSection === 'invitations' && <CoachInvitationsView />}

            {activeSection === 'resources' && <ResourcesSection />}

            {activeSection === 'exercises' && <CoachExercisesView />}

            {activeSection === 'messages' && <CoachMessagesView />}

            {activeSection === 'settings' && (
              <div className="text-center py-12">
                <Settings className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Settings section coming soon</p>
              </div>
            )}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
