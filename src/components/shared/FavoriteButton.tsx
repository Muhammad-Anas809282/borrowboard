import { toggleFavorite, useFavorites } from '../../lib/favorites';
import { useStore } from '../../store';
import { useToast } from './Toast';

export function FavoriteButton({ itemId, className = '' }: { itemId: string; className?: string }) {
  const { currentUser } = useStore();
  const toast = useToast();
  const me = currentUser?.id ?? '';
  const saved = useFavorites(me).has(itemId);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? 'Remove from saved' : 'Save item'}
      title={saved ? 'Saved' : 'Save'}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!me) return;
        toast.push(toggleFavorite(me, itemId) ? 'Saved to your list' : 'Removed from saved', 'info');
      }}
      className={`grid size-11 place-items-center rounded-full border border-border bg-bg shadow-sm transition-transform hover:scale-105 active:scale-95 sm:size-9 ${saved ? 'text-overdue' : 'text-muted'} ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 000-7.8z" />
      </svg>
    </button>
  );
}
