import { Router } from 'express'
import Prediction from '../models/Prediction.js'
import { getRisk, getNonDiabeticAdvice } from '../utils/risk.js'

const router = Router()
const mlBase = () => (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

function validateInputs(body) {
  const required = ['gender','age','hypertension','heart_disease','smoking_history','bmi','hba1c','blood_glucose','obese','high_glucose','bmi_glucose']
  for (const key of required) {
    if (body[key] === undefined || body[key] === null || body[key] === '' || !Number.isFinite(Number(body[key]))) {
      return `${key} is required and must be numeric.`
    }
  }
  const x = Object.fromEntries(required.map(k => [k, Number(body[k])]))
  if (![0,1].includes(x.gender) || ![0,1].includes(x.hypertension) || ![0,1].includes(x.heart_disease)) return 'Gender, hypertension and heart disease must be 0 or 1.'
  if (x.age < 1 || x.age > 120) return 'Age must be between 1 and 120.'
  if (x.smoking_history < 0 || x.smoking_history > 5 || !Number.isInteger(x.smoking_history)) return 'Smoking history must be between 0 and 5.'
  if (x.bmi < 10 || x.bmi > 100) return 'BMI must be between 10 and 100.'
  if (x.hba1c < 3 || x.hba1c > 15) return 'HbA1c must be between 3 and 15.'
  if (x.blood_glucose < 50 || x.blood_glucose > 800) return 'Blood glucose must be between 50 and 800.'
  if (x.obese !== (x.bmi >= 30 ? 1 : 0)) return 'Obese feature does not match BMI. Recalculate it.'
  if (x.high_glucose !== (x.blood_glucose >= 140 ? 1 : 0)) return 'High glucose feature does not match blood glucose. Recalculate it.'
  if (Math.abs(x.bmi_glucose - x.bmi * x.blood_glucose) > 0.1) return 'BMI × glucose must equal BMI multiplied by blood glucose.'
  if (x.bmi_glucose < 500 || x.bmi_glucose > 18000) return 'BMI × glucose is outside the accepted range.'
  return null
}

router.post('/', async (req, res, next) => {
  try {
    const validationError = validateInputs(req.body)
    if (validationError) return res.status(400).json({ message: validationError })
    const inputs = Object.fromEntries(Object.entries(req.body).map(([k,v]) => [k, Number(v)]))
    const response = await fetch(`${mlBase()}/predict/diabetes`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(inputs),
    })
    const modelResult = await response.json().catch(() => ({}))
    if (!response.ok) return res.status(502).json({ message: modelResult.detail || 'ML service could not generate a prediction.' })
    const diabeticProbability = Number((modelResult.diabeticProbability * 100).toFixed(4))
    const prediction = modelResult.prediction === 1 ? 'Diabetic' : 'Non-Diabetic'
    const advice = prediction === 'Diabetic' ? getRisk(diabeticProbability) : getNonDiabeticAdvice()
    const record = await Prediction.create({ inputs, prediction, diabeticProbability, riskLevel: advice.riskLevel, precautions: advice.precautions })
    return res.status(201).json({
      id: record._id, prediction, diabeticProbability, riskLevel: advice.riskLevel,
      precautions: advice.precautions, createdAt: record.createdAt,
      disclaimer: 'This model output is not a medical diagnosis.'
    })
  } catch (error) { next(error) }
})

router.get('/', async (_req, res, next) => {
  try {
    const records = await Prediction.find().sort({ createdAt: -1 }).limit(500).lean()
    res.json({ records })
  } catch (error) { next(error) }
})

router.delete('/', async (req, res, next) => {
  try {
    if (req.get('X-Confirm-Delete') !== 'yes') return res.status(400).json({ message: 'Explicit confirmation header required.' })
    const result = await Prediction.deleteMany({})
    res.json({ deletedCount: result.deletedCount })
  } catch (error) { next(error) }
})

export default router
