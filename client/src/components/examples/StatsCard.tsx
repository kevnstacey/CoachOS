import StatsCard from '../StatsCard';
import { Users, TrendingUp, MessageSquare, Target } from 'lucide-react';

export default function StatsCardExample() {
  return (
    <div className="p-6 bg-background">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl">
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
          icon={TrendingUp}
          trend={{ value: '-3% this week', positive: false }}
        />
        <StatsCard
          title="Messages"
          value={42}
          icon={MessageSquare}
          description="12 unread"
        />
      </div>
    </div>
  );
}
