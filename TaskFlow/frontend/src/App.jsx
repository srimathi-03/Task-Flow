import { ArrowLeft, ArrowUpRight, CheckCircle2, CheckSquare2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import './App.css'

function WorkspaceHome() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100 sm:px-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl flex-col">
        <header className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-indigo-500 text-white">
            <CheckSquare2 aria-hidden="true" size={22} />
          </span>
          <span className="text-sm font-semibold tracking-[0.18em]">TASKFLOW</span>
        </header>

        <section className="my-auto max-w-2xl py-20">
          <p className="mb-5 text-sm font-medium uppercase tracking-[0.2em] text-indigo-300">
            Your work, in flow
          </p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            A clearer way to move work forward.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-400">
            Your TASKFLOW workspace is ready to take shape. The next phase will
            connect it to secure accounts and real task data.
          </p>
          <Link
            className="mt-9 inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
            to="/dashboard"
          >
            Open workspace preview
            <ArrowUpRight aria-hidden="true" size={17} />
          </Link>
        </section>

        <footer className="border-t border-slate-800 pt-5 text-sm text-slate-500">
          Built for focused, thoughtful teamwork.
        </footer>
      </div>
    </main>
  )
}

function DashboardPlaceholder() {
  const [tasks, setTasks] = useState(() => {
    const savedTasks = window.localStorage.getItem('taskflow-tasks')
    if (savedTasks) {
      try {
        return JSON.parse(savedTasks)
      } catch {
        window.localStorage.removeItem('taskflow-tasks')
      }
    }

    return [
      { id: 1, title: 'Plan the next project sprint', done: false },
      { id: 2, title: 'Review homepage copy', done: true },
      { id: 3, title: 'Prepare team update', done: false },
    ]
  })
  const [title, setTitle] = useState('')

  const saveTasks = (nextTasks) => {
    setTasks(nextTasks)
    window.localStorage.setItem('taskflow-tasks', JSON.stringify(nextTasks))
  }

  const addTask = (event) => {
    event.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle) return

    saveTasks([...tasks, { id: Date.now(), title: trimmedTitle, done: false }])
    setTitle('')
  }

  const toggleTask = (taskId) => {
    saveTasks(tasks.map((task) => (
      task.id === taskId ? { ...task, done: !task.done } : task
    )))
  }

  const deleteTask = (taskId) => {
    saveTasks(tasks.filter((task) => task.id !== taskId))
  }

  const completedCount = tasks.filter((task) => task.done).length

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100 sm:px-10">
      <div className="mx-auto max-w-3xl">
        <Link className="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white" to="/">
          <ArrowLeft aria-hidden="true" size={16} />
          Back to TASKFLOW
        </Link>

        <header className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-indigo-300">My workspace</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Today’s tasks</h1>
          </div>
          <p className="shrink-0 rounded-full border border-slate-800 px-3 py-1.5 text-sm text-slate-400">
            {completedCount}/{tasks.length} complete
          </p>
        </header>

        <form className="mb-5 flex gap-3" onSubmit={addTask}>
          <input
            aria-label="New task"
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-indigo-400"
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Add a new task..."
            value={title}
          />
          <button
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400"
            type="submit"
          >
            <Plus aria-hidden="true" size={18} />
            Add task
          </button>
        </form>

        <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/50">
          {tasks.length === 0 ? (
            <p className="px-5 py-10 text-center text-slate-400">No tasks yet. Add one above.</p>
          ) : (
            <ul>
              {tasks.map((task) => (
                <li className="flex items-center gap-3 border-b border-slate-800 px-4 py-4 last:border-b-0" key={task.id}>
                  <button
                    aria-label={task.done ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
                    className="text-slate-500 transition hover:text-indigo-300"
                    onClick={() => toggleTask(task.id)}
                    type="button"
                  >
                    {task.done ? (
                      <CheckCircle2 aria-hidden="true" size={22} className="text-indigo-400" />
                    ) : (
                      <CheckSquare2 aria-hidden="true" size={22} />
                    )}
                  </button>
                  <span className={`flex-1 ${task.done ? 'text-slate-500 line-through' : 'text-slate-100'}`}>
                    {task.title}
                  </span>
                  <button
                    aria-label={`Delete ${task.title}`}
                    className="rounded-md p-2 text-slate-500 transition hover:bg-slate-800 hover:text-red-300"
                    onClick={() => deleteTask(task.id)}
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={17} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}

function App() {
  return (
    <Routes>
      <Route element={<WorkspaceHome />} path="/" />
      <Route element={<DashboardPlaceholder />} path="/dashboard" />
      <Route element={<WorkspaceHome />} path="*" />
    </Routes>
  )
}

export default App
