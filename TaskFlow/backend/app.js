import cors from 'cors'
import express from 'express'
import morgan from 'morgan'
import authRoutes from './routes/auth.js'
import taskRoutes from './routes/tasks.js'
import { errorHandler } from './utils/errors.js'

const app = express()

app.disable('x-powered-by')
app.use(cors({
  origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((url) => url.trim()),
}))
app.use(express.json({ limit: '20kb' }))
app.use(morgan('dev'))

app.get('/api/health', (_request, response) => response.status(200).json({ status: 'ok', service: 'taskflow-api' }))
app.use('/api/auth', authRoutes)
app.use('/api/tasks', taskRoutes)

app.use((request, response) => {
  response.status(404).json({
    error: {
      message: `Route not found: ${request.method} ${request.originalUrl}`,
    },
  })
})

app.use(errorHandler)

export default app
