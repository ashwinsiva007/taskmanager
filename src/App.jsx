import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Flame,
  Kanban,
  Layers,
  LayoutList,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { api, createWebSocketUrl, setStoredToken } from './api';
import { PRIORITY_META, PRIORITY_ORDER, STATUS_META, STATUS_ORDER } from './constants';
import { AuthScreen } from './components/AuthScreen';
import { TaskCard } from './components/TaskCard';
import { TaskListView } from './components/TaskListView';
import { AnalyticsView } from './components/AnalyticsView';
import { TaskModal } from './components/TaskModal';

function upsertTask(list, incoming) {
  const idx = list.findIndex((t) => t.id === incoming.id);
  if (idx === -1) return [incoming, ...list];
  const next = [...list];
  next[idx] = incoming;
  return next;
}

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('taskflow_theme') !== 'light';
    } catch {
      return true;
    }
  });
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  // Navigation & filters
  const [view, setView] = useState('board'); // 'board' | 'list' | 'analytics'
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [mobileBoardStatus, setMobileBoardStatus] = useState('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [defaultStatus, setDefaultStatus] = useState('todo');

  // Drag state
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);

  // Real-time sync state ('websocket' | 'serverless' | 'connecting')
  const [syncMode, setSyncMode] = useState('connecting');
  const [tabCount, setTabCount] = useState(1);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const searchInputRef = useRef(null);
  const broadcastRef = useRef(null);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('taskflow_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [darkMode]);

  useEffect(() => {
    function onKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Restore session on mount
  useEffect(() => {
    let active = true;
    api.auth
      .me()
      .then((res) => {
        if (active) setUser(res.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadTasks = useCallback(async () => {
    if (!user) return;
    setLoadingTasks(true);
    try {
      const res = await api.tasks.list();
      setTasks(res.tasks || []);
    } catch (err) {
      showToast(err.message || 'Failed to load tasks', 'error');
    } finally {
      setLoadingTasks(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (user) {
      loadTasks();
    } else {
      setTasks([]);
    }
  }, [user, loadTasks]);

  // Real-time sync: WebSockets on Node server, BroadcastChannel + polling on serverless (Vercel)
  useEffect(() => {
    if (!user) {
      setSyncMode('connecting');
      return undefined;
    }

    let ws;
    let reconnectTimer;
    let pollTimer;
    let closedByEffect = false;
    let wsFailures = 0;

    let channel = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('taskflow_sync');
      broadcastRef.current = channel;
      channel.onmessage = (event) => {
        const msg = event.data;
        if (!msg || msg.userId !== user.id) return;
        if (msg.type === 'task:created' && msg.task) {
          setTasks((prev) => upsertTask(prev, msg.task));
        } else if (msg.type === 'task:updated' && msg.task) {
          setTasks((prev) => upsertTask(prev, msg.task));
        } else if (msg.type === 'task:deleted' && msg.taskId) {
          setTasks((prev) => prev.filter((t) => t.id !== msg.taskId));
        }
      };
    }

    function startServerlessSync() {
      if (closedByEffect) return;
      setSyncMode('serverless');
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(async () => {
        if (document.visibilityState !== 'visible') return;
        try {
          const res = await api.tasks.list();
          if (!closedByEffect && res.tasks) {
            setTasks(res.tasks);
          }
        } catch {
          // Ignore transient polling failures
        }
      }, 5000);
    }

    function connectWs() {
      if (closedByEffect) return;
      ws = new WebSocket(createWebSocketUrl());

      ws.onopen = () => {
        wsFailures = 0;
        setSyncMode('websocket');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'connected' || msg.type === 'presence') {
            setTabCount(msg.connections || 1);
          } else if (msg.type === 'task:created' && msg.task) {
            setTasks((prev) => upsertTask(prev, msg.task));
          } else if (msg.type === 'task:updated' && msg.task) {
            setTasks((prev) => upsertTask(prev, msg.task));
          } else if (msg.type === 'task:deleted' && msg.taskId) {
            setTasks((prev) => prev.filter((t) => t.id !== msg.taskId));
          }
        } catch {
          // Ignore invalid payloads
        }
      };

      ws.onclose = () => {
        if (closedByEffect) return;
        wsFailures += 1;
        if (wsFailures >= 2) {
          startServerlessSync();
        } else {
          setSyncMode('connecting');
          reconnectTimer = setTimeout(connectWs, 2000);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    api.health()
      .then((health) => {
        if (closedByEffect) return;
        if (health?.realtime === 'serverless') {
          startServerlessSync();
        } else {
          connectWs();
        }
      })
      .catch(() => {
        if (!closedByEffect) startServerlessSync();
      });

    return () => {
      closedByEffect = true;
      clearTimeout(reconnectTimer);
      clearInterval(pollTimer);
      if (ws && ws.readyState < 2) ws.close();
      if (channel) channel.close();
      broadcastRef.current = null;
    };
  }, [user]);

  async function handleAuth(mode, credentials) {
    let res;
    if (mode === 'login') {
      res = await api.auth.login(credentials);
    } else if (mode === 'register') {
      res = await api.auth.register(credentials);
    } else {
      res = await api.auth.demo();
    }
    if (res.token) setStoredToken(res.token);
    setUser(res.user);
    showToast(`Welcome, ${res.user.name}!`, 'success');
  }

  async function handleLogout() {
    try {
      await api.auth.logout();
    } catch {
      // Ignore network errors on logout
    }
    setStoredToken(null);
    setUser(null);
    setTasks([]);
  }

  async function handleSaveTask(payload) {
    if (editingTask) {
      const res = await api.tasks.update(editingTask.id, payload);
      setTasks((prev) => upsertTask(prev, res.task));
      broadcastRef.current?.postMessage({ type: 'task:updated', userId: user.id, task: res.task });
      showToast('Task updated', 'success');
    } else {
      const res = await api.tasks.create(payload);
      setTasks((prev) => upsertTask(prev, res.task));
      broadcastRef.current?.postMessage({ type: 'task:created', userId: user.id, task: res.task });
      showToast('Task created', 'success');
    }
  }

  async function handleStatusChange(task, newStatus) {
    if (task.status === newStatus) return;
    // Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t))
    );
    try {
      const res = await api.tasks.update(task.id, { status: newStatus });
      setTasks((prev) => upsertTask(prev, res.task));
      broadcastRef.current?.postMessage({ type: 'task:updated', userId: user.id, task: res.task });
      showToast(`Moved to ${STATUS_META[newStatus].label}`, 'info');
    } catch (err) {
      setTasks((prev) => upsertTask(prev, task));
      showToast(err.message || 'Could not update status', 'error');
    }
  }

  async function handleDeleteTask(task) {
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    try {
      await api.tasks.remove(task.id);
      broadcastRef.current?.postMessage({ type: 'task:deleted', userId: user.id, taskId: task.id });
      showToast('Task deleted', 'info');
    } catch (err) {
      setTasks((prev) => upsertTask(prev, task));
      showToast(err.message || 'Could not delete task', 'error');
    }
  }

  function openCreateModal(status = 'todo') {
    setEditingTask(null);
    setDefaultStatus(status);
    setModalOpen(true);
  }

  function openEditModal(task) {
    setEditingTask(task);
    setModalOpen(true);
  }

  // Drag & drop handlers
  function handleDragStart(e, task) {
    setDraggedTaskId(task.id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(task.id));
  }

  function handleDropOnColumn(e, targetStatus) {
    e.preventDefault();
    setDragOverStatus(null);
    const idStr = e.dataTransfer.getData('text/plain') || String(draggedTaskId);
    const taskId = Number(idStr);
    setDraggedTaskId(null);
    const task = tasks.find((t) => t.id === taskId);
    if (task && task.status !== targetStatus) {
      handleStatusChange(task, targetStatus);
    }
  }

  const categories = useMemo(() => {
    const set = new Set(tasks.map((t) => t.category || 'General'));
    return ['all', ...Array.from(set).sort()];
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (categoryFilter !== 'all' && (t.category || 'General') !== categoryFilter)
        return false;
      if (q) {
        const hay = `${t.title} ${t.description || ''} ${t.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, search, priorityFilter, categoryFilter]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const inProgress = tasks.filter(
      (t) => t.status === 'in_progress' || t.status === 'review'
    ).length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const urgent = tasks.filter(
      (t) => (t.priority === 'urgent' || t.priority === 'high') && t.status !== 'done'
    ).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, inProgress, done, urgent, pct };
  }, [tasks]);

  if (authChecking) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${
          darkMode ? 'bg-[#07090f] text-slate-200' : 'bg-[#f6f7fb] text-slate-800'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 animate-pulse" />
          <span className="font-display font-bold text-lg">Loading TaskFlow...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthenticated={handleAuth} darkMode={darkMode} />;
  }

  const navItems = [
    { id: 'board', label: 'Kanban Board', icon: Kanban },
    { id: 'list', label: 'Task List', icon: LayoutList },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`min-h-screen flex relative ${
        darkMode ? 'bg-[#07090f] text-slate-100' : 'bg-[#f6f7fb] text-slate-900'
      }`}
    >
      {/* Subtle ambient background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 right-1/4 h-96 w-96 rounded-full bg-indigo-600/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/4 h-96 w-96 rounded-full bg-violet-600/10 blur-3xl" />
      </div>

      {/* Mobile sidebar backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-68 shrink-0 border-r flex flex-col justify-between p-5 transition-transform duration-300 backdrop-blur-xl ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${
          darkMode
            ? 'bg-[#0b0f1a]/95 border-white/[0.08]'
            : 'bg-white/95 border-slate-200'
        }`}
      >
        <div>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                <Layers className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="font-display font-extrabold text-lg leading-none">
                  TaskFlow
                </div>
                <div className="text-[11px] opacity-55 mt-1">Sprint Workspace</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg opacity-60 hover:opacity-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="text-[11px] font-semibold uppercase tracking-wider opacity-45 px-3 mb-2">
            Views
          </div>
          <nav className="space-y-1 mb-7">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-indigo-500/20 to-violet-500/10 text-indigo-400 border border-indigo-500/30'
                      : darkMode
                      ? 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="text-[11px] font-semibold uppercase tracking-wider opacity-45 px-3 mb-2">
            Categories
          </div>
          <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
            {categories.map((cat) => {
              const active = categoryFilter === cat;
              const count =
                cat === 'all'
                  ? tasks.length
                  : tasks.filter((t) => (t.category || 'General') === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                    active
                      ? darkMode
                        ? 'bg-white/10 text-white'
                        : 'bg-indigo-50 text-indigo-700'
                      : darkMode
                      ? 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate capitalize">
                    {cat === 'all' ? 'All Categories' : cat}
                  </span>
                  <span className="text-[11px] opacity-60">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* User footer */}
        <div
          className={`pt-4 border-t ${
            darkMode ? 'border-white/[0.08]' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ backgroundColor: user.avatar_color || '#6366f1' }}
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">{user.name}</div>
              <div className="text-[11px] opacity-55 truncate">{user.email}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              darkMode
                ? 'border-white/10 text-slate-300 hover:bg-rose-500/15 hover:text-rose-300 hover:border-rose-500/30'
                : 'border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header
          className={`sticky top-0 z-30 border-b backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-3.5 ${
            darkMode
              ? 'bg-[#07090f]/80 border-white/[0.08]'
              : 'bg-[#f6f7fb]/85 border-slate-200/80'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className={`lg:hidden p-2 rounded-xl border ${
                  darkMode
                    ? 'border-white/10 bg-white/[0.04]'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tasks... (Ctrl+K)"
                  className={`w-full pl-10 pr-4 py-2 rounded-xl border text-base sm:text-sm outline-none transition focus:ring-2 focus:ring-indigo-500/40 ${
                    darkMode
                      ? 'bg-slate-900/80 border-white/10 text-white placeholder:text-slate-500'
                      : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Live Sync pill */}
              <div
                title={
                  syncMode === 'websocket'
                    ? `Real-time WebSocket connected (${tabCount} active tab${
                        tabCount > 1 ? 's' : ''
                      })`
                    : syncMode === 'serverless'
                    ? 'Auto-Sync active (cross-tab & periodic refresh)'
                    : 'Connecting to live sync...'
                }
                className={`inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-medium border shrink-0 ${
                  syncMode !== 'connecting'
                    ? darkMode
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : darkMode
                    ? 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                    : 'bg-amber-50 border-amber-200 text-amber-700'
                }`}
              >
                {syncMode !== 'connecting' ? (
                  <>
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                    </span>
                    <Wifi className="w-3.5 h-3.5 hidden sm:block" />
                    <span className="sm:hidden">Live</span>
                    <span className="hidden sm:inline">
                      {syncMode === 'websocket'
                        ? `Live Sync${tabCount > 1 ? ` · ${tabCount} tabs` : ''}`
                        : 'Auto-Sync'}
                    </span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Syncing...</span>
                  </>
                )}
              </div>

              {/* Theme toggle */}
              <button
                type="button"
                onClick={() => setDarkMode((v) => !v)}
                aria-label="Toggle theme"
                className={`p-2.5 rounded-xl border transition cursor-pointer ${
                  darkMode
                    ? 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* New Task CTA */}
              <button
                type="button"
                onClick={() => openCreateModal('todo')}
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600 hover:brightness-110 text-white text-sm font-semibold shadow-lg shadow-indigo-500/25 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Task</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:py-6 space-y-5 sm:space-y-6 max-w-[1600px] w-full mx-auto">
          {/* Header & priority filter pills */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                {view === 'board'
                  ? 'Sprint Board'
                  : view === 'list'
                  ? 'All Tasks'
                  : 'Workspace Analytics'}
              </h1>
              <p className="text-sm opacity-60 mt-1">
                {stats.done} of {stats.total} tasks completed ({stats.pct}%)
              </p>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0 sm:flex-wrap">
              <span className="text-xs font-medium opacity-55 mr-1 shrink-0">Priority:</span>
              {['all', ...PRIORITY_ORDER].map((p) => {
                const active = priorityFilter === p;
                const label = p === 'all' ? 'All' : PRIORITY_META[p].label;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriorityFilter(p)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer shrink-0 ${
                      active
                        ? 'bg-indigo-500 text-white border-indigo-500 shadow-md shadow-indigo-500/20'
                        : darkMode
                        ? 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
                        : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {[
              {
                label: 'Total Tasks',
                value: stats.total,
                icon: Layers,
                color: 'text-indigo-400 bg-indigo-500/15',
              },
              {
                label: 'Active Work',
                value: stats.inProgress,
                icon: Clock,
                color: 'text-amber-400 bg-amber-500/15',
              },
              {
                label: 'Completed',
                value: stats.done,
                icon: CheckCircle2,
                color: 'text-emerald-400 bg-emerald-500/15',
              },
              {
                label: 'High / Urgent',
                value: stats.urgent,
                icon: Flame,
                color: 'text-rose-400 bg-rose-500/15',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className={`rounded-2xl border p-4 flex items-center justify-between ${
                    darkMode
                      ? 'bg-slate-900/60 border-white/[0.08]'
                      : 'bg-white border-slate-200/90 shadow-xs'
                  }`}
                >
                  <div>
                    <div className="text-xs font-medium opacity-60">{card.label}</div>
                    <div className="font-display text-2xl font-extrabold mt-1">
                      {card.value}
                    </div>
                  </div>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.color}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Main View Content */}
          {loadingTasks && tasks.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {STATUS_ORDER.map((s) => (
                <div
                  key={s}
                  className={`h-64 rounded-3xl border animate-pulse ${
                    darkMode
                      ? 'bg-slate-900/40 border-white/10'
                      : 'bg-white border-slate-200'
                  }`}
                />
              ))}
            </div>
          ) : tasks.length === 0 && view !== 'analytics' ? (
            <div
              className={`rounded-3xl border p-8 sm:p-12 text-center ${
                darkMode
                  ? 'bg-gradient-to-br from-slate-900/80 via-slate-900/60 to-indigo-950/40 border-white/10'
                  : 'bg-gradient-to-br from-white via-indigo-50/40 to-violet-50/40 border-slate-200 shadow-sm'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/25">
                <Sparkles className="w-6 h-6" />
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold">
                Your workspace is clean and ready
              </h2>
              <p
                className={`text-sm mt-2 max-w-md mx-auto ${
                  darkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                No default tasks here — add your first task to start organizing your
                workflow with live real-time sync.
              </p>
              <button
                type="button"
                onClick={() => openCreateModal('todo')}
                className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600 hover:brightness-110 text-white text-sm font-semibold shadow-lg shadow-indigo-500/25 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Create Your First Task
              </button>
            </div>
          ) : view === 'board' ? (
            <div className="space-y-4">
              {/* Mobile column filter strip */}
              <div className="flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {[
                  { id: 'all', label: `All (${filteredTasks.length})` },
                  ...STATUS_ORDER.map((s) => ({
                    id: s,
                    label: `${STATUS_META[s].label} (${
                      filteredTasks.filter((t) => t.status === s).length
                    })`,
                  })),
                ].map((tab) => {
                  const active = mobileBoardStatus === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMobileBoardStatus(tab.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'bg-indigo-500 text-white border-indigo-500'
                          : darkMode
                          ? 'bg-slate-900/70 border-white/10 text-slate-300'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
                {STATUS_ORDER.map((status) => {
                  const meta = STATUS_META[status];
                  const colTasks = filteredTasks.filter((t) => t.status === status);
                  const isDropTarget = dragOverStatus === status;
                  const hiddenOnMobile =
                    mobileBoardStatus !== 'all' && mobileBoardStatus !== status;

                  return (
                    <section
                      key={status}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverStatus(status);
                      }}
                      onDragLeave={() => setDragOverStatus(null)}
                      onDrop={(e) => handleDropOnColumn(e, status)}
                      className={`${
                        hiddenOnMobile ? 'hidden md:block' : ''
                      } rounded-3xl border p-3.5 transition-all min-h-[140px] md:min-h-[260px] ${
                        isDropTarget
                          ? 'ring-2 ring-indigo-500 border-indigo-500/60 bg-indigo-500/5'
                          : darkMode
                          ? 'bg-slate-900/45 border-white/[0.08]'
                          : 'bg-slate-100/70 border-slate-200/90'
                      }`}
                    >
                      <div className="flex items-center justify-between px-1.5 py-1 mb-3">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                          <h2 className="font-display text-sm font-bold">{meta.label}</h2>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              darkMode
                                ? 'bg-white/[0.06] text-slate-300'
                                : 'bg-white text-slate-600 border border-slate-200'
                            }`}
                          >
                            {colTasks.length}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => openCreateModal(status)}
                          title={`Add task to ${meta.label}`}
                          className={`p-1.5 rounded-lg transition cursor-pointer ${
                            darkMode
                              ? 'hover:bg-white/10 text-slate-400 hover:text-white'
                              : 'hover:bg-white text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-3">
                        {colTasks.length === 0 ? (
                          <div
                            className={`rounded-2xl border border-dashed py-6 md:py-8 px-4 text-center text-xs ${
                              darkMode
                                ? 'border-white/10 text-slate-500'
                                : 'border-slate-300 text-slate-400'
                            }`}
                          >
                            Drop tasks here or click + to add
                          </div>
                        ) : (
                          colTasks.map((task) => (
                            <TaskCard
                              key={task.id}
                              task={task}
                              darkMode={darkMode}
                              onEdit={openEditModal}
                              onDelete={handleDeleteTask}
                              onStatusChange={handleStatusChange}
                              onDragStart={handleDragStart}
                            />
                          ))
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          ) : view === 'list' ? (
            <TaskListView
              tasks={filteredTasks}
              darkMode={darkMode}
              onEdit={openEditModal}
              onDelete={handleDeleteTask}
              onStatusChange={handleStatusChange}
            />
          ) : (
            <AnalyticsView tasks={tasks} darkMode={darkMode} />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-xl px-2 py-1.5 flex items-center justify-around ${
          darkMode
            ? 'bg-[#0b0f1a]/95 border-white/10'
            : 'bg-white/95 border-slate-200'
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                active
                  ? 'text-indigo-400'
                  : darkMode
                  ? 'text-slate-400'
                  : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.id === 'board' ? 'Board' : item.id === 'list' ? 'List' : 'Stats'}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => openCreateModal('todo')}
          className="flex flex-col items-center gap-0.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 text-white text-[11px] font-semibold shadow-md shadow-indigo-500/25 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New</span>
        </button>
      </nav>

      {/* Create / Edit Modal */}
      <TaskModal
        isOpen={modalOpen}
        initialTask={editingTask}
        defaultStatus={defaultStatus}
        darkMode={darkMode}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-20 lg:bottom-5 right-4 sm:right-5 z-50 px-4 py-3 rounded-2xl border text-sm font-medium shadow-2xl backdrop-blur-xl transition-all ${
            toast.tone === 'error'
              ? 'bg-rose-950/90 border-rose-500/40 text-rose-200'
              : toast.tone === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : darkMode
              ? 'bg-slate-900/95 border-white/15 text-slate-100'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
