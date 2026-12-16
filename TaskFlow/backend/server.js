import 'dotenv/config'
import { createServer } from 'node:http'
import mongoose from 'mongoose'
import app from './app.js'

const port = Number(process.env.PORT) || 5000

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is required to start the TASKFLOW API.')
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be configured with at least 32 characters.')
}

await mongoose.connect(process.env.MONGODB_URI)
console.log('Connected to MongoDB.')

const httpServer = createServer(app)
httpServer.listen(port, () => console.log(`TASKFLOW API listening on port ${port}`))

const shutdown = async () => {
  await mongoose.disconnect()
  httpServer.close(() => process.exit(0))
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
