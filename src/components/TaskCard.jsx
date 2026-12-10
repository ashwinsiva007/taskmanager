import { Calendar, CheckCircle2, Circle, Edit3, GripVertical, Trash2 } from 'lucide-react';
import {
  PRIORITY_META,
  STATUS_META,
  STATUS_ORDER,
  formatDueDate,
} from '../constants';

export function TaskCard({
  task,
  darkMode,
  onEdit,
  onDelete,
  onStatusChange,
  onDragStart,
}) {
  const priorityMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const due = formatDueDate(task.due_date);
  const isDone = task.status === 'done';

  return (
    <article
      draggable
      onDragStart={(e) => onDragStart(e, task)}
      className={`group rounded-2xl border p-4 transition-all duration-200 cursor-grab active:cursor-grabbing ${
        darkMode
          ? 'bg-slate-900/75 hover:bg-slate-900 border-white/[0.08] hover:border-indigo-500/40 shadow-lg shadow-black/20'
          : 'bg-white hover:bg-slate-50/80 border-slate-200/90 hover:border-indigo-300 shadow-sm hover:shadow-md'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
              darkMode ? priorityMeta.pill : priorityMeta.lightPill
            }`}
          >
            {priorityMeta.label}
          </span>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
              darkMode
                ? 'bg-white/[0.04] border-white/10 text-slate-300'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            {task.category || 'General'}
          </span>
        </div>

        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => onEdit(task)}
            title="Edit task"
            className={`p-2 sm:p-1.5 rounded-lg transition cursor-pointer ${
              darkMode
                ? 'hover:bg-white/10 text-slate-400 hover:text-white'
                : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
            }`}
          >
            <Edit3 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            title="Delete task"
            className={`p-2 sm:p-1.5 rounded-lg transition cursor-pointer ${
              darkMode
                ? 'hover:bg-rose-500/20 text-slate-400 hover:text-rose-400'
                : 'hover:bg-rose-50 text-slate-500 hover:text-rose-600'
            }`}
          >
            <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={() => onStatusChange(task, isDone ? 'todo' : 'done')}
          title={isDone ? 'Mark as To Do' : 'Mark as Done'}
          className={`mt-0.5 shrink-0 transition cursor-pointer ${
            isDone
              ? 'text-emerald-400 hover:text-emerald-300'
              : darkMode
              ? 'text-slate-500 hover:text-indigo-400'
              : 'text-slate-400 hover:text-indigo-600'
          }`}
        >
          {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
        </button>

        <div className="min-w-0 flex-1">
          <h3
            onClick={() => onEdit(task)}
            className={`text-sm font-semibold leading-snug cursor-pointer ${
              isDone ? 'line-through opacity-55' : ''
            }`}
          >
            {task.title}
          </h3>
          {task.description && (
            <p
              className={`text-xs mt-1.5 line-clamp-2 leading-relaxed ${
                darkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {task.description}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3.5 pt-3 border-t border-dashed flex items-center justify-between gap-2 border-slate-500/20">
        <div className="flex items-center gap-1.5">
          <GripVertical className="w-3.5 h-3.5 opacity-30 hidden sm:block" />
          {due ? (
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                due.overdue && !isDone
                  ? 'text-rose-400'
                  : due.soon && !isDone
                  ? 'text-amber-400'
                  : darkMode
                  ? 'text-slate-400'
                  : 'text-slate-500'
              }`}
            >
              <Calendar className="w-3 h-3" />
              {due.label}
            </span>
          ) : (
            <span className="text-[11px] opacity-40">No due date</span>
          )}
        </div>

        {/* Mobile / quick status switcher */}
        <select
          aria-label="Change task status"
          value={task.status}
          onChange={(e) => onStatusChange(task, e.target.value)}
          className={`text-[11px] font-medium px-2 py-1 rounded-lg border outline-none cursor-pointer ${
            darkMode
              ? 'bg-slate-950/70 border-white/10 text-slate-300'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}
