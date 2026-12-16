import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export async function requireAuth(request, _response, next) {
  const authorization = request.get('authorization')
  if (!authorization?.startsWith('Bearer ')) {
    return next(Object.assign(new Error('Authentication required.'), { status: 401 }))
  }

  try {
    const { userId } = jwt.verify(authorization.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] })
    const user = await User.findById(userId).select('name email')
    if (!user) return next(Object.assign(new Error('Your account is no longer available.'), { status: 401 }))
    request.user = user
    return next()
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(Object.assign(new Error('Your session has expired. Please sign in again.'), { status: 401 }))
    }
    return next(error)
  }
}
