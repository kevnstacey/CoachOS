import GoalCard from '../GoalCard';

export default function GoalCardExample() {
  return (
    <div className="p-6 bg-background max-w-2xl space-y-3">
      <GoalCard
        id="1"
        title="Complete morning meditation practice for 7 consecutive days"
        dueDate="Dec 15, 2024"
        priority="high"
        onToggle={(id, completed) => console.log(`Goal ${id} toggled:`, completed)}
      />
      <GoalCard
        id="2"
        title="Read one chapter of career development book"
        dueDate="Dec 10, 2024"
        priority="medium"
      />
      <GoalCard
        id="3"
        title="Exercise for 30 minutes, 3 times this week"
        priority="low"
        completed={true}
      />
    </div>
  );
}
