import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  Sparkles,
  Search,
  Plus,
  BarChart3,
  Moon,
  Sun,
} from 'lucide-react';
import ClientCard from '@/components/ClientCard';
import StatsCard from '@/components/StatsCard';
import ResourcesSection from '@/components/ResourcesSection';
import ExerciseLibrarySection from '@/components/ExerciseLibrarySection';
import CoachClientsView from '@/components/CoachClientsView';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';

const menuItems = [
  { title: 'Dashboard', icon: BarChart3, url: '#dashboard' },
  { title: 'Clients', icon: Users, url: '#clients' },
  { title: 'Goals', icon: Target, url: '#goals' },
  { title: 'Messages', icon: MessageSquare, url: '#messages' },
  { title: 'Resources', icon: BookOpen, url: '#resources' },
  { title: 'Exercises', icon: Sparkles, url: '#exercises' },
  { title: 'Settings', icon: Settings, url: '#settings' },
];

export default function CoachDashboardPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [activeSection, setActiveSection] = useState('dashboard');
  const { user } = useAuth();

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1) || 'dashboard';
      setActiveSection(hash);
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const { data: clients = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/clients'],
    enabled: !!user,
  });

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
  };

  const filteredClients = clients.filter((client: any) =>
    client.user?.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.user?.lastName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.user?.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeClients = clients.filter((c: any) => c.status === 'active').length;
  const totalGoals = clients.reduce((sum: number, c: any) => sum + (c.totalGoals || 0), 0);
  const completedGoals = clients.reduce((sum: number, c: any) => sum + (c.goalsCompleted || 0), 0);
  const checkInRate = clients.length > 0 
    ? Math.round((clients.filter((c: any) => c.recentCheckIns?.length > 0).length / clients.length) * 100)
    : 0;

  const style = {
    '--sidebar-width': '16rem',
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    if (!firstName && !lastName) return '?';
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };

  const getClientStatus = (client: any): 'active' | 'inactive' | 'at-risk' => {
    if (client.status !== 'active') return 'inactive';
    const hasRecentActivity = client.recentCheckIns && client.recentCheckIns.length > 0;
    if (!hasRecentActivity) return 'at-risk';
    return 'active';
  };

  const getLastActivity = (client: any) => {
    if (!client.recentCheckIns || client.recentCheckIns.length === 0) {
      return 'No recent activity';
    }
    const lastCheckIn = new Date(client.recentCheckIns[0].createdAt);
    const now = new Date();
    const diff = now.getTime() - lastCheckIn.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return '1 day ago';
    return `${days} days ago`;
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
                        <a href={item.url} data-testid={`link-${item.title.toLowerCase()}`}>
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </a>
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
                {activeSection === 'clients' && 'Client Roster'}
                {activeSection === 'goals' && 'Goals'}
                {activeSection === 'messages' && 'Messages'}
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
                        {getInitials(user?.firstName, user?.lastName)}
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

          <main className="flex-1 overflow-y-auto p-6 space-y-6">
            {activeSection === 'dashboard' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatsCard
                    title="Total Clients"
                    value={activeClients}
                    icon={Users}
                    trend={{ value: `${clients.length} total`, positive: true }}
                  />
                  <StatsCard
                    title="Active Goals"
                    value={totalGoals}
                    icon={Target}
                    description={`${completedGoals} completed`}
                  />
                  <StatsCard
                    title="Check-in Rate"
                    value={`${checkInRate}%`}
                    icon={BarChart3}
                    trend={{ value: 'Last 7 days', positive: checkInRate > 70 }}
                  />
                  <StatsCard
                    title="Messages"
                    value={0}
                    icon={MessageSquare}
                    description="0 unread"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search clients..."
                      className="pl-10"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      data-testid="input-search-clients"
                    />
                  </div>
                  <Button data-testid="button-add-client">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Client
                  </Button>
                </div>

                {isLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-48 bg-muted animate-pulse rounded-lg" />
                    ))}
                  </div>
                ) : filteredClients.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">No clients found</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredClients.map((client: any) => (
                      <ClientCard
                        key={client.id}
                        name={`${client.user?.firstName || ''} ${client.user?.lastName || ''}`.trim() || client.user?.email || 'Unknown'}
                        lastActivity={getLastActivity(client)}
                        goalsCompleted={client.goalsCompleted || 0}
                        totalGoals={client.totalGoals || 0}
                        status={getClientStatus(client)}
                        initials={getInitials(client.user?.firstName, client.user?.lastName)}
                        onClick={() => console.log('Clicked client:', client.id)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}

            {activeSection === 'clients' && <CoachClientsView />}

            {activeSection === 'resources' && <ResourcesSection />}

            {activeSection === 'exercises' && <ExerciseLibrarySection />}

            {activeSection === 'goals' && (
              <div className="text-center py-12">
                <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Goals section coming soon</p>
              </div>
            )}

            {activeSection === 'messages' && (
              <div className="text-center py-12">
                <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Messages section coming soon</p>
              </div>
            )}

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
