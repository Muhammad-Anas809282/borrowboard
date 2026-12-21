import type { Category } from '../../types/borrowboard';
import { IconBall, IconBook, IconCpu, IconDots, IconFlask, IconPen } from './Icons';

const MAP: Record<Category, { Icon: typeof IconCpu; cls: string }> = {
  Electronics: { Icon: IconCpu, cls: 'bg-lent-bg text-lent' },
  Books: { Icon: IconBook, cls: 'bg-pending-bg text-pending' },
  'Lab Gear': { Icon: IconFlask, cls: 'bg-available-bg text-available' },
  Stationery: { Icon: IconPen, cls: 'bg-returned-bg text-returned' },
  Sports: { Icon: IconBall, cls: 'bg-overdue-bg text-overdue' },
  Other: { Icon: IconDots, cls: 'bg-surface text-muted' },
};

export function CategoryIcon({ category, size = 16 }: { category: Category; size?: number }) {
  const { Icon } = MAP[category] ?? MAP.Other;
  return <Icon size={size} />;
}

/** Photo if present, otherwise a coloured category tile. */
export function CategoryTile({ category, photo, className = 'h-36' }: { category: Category; photo?: string; className?: string }) {
  const { Icon, cls } = MAP[category] ?? MAP.Other;
  if (photo) {
    return <img src={photo} alt="" className={`w-full rounded-lg object-cover ${className}`} loading="lazy" />;
  }
  return (
    <div className={`grid w-full place-items-center rounded-lg ${cls} ${className}`}>
      <Icon size={40} strokeWidth={1.5} />
    </div>
  );
}
