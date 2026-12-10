export const STATUS_META = {
  todo: {
    id: 'todo',
    label: 'To Do',
    dot: 'bg-slate-400',
    badge: 'bg-slate-500/15 text-slate-300 border-slate-500/25',
    lightBadge: 'bg-slate-100 text-slate-700 border-slate-200',
    accent: 'from-slate-500/20 to-slate-500/5',
  },
  in_progress: {
    id: 'in_progress',
    label: 'In Progress',
    dot: 'bg-indigo-400',
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    lightBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    accent: 'from-indigo-500/20 to-indigo-500/5',
  },
  review: {
    id: 'review',
    label: 'In Review',
    dot: 'bg-amber-400',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    lightBadge: 'bg-amber-50 text-amber-700 border-amber-200',
    accent: 'from-amber-500/20 to-amber-500/5',
  },
  done: {
    id: 'done',
    label: 'Done',
    dot: 'bg-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    lightBadge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    accent: 'from-emerald-500/20 to-emerald-500/5',
  },
};

export const STATUS_ORDER = ['todo', 'in_progress', 'review', 'done'];

export const PRIORITY_META = {
  low: {
    id: 'low',
    label: 'Low',
    pill: 'bg-sky-500/15 text-sky-400 border-sky-500/25',
    lightPill: 'bg-sky-50 text-sky-700 border-sky-200',
    bar: 'bg-sky-400',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    pill: 'bg-violet-500/15 text-violet-300 border-violet-500/25',
    lightPill: 'bg-violet-50 text-violet-700 border-violet-200',
    bar: 'bg-violet-400',
  },
  high: {
    id: 'high',
    label: 'High',
    pill: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    lightPill: 'bg-orange-50 text-orange-700 border-orange-200',
    bar: 'bg-orange-400',
  },
  urgent: {
    id: 'urgent',
    label: 'Urgent',
    pill: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    lightPill: 'bg-rose-50 text-rose-700 border-rose-200',
    bar: 'bg-rose-500',
  },
};

export const PRIORITY_ORDER = ['low', 'medium', 'high', 'urgent'];

export const SUGGESTED_CATEGORIES = [
  'Engineering',
  'Design',
  'Product',
  'Planning',
  'Marketing',
  'Personal',
];

export function formatDueDate(dueDate) {
  if (!dueDate) return null;
  const parsed = new Date(`${dueDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return { label: dueDate, overdue: false, soon: false };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((parsed.getTime() - today.getTime()) / 86400000);

  if (diffDays < 0) {
    return {
      label: diffDays === -1 ? 'Yesterday' : `${Math.abs(diffDays)}d overdue`,
      overdue: true,
      soon: false,
    };
  }
  if (diffDays === 0) return { label: 'Today', overdue: false, soon: true };
  if (diffDays === 1) return { label: 'Tomorrow', overdue: false, soon: true };

  return {
    label: parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    overdue: false,
    soon: diffDays <= 3,
  };
}
