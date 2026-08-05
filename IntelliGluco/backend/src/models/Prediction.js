import mongoose from 'mongoose'

const predictionSchema = new mongoose.Schema({
  inputs: {
    gender: { type: Number, required: true, min: 0, max: 1 },
    age: { type: Number, required: true, min: 1, max: 120 },
    hypertension: { type: Number, required: true, enum: [0, 1] },
    heart_disease: { type: Number, required: true, enum: [0, 1] },
    smoking_history: { type: Number, required: true, min: 0, max: 5 },
    bmi: { type: Number, required: true, min: 10, max: 100 },
    hba1c: { type: Number, required: true, min: 3, max: 15 },
    blood_glucose: { type: Number, required: true, min: 50, max: 800 },
    obese: { type: Number, required: true, enum: [0, 1] },
    high_glucose: { type: Number, required: true, enum: [0, 1] },
    bmi_glucose: { type: Number, required: true, min: 500, max: 18000 },
  },
  prediction: { type: String, required: true, enum: ['Diabetic', 'Non-Diabetic'] },
  diabeticProbability: { type: Number, required: true, min: 0, max: 100 },
  riskLevel: { type: String, required: true },
  precautions: { type: [String], default: [] },
}, { timestamps: true, collection: 'Predictions' })

export default mongoose.model('Prediction', predictionSchema)
