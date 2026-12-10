import { useEffect, useState } from 'react';
import { Calendar, Flag, Folder, X } from 'lucide-react';
import {
  PRIORITY_META,
  PRIORITY_ORDER,
  STATUS_META,
  STATUS_ORDER,
  SUGGESTED_CATEGORIES,
} from '../constants';

export function TaskModal({ isOpen, initialTask, defaultStatus, onClose, onSave, darkMode }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('todo');
  const [priority, setPriority] = useState('medium');
  const [category, setCategory] = useState('Engineering');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialTask) {
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setStatus(initialTask.status || 'todo');
      setPriority(initialTask.priority || 'medium');
      setCategory(initialTask.category || 'General');
      setDueDate(initialTask.due_date || '');
    } else {
      setTitle('');
      setDescription('');
      setStatus(defaultStatus || 'todo');
      setPriority('medium');
      setCategory('Engineering');
      setDueDate('');
    }
  }, [isOpen, initialTask, defaultStatus]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a task title');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        category: category.trim() || 'General',
        due_date: dueDate || null,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save task');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg rounded-t-3xl sm:rounded-3xl border p-5 sm:p-7 shadow-2xl transition-all max-h-[92dvh] overflow-y-auto ${
          darkMode
            ? 'bg-[#0e1320] border-white/15 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-xl font-bold">
              {initialTask ? 'Edit Task' : 'Create New Task'}
            </h2>
            <p className="text-xs opacity-60 mt-0.5">
              Synced immediately to all connected tabs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className={`p-2 rounded-xl transition cursor-pointer ${
              darkMode ? 'hover:bg-white/10 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-75">
              Task Title
            </label>
            <input
              type="text"
              autoFocus
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ship OAuth callback handler"
              className={`w-full px-4 py-2.5 rounded-xl border text-base sm:text-sm outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                darkMode
                  ? 'bg-slate-950/70 border-white/10 text-white placeholder:text-slate-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
              }`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-75">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context, acceptance criteria, or notes..."
              className={`w-full px-4 py-2.5 rounded-xl border text-base sm:text-sm outline-none resize-none focus:ring-2 focus:ring-indigo-500/50 ${
                darkMode
                  ? 'bg-slate-950/70 border-white/10 text-white placeholder:text-slate-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
              }`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-75">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-sm outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                  darkMode
                    ? 'bg-slate-950/70 border-white/10 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              >
                {STATUS_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-75">
                <Calendar className="w-3.5 h-3.5" />
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-sm outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                  darkMode
                    ? 'bg-slate-950/70 border-white/10 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-75">
              <Flag className="w-3.5 h-3.5" />
              Priority
            </label>
            <div className="grid grid-cols-4 gap-2">
              {PRIORITY_ORDER.map((p) => {
                const meta = PRIORITY_META[p];
                const active = priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-2 px-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      active
                        ? darkMode
                          ? `${meta.pill} ring-2 ring-indigo-500/50`
                          : `${meta.lightPill} ring-2 ring-indigo-500/40`
                        : darkMode
                        ? 'bg-slate-950/60 border-white/10 text-slate-400 hover:text-slate-200'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-75">
              <Folder className="w-3.5 h-3.5" />
              Category
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Engineering"
              className={`w-full px-3.5 py-2 rounded-xl border text-base sm:text-sm outline-none focus:ring-2 focus:ring-indigo-500/50 mb-2 ${
                darkMode
                  ? 'bg-slate-950/70 border-white/10 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            />
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                    category.toLowerCase() === cat.toLowerCase()
                      ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400'
                      : darkMode
                      ? 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
                      : 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                darkMode
                  ? 'border-white/10 text-slate-300 hover:bg-white/5'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-indigo-500 to-violet-500 hover:brightness-110 text-white shadow-lg shadow-indigo-500/25 transition disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
