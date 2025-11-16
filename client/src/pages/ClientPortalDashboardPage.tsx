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
  Target,
  MessageSquare,
  BookOpen,
  Sparkles,
  BarChart3,
  Moon,
  Sun,
  Heart,
  Dumbbell,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { ClientDashboard } from '@/components/ClientDashboard';
import { ClientGoalsView } from '@/components/ClientGoalsView';
import { ClientMessagesView } from '@/components/ClientMessagesView';
import { ClientCheckInsView } from '@/components/ClientCheckInsView';
import { ClientAICompanion } from '@/components/ClientAICompanion';
import { ClientResourcesView } from '@/components/ClientResourcesView';
import ClientExercisesView from '@/components/ClientExercisesView';

const menuItems = [
  { title: 'Dashboard', icon: BarChart3, url: '/client/dashboard' },
  { title: 'Goals', icon: Target, url: '/client/goals' },
  { title: 'Messages', icon: MessageSquare, url: '/client/messages' },
  { title: 'Check-Ins', icon: Heart, url: '/client/check-ins' },
  { title: 'AI Companion', icon: Sparkles, url: '/client/ai-companion' },
  { title: 'Resources', icon: BookOpen, url: '/client/resources' },
  { title: 'Exercises', icon: Dumbbell, url: '/client/exercises' },
];

export default function ClientPortalDashboardPage() {
  const [darkMode, setDarkMode] = useState(false);
  const [match, params] = useRoute('/client/:section');
  const activeSection = params?.section || 'dashboard';
  const { user } = useAuth();
  
  console.log('[ClientDashboard] Render - match:', match, 'params:', params, 'activeSection:', activeSection, 'window.location.pathname:', window.location.pathname);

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
                <p className="text-xs text-muted-foreground">My Journey</p>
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
                        <Link href={item.url} data-testid={`link-${item.title.toLowerCase().replace(' ', '-')}`}>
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
              <h1 className="text-2xl font-bold" data-testid="heading-current-section">
                {activeSection === 'dashboard' && 'Dashboard'}
                {activeSection === 'goals' && 'My Goals'}
                {activeSection === 'messages' && 'Messages'}
                {activeSection === 'check-ins' && 'Check-Ins'}
                {activeSection === 'ai-companion' && 'AI Companion'}
                {activeSection === 'resources' && 'Resources'}
                {activeSection === 'exercises' && 'My Exercises'}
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
                    <span className="hidden md:inline">{user?.firstName || 'You'}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem data-testid="menu-profile">Profile</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild data-testid="menu-logout">
                    <a href="/api/logout">Log out</a>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 overflow-auto p-6">
            {activeSection === 'dashboard' && <ClientDashboard />}

            {activeSection === 'goals' && <ClientGoalsView />}

            {activeSection === 'messages' && <ClientMessagesView />}

            {activeSection === 'check-ins' && <ClientCheckInsView />}

            {activeSection === 'ai-companion' && <ClientAICompanion />}

            {activeSection === 'resources' && <ClientResourcesView />}

            {activeSection === 'exercises' && <ClientExercisesView />}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
