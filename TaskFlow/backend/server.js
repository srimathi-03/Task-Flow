import 'dotenv/config'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import app from './app.js'

const port = Number(process.env.PORT) || 5000
const httpServer = createServer(app)

new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
})

httpServer.listen(port, () => {
  console.log(`TASKFLOW API listening on port ${port}`)
})
