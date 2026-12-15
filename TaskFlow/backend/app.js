import cors from 'cors'
import express from 'express'
import morgan from 'morgan'

const app = express()

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
app.use(express.json())
app.use(morgan('dev'))

app.get('/api/health', (_request, response) => {
  response.status(200).json({ status: 'ok', service: 'taskflow-api' })
})

app.use((request, response) => {
  response.status(404).json({
    error: {
      message: `Route not found: ${request.method} ${request.originalUrl}`,
    },
  })
})

export default app
