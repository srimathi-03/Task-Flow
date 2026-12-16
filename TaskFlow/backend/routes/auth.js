import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { body } from 'express-validator'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../utils/errors.js'

const router = Router()
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email })

function issueToken(user) {
  return jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' })
}

router.post('/register', [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be between 2 and 60 characters.'),
  body('email').trim().isLength({ max: 254 }).withMessage('Email must be 254 characters or fewer.').isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  body('password').isString().isLength({ min: 8, max: 128 }).withMessage('Password must be between 8 and 128 characters.'),
  validate,
], async (request, response, next) => {
  try {
    const { name, email, password } = request.body
    if (await User.exists({ email })) {
      return response.status(409).json({ error: { message: 'An account with this email already exists.' } })
    }
    const user = await User.create({ name, email, password })
    return response.status(201).json({ token: issueToken(user), user: publicUser(user) })
  } catch (error) {
    return next(error)
  }
})

router.post('/login', [
  body('email').trim().isLength({ max: 254 }).withMessage('Email must be 254 characters or fewer.').isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('Password is required.'),
  validate,
], async (request, response, next) => {
  try {
    const user = await User.findOne({ email: request.body.email }).select('+password')
    if (!user || !(await user.verifyPassword(request.body.password))) {
      return response.status(401).json({ error: { message: 'Email or password is incorrect.' } })
    }
    return response.json({ token: issueToken(user), user: publicUser(user) })
  } catch (error) {
    return next(error)
  }
})

router.get('/me', requireAuth, (request, response) => response.json({ user: publicUser(request.user) }))

router.patch('/me', requireAuth, [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be between 2 and 60 characters.'),
  body('email').trim().isLength({ max: 254 }).withMessage('Email must be 254 characters or fewer.').isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  validate,
], async (request, response, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      request.user.id,
      { name: request.body.name, email: request.body.email },
      { new: true, runValidators: true },
    )
    return response.json({ user: publicUser(user) })
  } catch (error) {
    return next(error)
  }
})

export default router
