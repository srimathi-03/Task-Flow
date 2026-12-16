import assert from 'node:assert/strict'
import test from 'node:test'
import { calculateSummary } from './summary.js'

test('summary counts statuses and overdue tasks without counting due today as overdue', () => {
  const now = new Date('2026-06-15T12:00:00.000Z')
  const summary = calculateSummary([
    { status: 'completed', dueDate: '2026-06-10T00:00:00.000Z', createdAt: now, completedAt: now },
    { status: 'pending', dueDate: '2026-06-14T00:00:00.000Z', createdAt: now },
    { status: 'in-progress', dueDate: '2026-06-15T00:00:00.000Z', createdAt: now },
  ], now)

  assert.deepEqual(summary.counts, { total: 3, completed: 1, pending: 1, inProgress: 1, overdue: 1 })
  assert.equal(summary.completionRate, 33)
  assert.deepEqual(summary.categories, [{ category: 'General', count: 3 }])
})

test('summary groups task creation and completion by the right UTC days and months', () => {
  const now = new Date('2026-06-15T12:00:00.000Z')
  const summary = calculateSummary([
    { status: 'completed', createdAt: '2026-06-12T10:00:00.000Z', completedAt: '2026-06-14T10:00:00.000Z' },
    { status: 'pending', createdAt: '2026-01-03T10:00:00.000Z' },
  ], now)

  assert.equal(summary.weekly.find((day) => day.date === '2026-06-12').created, 1)
  assert.equal(summary.weekly.find((day) => day.date === '2026-06-14').completed, 1)
  assert.equal(summary.monthly[5].created, 1)
  assert.equal(summary.monthly[0].created, 1)
})
