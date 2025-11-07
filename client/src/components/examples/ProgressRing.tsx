import ProgressRing from '../ProgressRing';

export default function ProgressRingExample() {
  return (
    <div className="p-8 bg-background flex gap-8 justify-center flex-wrap">
      <ProgressRing progress={75} label="Goals" value="6/8" />
      <ProgressRing progress={90} label="Check-ins" value="27/30" />
      <ProgressRing progress={45} label="Exercises" value="9/20" />
    </div>
  );
}
