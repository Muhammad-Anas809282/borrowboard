const TONES = [
  'bg-lent-bg text-lent',
  'bg-available-bg text-available',
  'bg-pending-bg text-pending',
  'bg-returned-bg text-returned',
  'bg-overdue-bg text-overdue',
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({ id, name, size = 'md' }: { id: string; name: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
  const sz = size === 'sm' ? 'size-6 text-[10px]' : size === 'lg' ? 'size-11 text-base' : 'size-8 text-xs';
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-[30%] font-semibold ${sz} ${TONES[hash(id) % TONES.length]}`} aria-hidden="true">
      {initials}
    </span>
  );
}
