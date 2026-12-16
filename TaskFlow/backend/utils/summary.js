const dayKey = (date) => new Date(date).toISOString().slice(0, 10)

export function calculateSummary(tasks, now = new Date()) {
  const counts = { total: tasks.length, completed: 0, pending: 0, inProgress: 0, overdue: 0 }
  const categories = new Map()
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const weekly = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setUTCDate(today.getUTCDate() - (6 - index))
    return { date: dayKey(date), created: 0, completed: 0 }
  })
  const monthly = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - index), 1))
    return { month: date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }), created: 0, completed: 0 }
  })

  for (const task of tasks) {
    const category = task.category || 'General'
    categories.set(category, (categories.get(category) || 0) + 1)
    if (task.status === 'completed') counts.completed += 1
    if (task.status === 'pending') counts.pending += 1
    if (task.status === 'in-progress') counts.inProgress += 1
    if (task.status !== 'completed' && task.dueDate && new Date(task.dueDate) < today) counts.overdue += 1

    const createdAt = new Date(task.createdAt)
    const weeklyCreated = weekly.find((entry) => entry.date === dayKey(createdAt))
    if (weeklyCreated) weeklyCreated.created += 1
    const monthIndex = (createdAt.getUTCFullYear() - now.getUTCFullYear()) * 12 +
      createdAt.getUTCMonth() - now.getUTCMonth() + 5
    if (monthIndex >= 0 && monthIndex < monthly.length) monthly[monthIndex].created += 1

    if (task.status === 'completed' && task.completedAt) {
      const completedAt = new Date(task.completedAt)
      const weeklyCompleted = weekly.find((entry) => entry.date === dayKey(completedAt))
      if (weeklyCompleted) weeklyCompleted.completed += 1
      const completedMonth = (completedAt.getUTCFullYear() - now.getUTCFullYear()) * 12 +
        completedAt.getUTCMonth() - now.getUTCMonth() + 5
      if (completedMonth >= 0 && completedMonth < monthly.length) monthly[completedMonth].completed += 1
    }
  }

  return {
    counts,
    completionRate: counts.total ? Math.round((counts.completed / counts.total) * 100) : 0,
    weekly,
    monthly,
    categories: [...categories].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count),
  }
}
