import 'dotenv/config'
import express, { Request, Response, NextFunction } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import authRoutes from './routes/authRoutes'
import userRoutes from './routes/userRoutes'
import donationRoutes from './routes/donationRoutes'
import monthlyDonorRoutes from './routes/monthlyDonorRoutes'
import foodScheduleRoutes from './routes/foodScheduleRoutes'
import webhookRoutes from './routes/webhookRoutes'
import transactionRoutes from './routes/transactionRoutes'
import salaryRoutes from './routes/salaryRoutes'
import announcementRoutes from './routes/announcementRoutes'
import deviceRoutes from './routes/deviceRoutes'
import adminRoutes from './routes/adminRoutes'
import committeeRoutes from './routes/committeeRoutes'
import bulkUploadRoutes from './routes/bulkUploadRoutes'

const app = express()
const PORT = process.env.PORT || 5000

app.use(helmet())
app.use(cors())
app.use(morgan('combined'))
app.use(express.json())

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/donations', donationRoutes)
app.use('/api/monthly-donations', monthlyDonorRoutes)
app.use('/api/food-schedules', foodScheduleRoutes)
app.use('/api/webhooks', webhookRoutes)
app.use('/api/transactions', transactionRoutes)
app.use('/api/salaries', salaryRoutes)
app.use('/api/announcements', announcementRoutes)
app.use('/api/devices', deviceRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/committee', committeeRoutes)
app.use('/api/admin', bulkUploadRoutes)

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  })
})

app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack)
  res.status(err.status ?? 500).json({
    error: err.message || 'Internal Server Error',
  })
})

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
})

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Kill the existing process and try again.`)
    process.exit(1)
  }
  throw err
})

export default app
