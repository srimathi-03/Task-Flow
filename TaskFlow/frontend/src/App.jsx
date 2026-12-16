import axios from 'axios'
import {
  ArrowDownUp, ArrowLeft, ArrowRight, Bell, CalendarDays, Check, CheckCheck,
  CheckCircle2, ChevronDown, Circle, Clock3, Command, FileClock, Filter,
  LayoutDashboard, ListTodo, LogOut, Menu, Moon, Plus, Search,
  ShieldCheck, Sun, Tag, Target, Trash2, TrendingUp, UserRound,
  X, Zap,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import './App.css'

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' })
api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('taskflow-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

const dateKey = (date) => {
  const value = new Date(date)
  return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10)
}
const todayKey = () => dateKey(new Date())
const formatDate = (date) => date
  ? new Date(`${dateKey(date)}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  : 'No due date'
const requestError = (error) => error.response?.data?.error?.message || 'Something went wrong. Please try again.'
const emptySummary = {
  counts: { total: 0, completed: 0, pending: 0, inProgress: 0, overdue: 0 },
  completionRate: 0,
  weekly: [],
  monthly: [],
  categories: [],
}

function Toast({ toast, dismiss, theme }) {
  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(dismiss, 3600)
    return () => window.clearTimeout(timer)
  }, [toast, dismiss])

  if (!toast) return null
  return (
    <div className={`toast theme-${theme} ${toast.type || 'success'}`} role="status">
      {toast.type === 'error' ? <X size={17} /> : <Check size={17} />}
      <span>{toast.message}</span>
      <button aria-label="Dismiss notification" onClick={dismiss} type="button"><X size={15} /></button>
    </div>
  )
}

function AuthPage({ onAuthenticated }) {
  const navigate = useNavigate()
  const location = useLocation()
  const registering = location.pathname === '/register'
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post(`/auth/${registering ? 'register' : 'login'}`, values)
      window.localStorage.setItem('taskflow-token', data.token)
      onAuthenticated(data.user)
      navigate('/dashboard', { replace: true })
    } catch (requestFailure) {
      setError(requestError(requestFailure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <Link className="brand-lockup" to="/"><span className="brand-mark"><CheckCheck size={22} /></span>TASKFLOW</Link>
        <div className="auth-pitch">
          <span className="eyebrow"><Zap size={14} /> A calmer way to get things done</span>
          <h1>Make room for<br /><span>meaningful work.</span></h1>
          <p>One thoughtful workspace for your priorities, progress, and plans.</p>
        </div>
        <div className="auth-footnote"><ShieldCheck size={15} /> Your work is private and secure.</div>
      </section>
      <section className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <div className="mobile-brand"><span className="brand-mark"><CheckCheck size={21} /></span> TASKFLOW</div>
          <p className="eyebrow">{registering ? 'GET STARTED' : 'WELCOME BACK'}</p>
          <h2>{registering ? 'Create your account' : 'Sign in to your workspace'}</h2>
          <p className="muted">{registering ? 'Build a little more focus into your day.' : 'Your next clear-headed workday starts here.'}</p>
          {registering && <label>Your name<input autoComplete="name" maxLength="60" minLength="2" onChange={(event) => setValues({ ...values, name: event.target.value })} required value={values.name} /></label>}
          <label>Email address<input autoComplete="email" maxLength="254" onChange={(event) => setValues({ ...values, email: event.target.value })} required type="email" value={values.email} /></label>
          <label>Password<input autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 8 : undefined} onChange={(event) => setValues({ ...values, password: event.target.value })} required type="password" value={values.password} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" disabled={busy} type="submit">{busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
          <p className="auth-switch">{registering ? 'Already have an account?' : 'New to TASKFLOW?'} <Link to={registering ? '/login' : '/register'}>{registering ? 'Sign in' : 'Create an account'}</Link></p>
        </form>
      </section>
    </main>
  )
}

function TaskDialog({ task, onClose, onSave, busy }) {
  const [form, setForm] = useState(() => ({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'pending',
    priority: task?.priority || 'medium',
    dueDate: task?.dueDate ? dateKey(task.dueDate) : '',
    category: task?.category || 'General',
    tags: task?.tags?.join(', ') || '',
  }))
  const [error, setError] = useState('')
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const submit = async (event) => {
    event.preventDefault()
    if (task?.status !== 'completed' && form.status === 'completed' &&
      !window.confirm('Mark this task as completed?')) return
    const tags = form.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
    if (tags.length > 10) {
      setError('Use up to 10 tags.')
      return
    }
    if (tags.some((tag) => tag.length > 24)) {
      setError('Each tag must be 24 characters or fewer.')
      return
    }
    setError('')
    try {
      await onSave({
        ...form,
        dueDate: form.dueDate || null,
        tags,
      })
      onClose()
    } catch (saveError) {
      setError(requestError(saveError))
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <form className="task-dialog" onSubmit={submit}>
        <div className="dialog-heading"><div><p className="eyebrow">{task ? 'TASK DETAILS' : 'NEW TASK'}</p><h2>{task ? 'Edit task' : 'Create a task'}</h2></div><button aria-label="Close" className="icon-button" onClick={onClose} type="button"><X size={19} /></button></div>
        <label>Task name<input autoFocus maxLength="160" onChange={(event) => update('title', event.target.value)} placeholder="What needs to get done?" required value={form.title} /></label>
        <label>Description<textarea maxLength="2000" onChange={(event) => update('description', event.target.value)} placeholder="Add a few helpful details…" rows="3" value={form.description} /></label>
        <div className="form-grid">
          <label>Status<select onChange={(event) => update('status', event.target.value)} value={form.status}><option value="pending">Pending</option><option value="in-progress">In progress</option><option value="completed">Completed</option></select></label>
          <label>Priority<select onChange={(event) => update('priority', event.target.value)} value={form.priority}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
          <label>Due date<input min={todayKey()} onChange={(event) => update('dueDate', event.target.value)} type="date" value={form.dueDate} /></label>
          <label>Category<input maxLength="40" onChange={(event) => update('category', event.target.value)} placeholder="e.g. Work" value={form.category} /></label>
        </div>
        <label>Tags <span className="label-hint">Separate with commas</span><input maxLength="260" onChange={(event) => update('tags', event.target.value)} placeholder="planning, focus" value={form.tags} /></label>
        {task?.activity?.length > 0 && <div className="activity-history"><h3>Activity history</h3>{[...task.activity].reverse().slice(0, 8).map((entry, index) => <div className="activity-entry" key={`${entry.createdAt}-${index}`}><span className="activity-dot" /><span><strong>{entry.action}</strong><small>{entry.details} · {formatDate(entry.createdAt)}</small></span></div>)}</div>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="dialog-actions"><button className="button button-quiet" onClick={onClose} type="button">Cancel</button><button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : task ? 'Save changes' : 'Create task'}</button></div>
      </form>
    </div>
  )
}

function TaskItem({ task, onEdit, onDelete, onStatus }) {
  const isOverdue = task.status !== 'completed' && task.dueDate && dateKey(task.dueDate) < todayKey()
  const complete = () => {
    if (task.status !== 'completed' && !window.confirm(`Complete “${task.title}”?`)) return
    onStatus(task, task.status === 'completed' ? 'pending' : 'completed')
  }
  return (
    <article className={`task-item ${task.status === 'completed' ? 'is-completed' : ''}`}>
      <button aria-label={task.status === 'completed' ? `Reopen ${task.title}` : `Complete ${task.title}`} className={`task-check ${task.status === 'completed' ? 'checked' : ''}`} onClick={complete} type="button">
        {task.status === 'completed' ? <Check size={16} /> : <Circle size={19} />}
      </button>
      <button className="task-main" onClick={() => onEdit(task)} type="button">
        <span className="task-title">{task.title}</span>
        {task.description && <span className="task-description">{task.description}</span>}
        <span className="task-subline">
          <span className={`priority-dot priority-${task.priority}`} />{task.priority}
          <span className="subline-separator">·</span><Tag size={12} />{task.category || 'General'}
          {task.dueDate && <><span className="subline-separator">·</span><span className={isOverdue ? 'overdue-text' : ''}><CalendarDays size={12} />{formatDate(task.dueDate)}{isOverdue && ' · overdue'}</span></>}
          {task.tags?.slice(0, 2).map((tag) => <span className="task-tag" key={tag}>{tag}</span>)}
        </span>
      </button>
      <span className={`status-pill status-${task.status}`}>{task.status === 'in-progress' ? 'In progress' : task.status}</span>
      <button aria-label={`Delete ${task.title}`} className="icon-button task-delete" onClick={() => onDelete(task)} type="button"><Trash2 size={16} /></button>
    </article>
  )
}

function TaskList({ tasks, onEdit, onDelete, onStatus, emptyTitle = 'Nothing here yet', emptyText = 'Add a task to get your plans moving.' }) {
  if (!tasks.length) return <div className="empty-state"><span className="empty-icon"><ListTodo size={23} /></span><h3>{emptyTitle}</h3><p>{emptyText}</p></div>
  return <div className="task-list">{tasks.map((task) => <TaskItem key={task._id} onDelete={onDelete} onEdit={onEdit} onStatus={onStatus} task={task} />)}</div>
}

function AppLayout({ user, onLogout, theme, toggleTheme, children }) {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const nav = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/tasks', label: 'My tasks', icon: ListTodo },
    { to: '/calendar', label: 'Calendar', icon: CalendarDays },
    { to: '/analytics', label: 'Analytics', icon: TrendingUp },
    { to: '/profile', label: 'Profile', icon: UserRound },
  ]
  return (
    <div className={`app-shell theme-${theme}`}>
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <Link className="brand-lockup" onClick={() => setMobileOpen(false)} to="/dashboard"><span className="brand-mark"><CheckCheck size={21} /></span>TASKFLOW</Link>
        <div className="workspace-switch"><span className="workspace-avatar">{user.name.slice(0, 1).toUpperCase()}</span><span><strong>My workspace</strong><small>Personal space</small></span><ChevronDown size={15} /></div>
        <p className="nav-caption">WORKSPACE</p>
        <nav className="side-nav">
          {nav.map(({ to, label, icon: Icon }) => <Link className={`nav-link ${location.pathname === to ? 'active' : ''}`} key={to} onClick={() => setMobileOpen(false)} to={to}><Icon size={18} /><span>{label}</span>{to === '/tasks' && <span className="nav-shortcut"><Command size={12} />K</span>}</Link>)}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-link" onClick={toggleTheme} type="button">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}<span>Switch to {theme === 'dark' ? 'light' : 'dark'} mode</span></button>
          <div className="sidebar-user"><span className="workspace-avatar">{user.name.slice(0, 1).toUpperCase()}</span><span className="sidebar-user-text"><strong>{user.name}</strong><small>{user.email}</small></span><button aria-label="Log out" className="icon-button" onClick={onLogout} title="Log out" type="button"><LogOut size={17} /></button></div>
        </div>
      </aside>
      {mobileOpen && <button aria-label="Close navigation" className="sidebar-scrim" onClick={() => setMobileOpen(false)} type="button" />}
      <main className="main-column">
        <header className="topbar"><button aria-label="Open navigation" className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} type="button"><Menu size={21} /></button><div className="breadcrumbs">Workspace <span>/</span> <strong>{nav.find((item) => item.to === location.pathname)?.label || 'Overview'}</strong></div><div className="topbar-actions"><span className="today-date"><CalendarDays size={15} />{new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span><span className="topbar-divider" /><span className="topbar-avatar">{user.name.slice(0, 1).toUpperCase()}</span></div></header>
        <div className="content-area">{children}</div>
      </main>
    </div>
  )
}

function DashboardPage({ user, tasks, summary, loading, onAdd, onEdit, onDelete, onStatus, onNavigate }) {
  const upcoming = useMemo(() => tasks.filter((task) => task.status !== 'completed' && task.dueDate && dateKey(task.dueDate) >= todayKey() && dateKey(task.dueDate) <= dateKey(Date.now() + 7 * 86400000)), [tasks])
  const stats = [
    { label: 'Total tasks', value: summary.counts.total, icon: ListTodo, tone: 'violet', note: 'Across your workspace' },
    { label: 'Completed', value: summary.counts.completed, icon: CheckCircle2, tone: 'green', note: `${summary.completionRate}% completion rate` },
    { label: 'Pending', value: summary.counts.pending, icon: Clock3, tone: 'orange', note: 'Waiting in your queue' },
    { label: 'In progress', value: summary.counts.inProgress, icon: Zap, tone: 'blue', note: 'Moving forward now' },
    { label: 'Overdue', value: summary.counts.overdue, icon: Clock3, tone: 'orange', note: 'Ready for your attention' },
  ]
  return (
    <div className="page-stack">
      <section className="welcome-row"><div><p className="eyebrow">YOUR OVERVIEW</p><h1>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user.name.split(' ')[0]} <span className="wave">✦</span></h1><p className="muted">A little progress adds up. Here’s where things stand today.</p></div><button className="button button-primary" onClick={onAdd} type="button"><Plus size={17} /> New task</button></section>
      {upcoming.length > 0 && <div className="notice-banner"><span className="notice-icon"><Bell size={17} /></span><span><strong>{upcoming.length} upcoming {upcoming.length === 1 ? 'deadline' : 'deadlines'}</strong> — {upcoming.slice(0, 2).map((task) => task.title).join(', ')}{upcoming.length > 2 ? ` and ${upcoming.length - 2} more` : ''}</span><button className="text-button" onClick={() => onNavigate('/tasks')} type="button">View tasks <ArrowRight size={14} /></button></div>}
      <section className="stats-grid">{stats.map(({ label, value, icon: Icon, tone, note }) => <article className="stat-card" key={label}><div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon size={17} /></span></div><strong className="stat-value">{loading ? '—' : value}</strong><span className="stat-note">{note}</span></article>)}</section>
      <div className="dashboard-grid">
        <section className="panel progress-panel"><div className="panel-heading"><div><h2>Weekly activity</h2><p>Your task activity over the last 7 days</p></div><span className="chart-legend"><i /> Created <i className="legend-completed" /> Completed</span></div><div className="chart-wrap">{summary.weekly.length ? <ResponsiveContainer height="100%" width="100%"><AreaChart data={summary.weekly} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}><defs><linearGradient id="activityFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#7467f0" stopOpacity={0.22} /><stop offset="100%" stopColor="#7467f0" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="var(--line)" strokeDasharray="4 5" vertical={false} /><XAxis axisLine={false} dataKey="date" tickFormatter={(value) => new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' })} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} /><YAxis allowDecimals={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} tickLine={false} /><Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--text)' }} labelFormatter={(value) => formatDate(value)} /><Area dataKey="created" fill="url(#activityFill)" stroke="#7467f0" strokeWidth={2.5} type="monotone" /><Area dataKey="completed" fill="none" stroke="#37a981" strokeDasharray="5 4" strokeWidth={2} type="monotone" /></AreaChart></ResponsiveContainer> : <div className="chart-empty">Add tasks to see your weekly activity.</div>}</div></section>
        <section className="panel focus-panel"><div className="panel-heading"><div><h2>Completion</h2><p>Your overall momentum</p></div><Target className="panel-symbol" size={19} /></div><div className="completion-ring" style={{ '--progress': `${summary.completionRate}%` }}><div><strong>{summary.completionRate}%</strong><span>complete</span></div></div><div className="completion-meta"><span><i className="dot-complete" /> Completed</span><strong>{summary.counts.completed}</strong></div><div className="completion-meta"><span><i className="dot-open" /> Still open</span><strong>{summary.counts.total - summary.counts.completed}</strong></div></section>
      </div>
      <section className="panel recent-panel"><div className="panel-heading"><div><h2>Coming up</h2><p>Your most recently created tasks</p></div><button className="text-button" onClick={() => onNavigate('/tasks')} type="button">View all <ArrowRight size={15} /></button></div>{loading ? <div className="loading-line">Loading your tasks…</div> : <TaskList emptyTitle="A fresh start" emptyText="Create your first task and make today count." onDelete={onDelete} onEdit={onEdit} onStatus={onStatus} tasks={tasks.slice(0, 5)} />}</section>
    </div>
  )
}

function TasksPage({ tasks, loading, pagination, filters, setFilters, categories, onAdd, onEdit, onDelete, onStatus }) {
  const [searchValue, setSearchValue] = useState(filters.search || '')
  useEffect(() => {
    const timer = window.setTimeout(() => setFilters((current) => ({ ...current, search: searchValue, page: 1 })), 250)
    return () => window.clearTimeout(timer)
  }, [searchValue, setFilters])
  return (
    <div className="page-stack">
      <section className="page-heading"><div><p className="eyebrow">YOUR WORKSPACE</p><h1>My tasks</h1><p className="muted">Keep your priorities clear and your momentum steady.</p></div><button className="button button-primary" onClick={onAdd} type="button"><Plus size={17} /> New task</button></section>
      <section className="panel task-panel"><div className="filter-toolbar"><label className="search-field"><Search size={17} /><input aria-label="Search tasks" onChange={(event) => setSearchValue(event.target.value)} placeholder="Search tasks…" value={searchValue} />{searchValue && <button aria-label="Clear search" onClick={() => setSearchValue('')} type="button"><X size={14} /></button>}</label><span className="filter-separator" /><label className="select-filter"><Filter size={15} /><select aria-label="Filter by status" onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value, page: 1 }))} value={filters.status}><option value="">All statuses</option><option value="pending">Pending</option><option value="in-progress">In progress</option><option value="completed">Completed</option></select></label><label className="select-filter"><select aria-label="Filter by priority" onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value, page: 1 }))} value={filters.priority}><option value="">All priorities</option><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select></label><label className="select-filter"><select aria-label="Filter by category" onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value, page: 1 }))} value={filters.category}><option value="">All categories</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label><label className="select-filter sort-filter"><ArrowDownUp size={15} /><select aria-label="Sort tasks" onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value, page: 1 }))} value={filters.sort}><option value="-createdAt">Newest first</option><option value="createdAt">Oldest first</option><option value="dueDate">Due date</option><option value="-dueDate">Due date (latest)</option></select></label></div>
        {loading ? <div className="loading-line">Loading your tasks…</div> : <><TaskList emptyTitle={filters.search || filters.status || filters.priority || filters.category ? 'No matching tasks' : 'Nothing on your list'} emptyText={filters.search || filters.status || filters.priority || filters.category ? 'Try adjusting your search or filters.' : 'A clear plan starts with one small task.'} onDelete={onDelete} onEdit={onEdit} onStatus={onStatus} tasks={tasks} />{pagination.pages > 1 && <div className="pagination"><span>{pagination.total} tasks · Page {pagination.page} of {pagination.pages}</span><div><button className="button button-quiet" disabled={pagination.page <= 1} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))} type="button">Previous</button><button className="button button-quiet" disabled={pagination.page >= pagination.pages} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))} type="button">Next</button></div></div>}</>}
      </section>
    </div>
  )
}

function CalendarPage({ revision, onEdit, onAdd, onDelete, onStatus, setToast }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selected, setSelected] = useState(todayKey())
  const [tasks, setTasks] = useState([])
  const [loadedRequest, setLoadedRequest] = useState('')
  const monthKey = `${month.getFullYear()}-${month.getMonth()}`
  const requestKey = `${monthKey}-${revision}`
  const loading = loadedRequest !== requestKey
  useEffect(() => {
    const from = dateKey(new Date(month.getFullYear(), month.getMonth(), 1, 12))
    const to = dateKey(new Date(month.getFullYear(), month.getMonth() + 1, 0, 12))
    let active = true
    api.get(`/tasks?from=${from}&to=${to}&limit=100&sort=dueDate`).then(({ data }) => {
      if (active) {
        setTasks(data.tasks)
        setLoadedRequest(requestKey)
      }
    }).catch((error) => {
      if (active) {
        setToast({ type: 'error', message: requestError(error) })
        setLoadedRequest(requestKey)
      }
    })
    return () => { active = false }
  }, [month, requestKey, setToast])
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  while (cells.length % 7) cells.push(null)
  const selectedTasks = tasks.filter((task) => task.dueDate && dateKey(task.dueDate) === selected)
  const tasksByDay = new Set(tasks.filter((task) => task.dueDate).map((task) => dateKey(task.dueDate)))
  const shiftMonth = (amount) => {
    const nextMonth = new Date(month.getFullYear(), month.getMonth() + amount, 1)
    setMonth(nextMonth)
    setSelected(dateKey(new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 1, 12)))
  }
  return (
    <div className="page-stack">
      <section className="page-heading"><div><p className="eyebrow">PLAN AHEAD</p><h1>Calendar</h1><p className="muted">Your work, laid out one day at a time.</p></div><button className="button button-primary" onClick={onAdd} type="button"><Plus size={17} /> New task</button></section>
      <div className="calendar-layout"><section className="panel calendar-panel"><div className="calendar-heading"><div><h2>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><p>Choose a day to see what’s due</p></div><div className="month-controls"><button aria-label="Previous month" className="icon-button" onClick={() => shiftMonth(-1)} type="button"><ArrowLeft size={17} /></button><button className="button button-quiet today-button" onClick={() => { setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setSelected(todayKey()) }} type="button">Today</button><button aria-label="Next month" className="icon-button" onClick={() => shiftMonth(1)} type="button"><ArrowRight size={17} /></button></div></div><div className="calendar-grid">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}{cells.map((day, index) => { const date = day ? dateKey(new Date(month.getFullYear(), month.getMonth(), day, 12)) : ''; return <button aria-label={day ? `${month.toLocaleString(undefined, { month: 'long' })} ${day}${tasksByDay.has(date) ? ', has tasks' : ''}` : undefined} className={`calendar-cell ${!day ? 'blank' : ''} ${selected === date ? 'selected' : ''} ${date === todayKey() ? 'is-today' : ''}`} disabled={!day} key={`${date}-${index}`} onClick={() => setSelected(date)} type="button">{day && <><span>{day}</span>{tasksByDay.has(date) && <i className="calendar-dot" />}</>}</button>})}</div></section>
        <section className="panel selected-day-panel"><div className="panel-heading"><div><p className="eyebrow">SELECTED DAY</p><h2>{selected ? new Date(`${selected}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) : 'Choose a date'}</h2></div><span className="selected-date-icon"><CalendarDays size={18} /></span></div>{loading ? <div className="loading-line">Loading calendar…</div> : <TaskList emptyTitle="A clear day" emptyText="No tasks are due on this date." onDelete={onDelete} onEdit={onEdit} onStatus={onStatus} tasks={selectedTasks} />}</section>
      </div>
    </div>
  )
}

function AnalyticsPage({ summary, loading }) {
  const categories = summary.categories
  return (
    <div className="page-stack">
      <section className="page-heading"><div><p className="eyebrow">YOUR MOMENTUM</p><h1>Analytics</h1><p className="muted">Small steps, visible progress. Here’s the bigger picture.</p></div><span className="period-badge"><FileClock size={15} /> Last 6 months</span></section>
      <section className="stats-grid analytics-stats"><article className="stat-card"><div className="stat-top"><span>Completion rate</span><span className="stat-icon green"><CheckCircle2 size={17} /></span></div><strong className="stat-value">{summary.completionRate}%</strong><span className="stat-note">Of all tasks completed</span></article><article className="stat-card"><div className="stat-top"><span>Completed tasks</span><span className="stat-icon violet"><Check size={17} /></span></div><strong className="stat-value">{summary.counts.completed}</strong><span className="stat-note">A solid track record</span></article><article className="stat-card"><div className="stat-top"><span>In progress</span><span className="stat-icon blue"><Zap size={17} /></span></div><strong className="stat-value">{summary.counts.inProgress}</strong><span className="stat-note">Work in motion</span></article><article className="stat-card"><div className="stat-top"><span>Overdue tasks</span><span className="stat-icon orange"><Clock3 size={17} /></span></div><strong className="stat-value">{summary.counts.overdue}</strong><span className="stat-note">Ready to be rescheduled</span></article></section>
      <div className="dashboard-grid analytics-charts"><section className="panel"><div className="panel-heading"><div><h2>Monthly task activity</h2><p>Created and completed tasks over six months</p></div></div><div className="chart-wrap">{loading ? <div className="chart-empty">Loading analytics…</div> : <ResponsiveContainer height="100%" width="100%"><BarChart data={summary.monthly} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}><CartesianGrid stroke="var(--line)" strokeDasharray="4 5" vertical={false} /><XAxis axisLine={false} dataKey="month" tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} /><YAxis allowDecimals={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} tickLine={false} /><Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--text)' }} /><Bar dataKey="created" fill="#7467f0" maxBarSize={34} radius={[5, 5, 0, 0]} /><Bar dataKey="completed" fill="#37a981" maxBarSize={34} radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer>}</div></section><section className="panel"><div className="panel-heading"><div><h2>Tasks by category</h2><p>How your work is grouped</p></div></div>{categories.length ? <div className="category-breakdown">{categories.slice(0, 7).map(({ category, count }) => <div className="category-row" key={category}><span><i className="category-dot" />{category}</span><strong>{count}</strong><div className="category-track"><i style={{ width: `${Math.max(8, (count / summary.counts.total) * 100)}%` }} /></div></div>)}</div> : <div className="chart-empty">Your category insights will show here.</div>}</section></div>
    </div>
  )
}

function ProfilePage({ user, onSave }) {
  const [form, setForm] = useState({ name: user.name, email: user.email })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const updatedUser = await onSave(form)
      setForm({ name: updatedUser.name, email: updatedUser.email })
      setMessage('Your profile has been updated.')
    } catch (error) {
      setMessage(requestError(error))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="page-stack">
      <section className="page-heading"><div><p className="eyebrow">YOUR ACCOUNT</p><h1>Profile</h1><p className="muted">Manage your personal information and workspace identity.</p></div></section>
      <section className="panel profile-panel"><div className="profile-identity"><span className="profile-avatar">{user.name.slice(0, 1).toUpperCase()}</span><div><h2>{user.name}</h2><p>{user.email}</p></div></div><form className="profile-form" onSubmit={submit}><div className="profile-section-title"><div><h3>Personal information</h3><p>These details are associated with your account.</p></div></div><label>Full name<input maxLength="60" minLength="2" onChange={(event) => setForm({ ...form, name: event.target.value })} required value={form.name} /></label><label>Email address<input maxLength="254" onChange={(event) => setForm({ ...form, email: event.target.value })} required type="email" value={form.email} /></label>{message && <p className={message.includes('updated') ? 'success-message' : 'form-error'} role="status">{message}</p>}<div className="dialog-actions"><button className="button button-primary" disabled={busy || (form.name === user.name && form.email === user.email)} type="submit">{busy ? 'Saving…' : 'Save changes'}</button></div></form></section>
    </div>
  )
}

function ProtectedWorkspace({ user, onUserUpdated, onLogout, theme, toggleTheme, setToast }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [tasks, setTasks] = useState([])
  const [categories, setCategories] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 100, total: 0, pages: 0 })
  const [summary, setSummary] = useState(emptySummary)
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [dialogTask, setDialogTask] = useState(undefined)
  const [savingTask, setSavingTask] = useState(false)
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', category: '', sort: '-createdAt', page: 1 })
  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const selectedFilters = location.pathname === '/tasks'
        ? filters
        : { sort: '-createdAt', page: 1, limit: 100 }
      const query = new URLSearchParams(Object.entries(selectedFilters).filter(([, value]) => value))
      const [taskResponse, summaryResponse, categoriesResponse] = await Promise.all([
        api.get(`/tasks?${query.toString()}`),
        api.get('/tasks/summary'),
        api.get('/tasks/categories'),
      ])
      setTasks(taskResponse.data.tasks)
      setPagination(taskResponse.data.pagination)
      setSummary(summaryResponse.data)
      setCategories(categoriesResponse.data.categories)
    } catch (error) {
      if (error.response?.status === 401) onLogout()
      else setToast({ type: 'error', message: requestError(error) })
    } finally {
      setLoading(false)
    }
  }, [filters, location.pathname, onLogout, setToast])
  useEffect(() => { refresh() }, [refresh])
  const saveTask = async (values) => {
    setSavingTask(true)
    try {
      if (dialogTask?._id) await api.patch(`/tasks/${dialogTask._id}`, values)
      else await api.post('/tasks', values)
      setRevision((value) => value + 1)
      setToast({ message: dialogTask?._id ? 'Task updated.' : 'Task created.' })
      await refresh()
    } finally {
      setSavingTask(false)
    }
  }
  const deleteTask = async (task) => {
    if (!window.confirm(`Delete “${task.title}”? This cannot be undone.`)) return
    try {
      await api.delete(`/tasks/${task._id}`)
      setRevision((value) => value + 1)
      setToast({ message: 'Task deleted.' })
      await refresh()
    } catch (error) {
      setToast({ type: 'error', message: requestError(error) })
    }
  }
  const setStatus = async (task, status) => {
    try {
      await api.patch(`/tasks/${task._id}`, { status })
      setRevision((value) => value + 1)
      setToast({ message: status === 'completed' ? 'Task completed.' : 'Task reopened.' })
      await refresh()
    } catch (error) {
      setToast({ type: 'error', message: requestError(error) })
    }
  }
  const saveProfile = async (values) => {
    const { data } = await api.patch('/auth/me', values)
    onUserUpdated(data.user)
    return data.user
  }
  const common = { onAdd: () => setDialogTask(null), onDelete: deleteTask, onEdit: (task) => setDialogTask(task), onStatus: setStatus }
  return (
    <AppLayout onLogout={onLogout} theme={theme} toggleTheme={toggleTheme} user={user}>
      <Routes>
        <Route element={<DashboardPage {...common} loading={loading} onNavigate={navigate} summary={summary} tasks={tasks} user={user} />} path="/dashboard" />
        <Route element={<TasksPage {...common} categories={categories} filters={filters} loading={loading} pagination={pagination} setFilters={setFilters} tasks={tasks} />} path="/tasks" />
        <Route element={<CalendarPage {...common} revision={revision} setToast={setToast} />} path="/calendar" />
        <Route element={<AnalyticsPage loading={loading} summary={summary} />} path="/analytics" />
        <Route element={<ProfilePage onSave={saveProfile} user={user} />} path="/profile" />
        <Route element={<Navigate replace to="/dashboard" />} path="*" />
      </Routes>
      {dialogTask !== undefined && <TaskDialog busy={savingTask} onClose={() => setDialogTask(undefined)} onSave={saveTask} task={dialogTask} />}
    </AppLayout>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(Boolean(window.localStorage.getItem('taskflow-token')))
  const [toast, setToast] = useState(null)
  const [theme, setTheme] = useState(() => window.localStorage.getItem('taskflow-theme') || 'light')
  const navigate = useNavigate()
  const dismissToast = useCallback(() => setToast(null), [])
  const logout = useCallback(() => {
    window.localStorage.removeItem('taskflow-token')
    setUser(null)
    navigate('/login', { replace: true })
  }, [navigate])

  useEffect(() => {
    const token = window.localStorage.getItem('taskflow-token')
    if (!token) return
    api.get('/auth/me').then(({ data }) => setUser(data.user)).catch((error) => {
      if (error.response?.status === 401) window.localStorage.removeItem('taskflow-token')
      else setToast({ type: 'error', message: `Unable to validate your session: ${requestError(error)}` })
    }).finally(() => setCheckingAuth(false))
  }, [setToast])
  const toggleTheme = () => setTheme((current) => {
    const next = current === 'dark' ? 'light' : 'dark'
    window.localStorage.setItem('taskflow-theme', next)
    return next
  })

  if (checkingAuth) return <div className="app-loading"><span className="brand-mark"><CheckCheck size={21} /></span><p>Opening your workspace…</p></div>
  return (
    <>
      <Routes>
        <Route element={user ? <Navigate replace to="/dashboard" /> : <AuthPage onAuthenticated={setUser} />} path="/login" />
        <Route element={user ? <Navigate replace to="/dashboard" /> : <AuthPage onAuthenticated={setUser} />} path="/register" />
        <Route element={user ? <ProtectedWorkspace key={user.id} onLogout={logout} onUserUpdated={setUser} setToast={setToast} theme={theme} toggleTheme={toggleTheme} user={user} /> : <Navigate replace to="/login" />} path="/*" />
      </Routes>
      <Toast dismiss={dismissToast} theme={theme} toast={toast} />
    </>
  )
}

export default App
