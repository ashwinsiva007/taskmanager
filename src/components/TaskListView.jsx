import { Calendar, CheckCircle2, Circle, Edit3, Trash2 } from 'lucide-react';
import {
  PRIORITY_META,
  STATUS_META,
  STATUS_ORDER,
  formatDueDate,
} from '../constants';

export function TaskListView({ tasks, darkMode, onEdit, onDelete, onStatusChange }) {
  if (tasks.length === 0) {
    return (
      <div
        className={`rounded-3xl border p-12 text-center ${
          darkMode
            ? 'bg-slate-900/50 border-white/10 text-slate-400'
            : 'bg-white border-slate-200 text-slate-500'
        }`}
      >
        No tasks match your active filters.
      </div>
    );
  }

  return (
    <div
      className={`rounded-3xl border overflow-hidden ${
        darkMode
          ? 'bg-slate-900/60 border-white/10'
          : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      {/* Desktop table header */}
      <div
        className={`hidden md:grid grid-cols-12 gap-4 px-5 py-3.5 text-xs font-semibold uppercase tracking-wider border-b ${
          darkMode
            ? 'bg-white/[0.02] border-white/10 text-slate-400'
            : 'bg-slate-50 border-slate-200 text-slate-500'
        }`}
      >
        <div className="col-span-5">Task</div>
        <div className="col-span-2">Status</div>
        <div className="col-span-2">Priority</div>
        <div className="col-span-2">Due Date</div>
        <div className="col-span-1 text-right">Actions</div>
      </div>

      <div className={`divide-y ${darkMode ? 'divide-white/[0.06]' : 'divide-slate-100'}`}>
        {tasks.map((task) => {
          const isDone = task.status === 'done';
          const statusMeta = STATUS_META[task.status] || STATUS_META.todo;
          const priorityMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
          const due = formatDueDate(task.due_date);

          return (
            <div
              key={task.id}
              className={`grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 px-4 sm:px-5 py-4 items-center transition ${
                darkMode ? 'hover:bg-white/[0.025]' : 'hover:bg-slate-50/80'
              }`}
            >
              <div className="md:col-span-5 flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => onStatusChange(task, isDone ? 'todo' : 'done')}
                  className={`mt-0.5 shrink-0 cursor-pointer ${
                    isDone
                      ? 'text-emerald-400'
                      : darkMode
                      ? 'text-slate-500 hover:text-indigo-400'
                      : 'text-slate-400 hover:text-indigo-600'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>
                <div className="min-w-0">
                  <div
                    onClick={() => onEdit(task)}
                    className={`font-semibold text-sm truncate cursor-pointer ${
                      isDone ? 'line-through opacity-55' : ''
                    }`}
                  >
                    {task.title}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-md border ${
                        darkMode
                          ? 'bg-white/[0.04] border-white/10 text-slate-400'
                          : 'bg-slate-100 border-slate-200 text-slate-600'
                      }`}
                    >
                      {task.category || 'General'}
                    </span>
                    {task.description && (
                      <span className="text-xs opacity-55 truncate max-w-[220px]">
                        {task.description}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                <span className="md:hidden text-xs opacity-50">Status</span>
                <select
                  value={task.status}
                  onChange={(e) => onStatusChange(task, e.target.value)}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full border outline-none cursor-pointer ${
                    darkMode ? statusMeta.badge : statusMeta.lightBadge
                  }`}
                >
                  {STATUS_ORDER.map((s) => (
                    <option
                      key={s}
                      value={s}
                      className={darkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}
                    >
                      {STATUS_META[s].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                <span className="md:hidden text-xs opacity-50">Priority</span>
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    darkMode ? priorityMeta.pill : priorityMeta.lightPill
                  }`}
                >
                  {priorityMeta.label}
                </span>
              </div>

              <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                <span className="md:hidden text-xs opacity-50">Due</span>
                {due ? (
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      due.overdue && !isDone
                        ? 'text-rose-400'
                        : due.soon && !isDone
                        ? 'text-amber-400'
                        : 'opacity-70'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    {due.label}
                  </span>
                ) : (
                  <span className="text-xs opacity-40">—</span>
                )}
              </div>

              <div className="md:col-span-1 flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  title="Edit"
                  className={`p-2 rounded-lg transition cursor-pointer ${
                    darkMode
                      ? 'hover:bg-white/10 text-slate-400 hover:text-white'
                      : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(task)}
                  title="Delete"
                  className={`p-2 rounded-lg transition cursor-pointer ${
                    darkMode
                      ? 'hover:bg-rose-500/20 text-slate-400 hover:text-rose-400'
                      : 'hover:bg-rose-50 text-slate-500 hover:text-rose-600'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
