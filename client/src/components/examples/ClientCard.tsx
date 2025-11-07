import ClientCard from '../ClientCard';

export default function ClientCardExample() {
  return (
    <div className="p-6 bg-background">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl">
        <ClientCard
          name="Sarah Johnson"
          lastActivity="2 hours ago"
          goalsCompleted={7}
          totalGoals={10}
          status="active"
          initials="SJ"
          unreadMessages={2}
          onClick={() => console.log('Clicked Sarah Johnson')}
        />
        <ClientCard
          name="Michael Chen"
          lastActivity="1 day ago"
          goalsCompleted={3}
          totalGoals={8}
          status="inactive"
          initials="MC"
          onClick={() => console.log('Clicked Michael Chen')}
        />
        <ClientCard
          name="Emily Rodriguez"
          lastActivity="5 days ago"
          goalsCompleted={1}
          totalGoals={6}
          status="at-risk"
          initials="ER"
          unreadMessages={1}
          onClick={() => console.log('Clicked Emily Rodriguez')}
        />
      </div>
    </div>
  );
}
