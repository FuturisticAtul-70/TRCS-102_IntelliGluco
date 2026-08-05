import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import predictionRoutes from './routes/predictions.js'
import retinopathyRoutes from './routes/retinopathy.js'

const app = express()
const port = Number(process.env.PORT || 5000)

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '1mb' }))
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'IntelliGluco API' }))
app.use('/api/predictions', predictionRoutes)
app.use('/api/retinopathy', retinopathyRoutes)

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(err.status || 500).json({ message: err.message || 'Unexpected server error' })
})

async function start() {
  if (!process.env.MONGO_URI) {
    console.error('Missing MONGO_URI. Add it to backend/.env')
    process.exit(1)
  }
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
  console.log('Connected to MongoDB Atlas')
  app.listen(port, () => console.log(`IntelliGluco API listening on http://localhost:${port}`))
}
start().catch(error => { console.error('Startup failed:', error.message); process.exit(1) })
