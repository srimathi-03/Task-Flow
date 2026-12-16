import { validationResult } from 'express-validator'

export function validate(request, _response, next) {
  const errors = validationResult(request)
  if (!errors.isEmpty()) {
    return next(Object.assign(new Error(errors.array()[0].msg), {
      status: 400,
      details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
    }))
  }
  return next()
}

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) return next(error)
  const status = error.status || (error.name === 'ValidationError' ? 400 : error.code === 11000 ? 409 : 500)
  const message = status === 500 ? 'An unexpected server error occurred.' : error.message
  if (status === 500) console.error(error)
  response.status(status).json({
    error: { message, ...(error.details ? { details: error.details } : {}) },
  })
}
