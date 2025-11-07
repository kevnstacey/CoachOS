import { useState } from 'react';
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
import ClientCard from './ClientCard';
import StatsCard from './StatsCard';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

const menuItems = [
  { title: 'Dashboard', icon: BarChart3, url: '#dashboard' },
  { title: 'Clients', icon: Users, url: '#clients' },
  { title: 'Goals', icon: Target, url: '#goals' },
  { title: 'Messages', icon: MessageSquare, url: '#messages' },
  { title: 'Resources', icon: BookOpen, url: '#resources' },
  { title: 'Settings', icon: Settings, url: '#settings' },
];

const mockClients = [
  { name: 'Sarah Johnson', lastActivity: '2 hours ago', goalsCompleted: 7, totalGoals: 10, status: 'active' as const, initials: 'SJ', unreadMessages: 2 },
  { name: 'Michael Chen', lastActivity: '1 day ago', goalsCompleted: 3, totalGoals: 8, status: 'inactive' as const, initials: 'MC' },
  { name: 'Emily Rodriguez', lastActivity: '5 days ago', goalsCompleted: 1, totalGoals: 6, status: 'at-risk' as const, initials: 'ER', unreadMessages: 1 },
  { name: 'David Kim', lastActivity: '3 hours ago', goalsCompleted: 9, totalGoals: 12, status: 'active' as const, initials: 'DK' },
  { name: 'Jessica Martinez', lastActivity: '2 days ago', goalsCompleted: 5, totalGoals: 7, status: 'active' as const, initials: 'JM', unreadMessages: 3 },
  { name: 'Ryan Thompson', lastActivity: '1 week ago', goalsCompleted: 2, totalGoals: 10, status: 'at-risk' as const, initials: 'RT' },
];

export default function CoachDashboard() {
  const [searchQuery, setSearchQuery] = useState('');
  const [darkMode, setDarkMode] = useState(false);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
    console.log('Dark mode toggled');
  };

  const filteredClients = mockClients.filter(client =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const style = {
    '--sidebar-width': '16rem',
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
              <h1 className="text-2xl font-bold">Client Roster</h1>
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
                      <AvatarFallback className="bg-primary text-primary-foreground">JC</AvatarFallback>
                    </Avatar>
                    <span className="hidden md:inline">Jane Coach</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem data-testid="menu-profile">Profile</DropdownMenuItem>
                  <DropdownMenuItem data-testid="menu-settings">Settings</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem data-testid="menu-logout">Log out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatsCard
                title="Total Clients"
                value={24}
                icon={Users}
                trend={{ value: '+12% this month', positive: true }}
              />
              <StatsCard
                title="Active Goals"
                value={156}
                icon={Target}
                trend={{ value: '+8% this week', positive: true }}
              />
              <StatsCard
                title="Check-in Rate"
                value="87%"
                icon={BarChart3}
                trend={{ value: '-3% this week', positive: false }}
              />
              <StatsCard
                title="Messages"
                value={42}
                icon={MessageSquare}
                description="12 unread"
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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredClients.map((client) => (
                <ClientCard
                  key={client.name}
                  {...client}
                  onClick={() => console.log('Clicked client:', client.name)}
                />
              ))}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
