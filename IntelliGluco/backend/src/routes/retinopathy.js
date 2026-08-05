import { Router } from 'express'
import multer from 'multer'
import { Blob } from 'node:buffer'
import RetinopathyPrediction from '../models/RetinopathyPrediction.js'

const router = Router()

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png'].includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('Upload a JPG or PNG image.'))
    }
  },
})

const ML_SERVICE_URL =
  process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000'

router.get('/history', async (_req, res, next) => {
  try {
    const records = await RetinopathyPrediction.find()
      .sort({ createdAt: -1 })
      .limit(500)
      .lean()

    res.json({ records })
  } catch (error) {
    next(error)
  }
})

router.delete('/history', async (req, res, next) => {
  try {
    if (req.get('X-Confirm-Delete') !== 'yes') {
      return res.status(400).json({ message: 'Explicit confirmation header required.' })
    }
    const result = await RetinopathyPrediction.deleteMany({})
    res.json({ deletedCount: result.deletedCount })
  } catch (error) {
    next(error)
  }
})

router.post('/predict', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: 'Please upload a retinal image.',
      })
    }


    const form = new FormData()

    form.append(
      'file',
      new Blob([req.file.buffer], {
        type: req.file.mimetype,
      }),
      req.file.originalname || 'retina.jpg',
    )

    const response = await fetch(
      `${ML_SERVICE_URL}/predict/retinopathy`,
      {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(120000),
      },
    )


    const result = await response.json()

    if (!response.ok) {
      return res.status(response.status).json({
        message: result.detail || 'Retinopathy prediction failed.',
      })
    }

    // Save the result using the existing Mongoose model.
    const record = await RetinopathyPrediction.create({
      filename: result.filename || req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      status: result.status,
      stage: result.stage,
      confidence: result.confidence,
      secondStage: result.secondStage,
      secondConfidence: result.secondConfidence,
      classProbabilities: result.classProbabilities,
    })

    return res.json({
      ...result,
      id: record._id,
    })
  } catch (error) {
    if (error.name === 'TimeoutError') {
      return res.status(504).json({
        message: 'The ML service took too long to respond.',
      })
    }

    if (
      error.cause?.code === 'ECONNREFUSED' ||
      error.code === 'ECONNREFUSED'
    ) {
      return res.status(503).json({
        message: 'Cannot connect to the ML service. Ensure it is running on port 8000.',
      })
    }

    next(error)
  }
})

export default router