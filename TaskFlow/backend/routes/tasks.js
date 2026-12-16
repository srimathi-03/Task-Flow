import { Router } from 'express'
import { body, param, query } from 'express-validator'
import Task from '../models/Task.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../utils/errors.js'
import { calculateSummary } from '../utils/summary.js'

const router = Router()
const statuses = ['pending', 'in-progress', 'completed']
const priorities = ['low', 'medium', 'high']
const editableFields = ['title', 'description', 'status', 'priority', 'dueDate', 'category', 'tags']

function taskRules(partial = false) {
  const optional = partial ? 'optional' : 'exists'
  return [
    body('title')[optional]().trim().isLength({ min: 1, max: 160 }).withMessage('Title must be between 1 and 160 characters.'),
    body('description').optional().isString().isLength({ max: 2000 }).withMessage('Description must be 2000 characters or fewer.'),
    body('status').optional().isIn(statuses).withMessage('Choose a valid task status.'),
    body('priority').optional().isIn(priorities).withMessage('Choose a valid priority.'),
    body('category').optional().isString().trim().isLength({ min: 1, max: 40 }).withMessage('Category must be between 1 and 40 characters.'),
    body('tags').optional().isArray({ max: 10 }).withMessage('Use up to 10 tags.'),
    body('tags.*').optional().isString().trim().isLength({ min: 1, max: 24 }).withMessage('Each tag must be between 1 and 24 characters.'),
    body('dueDate').optional({ nullable: true, checkFalsy: true }).custom((value) => {
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(value) || Number.isNaN(Date.parse(value))) {
        throw new Error('Enter a valid due date.')
      }
      const datePart = value.slice(0, 10)
      const [year, month, day] = datePart.split('-').map(Number)
      const date = new Date(Date.UTC(year, month - 1, day))
      if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
        throw new Error('Enter a valid due date.')
      }
      return true
    }),
    validate,
  ]
}

function activity(action, details) {
  return { action, details, createdAt: new Date() }
}

router.use(requireAuth)

router.get('/summary', async (request, response, next) => {
  try {
    const tasks = await Task.find({ user: request.user.id }).select('status dueDate createdAt completedAt category')
    return response.json(calculateSummary(tasks))
  } catch (error) {
    return next(error)
  }
})

router.get('/categories', async (request, response, next) => {
  try {
    const categories = await Task.distinct('category', { user: request.user.id })
    return response.json({ categories: categories.filter(Boolean).sort((a, b) => a.localeCompare(b)) })
  } catch (error) {
    return next(error)
  }
})

router.get('/', [
  query('status').optional().isIn(statuses).withMessage('Choose a valid status filter.'),
  query('priority').optional().isIn(priorities).withMessage('Choose a valid priority filter.'),
  query('sort').optional().isIn(['dueDate', '-dueDate', 'createdAt', '-createdAt']).withMessage('Choose a valid sort order.'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive number.'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100.'),
  query('category').optional().isLength({ max: 40 }).withMessage('Category must be 40 characters or fewer.'),
  query('search').optional().isLength({ max: 100 }).withMessage('Search must be 100 characters or fewer.'),
  query('from').optional().isISO8601({ strict: true, strictSeparator: true }).withMessage('Enter a valid start date.'),
  query('to').optional().isISO8601({ strict: true, strictSeparator: true }).withMessage('Enter a valid end date.'),
  query('from').custom((value, { req }) => {
    if (value && req.query.to && new Date(value) > new Date(req.query.to)) {
      throw new Error('Start date must be before end date.')
    }
    return true
  }),
  validate,
], async (request, response, next) => {
  try {
    const { status, priority, category, search, sort = '-createdAt' } = request.query
    const page = Number(request.query.page) || 1
    const limit = Number(request.query.limit) || 100
    const filter = { user: request.user.id }
    if (status) filter.status = status
    if (priority) filter.priority = priority
    if (category) filter.category = category
    const safeSearch = search?.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (safeSearch) filter.$or = [
      { title: { $regex: safeSearch, $options: 'i' } },
      { description: { $regex: safeSearch, $options: 'i' } },
      { tags: { $regex: safeSearch, $options: 'i' } },
    ]
    if (request.query.from || request.query.to) {
      filter.dueDate = {}
      if (request.query.from) filter.dueDate.$gte = new Date(request.query.from)
      if (request.query.to) filter.dueDate.$lte = new Date(request.query.to)
    }
    const [tasks, total] = await Promise.all([
      Task.find(filter).sort({ [sort.replace('-', '')]: sort.startsWith('-') ? -1 : 1 })
        .skip((page - 1) * limit).limit(limit),
      Task.countDocuments(filter),
    ])
    return response.json({ tasks, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
  } catch (error) {
    return next(error)
  }
})

router.post('/', taskRules(), async (request, response, next) => {
  try {
    const data = Object.fromEntries(editableFields.filter((field) => request.body[field] !== undefined)
      .map((field) => [field, request.body[field]]))
    const task = await Task.create({
      ...data,
      user: request.user.id,
      completedAt: data.status === 'completed' ? new Date() : null,
      activity: [activity('created', 'Task created')],
    })
    return response.status(201).json({ task })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id', [param('id').isMongoId().withMessage('Invalid task identifier.'), validate], async (request, response, next) => {
  try {
    const task = await Task.findOne({ _id: request.params.id, user: request.user.id })
    if (!task) return response.status(404).json({ error: { message: 'Task not found.' } })
    return response.json({ task })
  } catch (error) {
    return next(error)
  }
})

router.patch('/:id', [
  param('id').isMongoId().withMessage('Invalid task identifier.'),
  ...taskRules(true),
], async (request, response, next) => {
  try {
    const changes = Object.fromEntries(editableFields.filter((field) => request.body[field] !== undefined)
      .map((field) => [field, request.body[field]]))
    if (!Object.keys(changes).length) return response.status(400).json({ error: { message: 'Provide at least one task field to update.' } })
    const task = await Task.findOne({ _id: request.params.id, user: request.user.id })
    if (!task) return response.status(404).json({ error: { message: 'Task not found.' } })
    const entries = Object.entries(changes).filter(([key, value]) => JSON.stringify(task[key]) !== JSON.stringify(value))
    if (entries.length) {
      for (const [key, value] of entries) task[key] = value
      if (changes.status) {
        task.completedAt = changes.status === 'completed' ? new Date() : null
      }
      task.activity.push(activity('updated', `Updated ${entries.map(([key]) => key).join(', ')}`))
      await task.save()
    }
    return response.json({ task })
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', [param('id').isMongoId().withMessage('Invalid task identifier.'), validate], async (request, response, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: request.params.id, user: request.user.id })
    if (!task) return response.status(404).json({ error: { message: 'Task not found.' } })
    return response.status(204).end()
  } catch (error) {
    return next(error)
  }
})

export default router
