import { PRIORITY_META, PRIORITY_ORDER, STATUS_META, STATUS_ORDER } from '../constants';

export function AnalyticsView({ tasks, darkMode }) {
  const total = tasks.length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const completionPct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  const categoryCounts = tasks.reduce((acc, task) => {
    const cat = task.category || 'General';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});
  const sortedCategories = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Status breakdown */}
      <div
        className={`rounded-3xl border p-6 ${
          darkMode ? 'bg-slate-900/65 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <h3 className="font-display text-base font-bold mb-1">Workflow Distribution</h3>
        <p className="text-xs opacity-60 mb-5">Tasks across each stage</p>
        <div className="space-y-4">
          {STATUS_ORDER.map((status) => {
            const count = tasks.filter((t) => t.status === status).length;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            const meta = STATUS_META[status];
            return (
              <div key={status}>
                <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                  <span className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  <span className="opacity-75">
                    {count} ({pct}%)
                  </span>
                </div>
                <div
                  className={`h-2 rounded-full overflow-hidden ${
                    darkMode ? 'bg-white/[0.06]' : 'bg-slate-100'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${meta.dot}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Priority breakdown */}
      <div
        className={`rounded-3xl border p-6 ${
          darkMode ? 'bg-slate-900/65 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <h3 className="font-display text-base font-bold mb-1">Priority Load</h3>
        <p className="text-xs opacity-60 mb-5">Active urgency profile</p>
        <div className="space-y-4">
          {PRIORITY_ORDER.map((priority) => {
            const count = tasks.filter((t) => t.priority === priority).length;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            const meta = PRIORITY_META[priority];
            return (
              <div key={priority}>
                <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                  <span>{meta.label}</span>
                  <span className="opacity-75">
                    {count} ({pct}%)
                  </span>
                </div>
                <div
                  className={`h-2 rounded-full overflow-hidden ${
                    darkMode ? 'bg-white/[0.06]' : 'bg-slate-100'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${meta.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Completion & categories */}
      <div
        className={`rounded-3xl border p-6 flex flex-col justify-between ${
          darkMode ? 'bg-slate-900/65 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div>
          <h3 className="font-display text-base font-bold mb-1">Completion & Categories</h3>
          <p className="text-xs opacity-60 mb-5">Overall sprint velocity</p>

          <div
            className={`p-4 rounded-2xl border mb-5 ${
              darkMode
                ? 'bg-indigo-500/10 border-indigo-500/20'
                : 'bg-indigo-50 border-indigo-200'
            }`}
          >
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Completion Rate
              </span>
              <span className="font-display text-2xl font-extrabold">{completionPct}%</span>
            </div>
            <div
              className={`h-2.5 rounded-full overflow-hidden mt-2.5 ${
                darkMode ? 'bg-slate-950/60' : 'bg-white'
              }`}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider opacity-60">
            Top Categories
          </div>
          {sortedCategories.length === 0 ? (
            <div className="text-xs opacity-50">No tasks created yet</div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {sortedCategories.map(([cat, count]) => (
                <span
                  key={cat}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border ${
                    darkMode
                      ? 'bg-white/[0.04] border-white/10 text-slate-200'
                      : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  <span>{cat}</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-400 text-[10px] font-bold">
                    {count}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
