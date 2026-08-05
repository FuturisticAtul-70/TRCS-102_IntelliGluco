import mongoose from 'mongoose'

// This schema is a new starter schema. Existing Streamlit retinopathy fields
// must be compared with database.py before reusing an existing collection.
const schema = new mongoose.Schema({
  filename: String,
  mimeType: String,
  fileSize: Number,
  status: String,
  stage: String,
  confidence: Number,
  secondStage: String,
  secondConfidence: Number,
  classProbabilities: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true, collection: 'RetinopathyPredictions' })

export default mongoose.model('RetinopathyPrediction', schema)
