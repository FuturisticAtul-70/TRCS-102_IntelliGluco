import { useEffect, useRef, useState } from 'react'
import { Activity, BookOpen, BrainCircuit, ChartNoAxesCombined, Eye, Github, HeartPulse, History, Linkedin, LoaderCircle, Microscope, RefreshCw, UploadCloud } from 'lucide-react'
import { clearHistory, clearRetinopathyHistory, getHistory, getRetinopathyHistory, predictDiabetes, predictRetinopathy } from './api'
import './App.css'

const initialForm = {
  gender: 1, age: 30, hypertension: 0, heart_disease: 0, smoking_history: 0,
  bmi: 25, hba1c: 5.5, blood_glucose: 100,
}
const resetForm = {
  gender: '', age: '', hypertension: 0, heart_disease: 0, smoking_history: 0,
  bmi: '', hba1c: '', blood_glucose: '',
}
const smokingLabels = ['No Info', 'Current', 'Ever', 'Former', 'Never', 'Not Current']

function formatBinary(value) {
  if (value == null) return '—'
  return Number(value) === 1 ? 'Yes' : 'No'
}

function formatSmokingHistory(value) {
  const index = Number(value)
  return Number.isInteger(index) ? smokingLabels[index] || '—' : '—'
}

function formatPercent(value) {
  if (value == null || !Number.isFinite(Number(value))) return '—'
  const percentage = Number(value)
  return `${(percentage <= 1 ? percentage * 100 : percentage).toFixed(2)}%`
}

function getImageFormat(row) {
  if (row.mimeType) return row.mimeType
  const filename = row.filename || row.imageName || ''
  const extension = filename.split('.').pop()
  return extension && extension !== filename ? extension.toUpperCase() : '—'
}

function makePayload(form) {
  const bmi = Number(form.bmi)
  const glucose = Number(form.blood_glucose)
  return {
    gender: Number(form.gender), age: Number(form.age),
    hypertension: Number(form.hypertension), heart_disease: Number(form.heart_disease),
    smoking_history: Number(form.smoking_history), bmi,
    hba1c: Number(form.hba1c), blood_glucose: glucose,
    obese: bmi >= 30 ? 1 : 0,
    high_glucose: glucose >= 140 ? 1 : 0,
    bmi_glucose: Number((bmi * glucose).toFixed(2)),
  }
}

function Field({ label, children, hint }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

function ClassProbabilityList({ probabilities }) {
  if (!probabilities) return <p className="probability-unavailable">Class probabilities are not available for this result.</p>
  return <div className="class-probabilities"><h4>Probability by class</h4>{retinaStages.map(stage => {
    const value = Number(probabilities[stage])
    const percent = Number.isFinite(value) ? (value <= 1 ? value * 100 : value) : 0
    return <div className="class-probability" key={stage}><div><span>{stage.replaceAll('_', ' ')}</span><strong>{formatPercent(probabilities[stage])}</strong></div><div className="class-probability-track"><span style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}/></div></div>
  })}</div>
}

function AboutPage() {
  return (
    <section className="panel about-panel">
      <div className="panel-heading">
        <div className="panel-icon"><BookOpen size={20}/></div>
        <div>
          <h2>About IntelliGluco</h2>
          <p>ML based diabetes prediction system</p>
        </div>
      </div>

      <p className="about-intro">
        <strong>IntelliGluco</strong> is a web-based healthcare application that integrates two Machine Learning models to assist in diabetes screening. The first model predicts the likelihood of diabetes using patient health parameters, while the second analyzes uploaded retinal fundus images to detect and classify the severity of diabetic retinopathy. Together, these modules provide a comprehensive platform for diabetes risk assessment and retinal disease detection.
      </p>
      <p className="about-intro">
        This application consists of two Machine Learning modules:<br/><br/>
        <strong>🧪 Diabetes Prediction</strong> – Predicts the likelihood of diabetes using patient demographic information, medical history, laboratory test values, and engineered features.<br/><br/>
        <strong>👁️ Diabetic Retinopathy Detection</strong> – Classifies retinal fundus images into different stages of diabetic retinopathy using a deep learning model based on the EfficientNet architecture.
      </p>

      <details className="about-accordion">
        <summary>📋 Input Parameters</summary>
        <div className="about-detail-grid">
          <article>
            <h3>🩺 Diabetes Prediction</h3>
            <p><strong>Gender:</strong> Patient's biological gender (Male/Female).</p>
            <p><strong>Age:</strong> Age of the patient in completed years.</p>
            <p><strong>Hypertension:</strong> Indicates whether the patient has high blood pressure.</p>
            <ul><li><strong>0:</strong> No</li><li><strong>1:</strong> Yes</li></ul>
            <p><strong>Heart Disease:</strong> Indicates whether the patient has a diagnosed heart disease.</p>
            <ul><li><strong>0:</strong> No</li><li><strong>1:</strong> Yes</li></ul>
            <p><strong>Smoking History</strong></p>
            <ul>
              <li><strong>0:</strong> No Information</li><li><strong>1:</strong> Current Smoker</li>
              <li><strong>2:</strong> Ever Smoked</li><li><strong>3:</strong> Former Smoker</li>
              <li><strong>4:</strong> Never Smoked</li><li><strong>5:</strong> Not Currently Smoking</li>
            </ul>
            <p><strong>BMI (Body Mass Index):</strong> Calculated using height and weight.</p>
            <p><strong>HbA1c Level:</strong> Average blood glucose over the previous 2–3 months.</p>
            <p><strong>Blood Glucose Level:</strong> Current blood glucose concentration measured in mg/dL.</p>
            <p><strong>Obese:</strong> Engineered feature.</p>
            <ul><li>BMI ≥ 30 → 1</li><li>BMI &lt; 30 → 0</li></ul>
            <p><strong>High Glucose:</strong> Engineered feature.</p>
            <ul><li>Blood Glucose ≥ 140 mg/dL → 1</li><li>Otherwise → 0</li></ul>
            <p><strong>BMI × Glucose:</strong> Feature created by multiplying BMI and Blood Glucose to improve model performance.</p>
          </article>
          <article>
            <h3>👁️ Diabetic Retinopathy Detection</h3>
            <p><strong>Fundus Image:</strong> A color retinal photograph captured using a fundus camera.</p>
            <p><strong>Accepted Formats</strong></p>
            <ul><li>JPG</li><li>JPEG</li><li>PNG</li></ul>
            <p><strong>Image Preprocessing</strong></p>
            <ul><li>Converted to RGB</li><li>Resized to <strong>300 × 300 pixels</strong></li><li>Pixel normalization using <strong>EfficientNet preprocessing</strong></li></ul>
            <p><strong>Prediction Classes</strong></p>
            <ul><li>No Diabetic Retinopathy</li><li>Mild</li><li>Moderate</li><li>Severe</li><li>Proliferative Diabetic Retinopathy (PDR)</li></ul>
            <p><strong>Prediction Confidence</strong></p>
            <p>The model provides a confidence score for every class and reports the class with the highest probability.</p>
            <p><strong>Second Prediction</strong></p>
            <p>The second highest probability class is also displayed to assist in borderline cases where two stages have similar confidence.</p>
            <p><strong>Prediction History</strong></p>
            <p>Every analyzed retinal image is automatically stored in MongoDB together with:</p>
            <ul><li>Image Name</li><li>Predicted Stage</li><li>Disease Status</li><li>Confidence Score</li><li>Probability of every DR class</li></ul>
          </article>
        </div>
      </details>

      <details className="about-accordion">
        <summary>📊 How the Prediction is Generated</summary>
        <div className="about-detail-grid">
          <article>
            <h3>🧪 Diabetes Prediction</h3>
            <p>The model analyzes all the above health parameters using a trained <strong>Random Forest Classifier</strong>.</p>
            <p>It provides:</p>
            <ul><li><strong>Prediction:</strong> Diabetic or Non-Diabetic</li><li><strong>Estimated Probability of Diabetes</strong></li><li><strong>Risk Level:</strong> Low, Moderate, High or Very High</li></ul>
          </article>
          <article>
            <h3>👁️ Retinopathy Detection</h3>
            <p>The uploaded retinal image undergoes:</p>
            <ul><li>Image resizing</li><li>EfficientNet preprocessing</li></ul>
            <p>The deep learning model extracts retinal features automatically and classifies the image into one of five diabetic retinopathy stages.</p>
            <p>The application also displays:</p>
            <ul><li>Predicted Stage</li><li>Confidence Score</li><li>Second Most Probable Stage</li><li>Probability for every class</li></ul>
          </article>
        </div>
      </details>

      <details className="about-accordion">
        <summary>🚀 Features</summary>
        <div className="about-detail-grid">
          <article><h3>🧪 Diabetes Prediction</h3><ul><li>Random Forest Machine Learning Model</li><li>Estimated Diabetes Probability</li><li>Real-Time Prediction</li><li>Automatic Risk Classification</li><li>Automatic Feature Engineering</li><li>Interactive &amp; User-Friendly Dashboard</li><li>Input Validation</li><li>Sample Patient Data Loader</li><li>Instant Prediction Results</li></ul></article>
          <article><h3>👁️ Retinopathy Detection</h3><ul><li>EfficientNetB3 Deep Learning Model</li><li>Five-Class Classification</li><li>Retinal Image Upload</li><li>Class-wise Probability</li><li>MongoDB Prediction History</li><li>Real-time Retina Analysis with Confidence Score</li></ul></article>
        </div>
      </details>

      <details className="about-accordion">
        <summary>🤖 Machine Learning Model</summary>
        <div className="about-detail-grid">
          <article><h3>🧪 Diabetes Prediction</h3><ul><li><strong>Algorithm:</strong> Random Forest Classifier</li><li><strong>Training Dataset:</strong> ~100,000 patient healthcare records</li><li><strong>Preprocessing:</strong> Data Cleaning, Feature Engineering, Feature Scaling &amp; Hyperparameter Tuning</li><li><strong>Outputs:</strong><ul><li>Diabetes Prediction</li><li>Estimated Probability</li><li>Risk Category</li></ul></li></ul></article>
          <article><h3>👁️ Diabetic Retinopathy Detection</h3><p><strong>Architecture</strong><br/>EfficientNetB3</p><p><strong>Transfer Learning</strong><br/>ImageNet Pretrained Weights</p><p><strong>Input Size</strong><br/>300 × 300 RGB</p><p><strong>Output Classes</strong></p><ul><li>No_DR</li><li>Mild</li><li>Moderate</li><li>Severe</li><li>Proliferative_DR</li></ul><p><strong>Output</strong><br/>Disease Stage<br/>Prediction Confidence<br/>Class Probabilities</p></article>
        </div>
      </details>

      <details className="about-accordion">
        <summary>🛠 Technologies Used</summary>
        <div className="about-detail-grid">
          <article><h3>🧪 Diabetes Prediction</h3><ul><li>🐍 Python</li><li>🎈 Streamlit</li><li>🤖 Scikit-learn</li><li>🐼 Pandas</li><li>🔢 NumPy</li><li>💾 Joblib</li></ul></article>
          <article><h3>👁️ Retinopathy Detection</h3><ul><li>Python</li><li>TensorFlow</li><li>Keras</li><li>EfficientNet</li><li>Pillow</li><li>NumPy</li><li>MongoDB</li><li>Streamlit</li></ul></article>
        </div>
      </details>

      <details className="about-accordion">
        <summary>📌 Interpretation of Results</summary>
        <div className="about-detail-grid">
          <article><h3>🧪 Diabetes Prediction</h3><ul><li><strong>Prediction:</strong> Indicates whether the patient is classified as <strong>Diabetic</strong> or <strong>Non-Diabetic</strong>.</li><li><strong>Estimated Probability:</strong> Represents the model's confidence that the patient's profile belongs to the diabetic class.</li><li><strong>Risk Level:</strong> Categorizes the probability into <strong>Low, Moderate, High,</strong> or <strong>Very High</strong> for easier understanding.</li></ul></article>
          <article><h3>👁️ Retinopathy Detection</h3><ul><li><strong>Predicted Stage:</strong> One of the five diabetic retinopathy stages.</li><li><strong>Confidence:</strong> Likelihood assigned to the predicted class.</li><li><strong>Class Probabilities:</strong> Displays probabilities for every disease stage.</li></ul><p>The model assists screening and should always be verified by an ophthalmologist.</p></article>
        </div>
      </details>

      <section className="about-disclaimer">
        <h3>📌 Disclaimer</h3>
        <p>This application is intended <strong>for educational and research purposes only</strong>. The predictions generated by this machine learning model <strong>are not medical diagnoses</strong> and should <strong>not</strong> be used as a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare professional for any medical concerns or healthcare decisions.</p>
      </section>

      <section className="about-author">
        <h3>👨‍💻 Author</h3>
        <p><strong>Atul Pandey</strong></p>
        <p><strong>Student at Guru Nanak Dev Engineering College, Gill Road, Ludhiana</strong></p>
        <p><strong>B.Tech CSE, U.R.N : 2434941</strong></p>
      </section>
    </section>
  )
}

export default function App() {
  const [page, setPage] = useState('prediction')
  const [form, setForm] = useState(initialForm)
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])
  const [retinaHistory, setRetinaHistory] = useState([])
  const [retinaFile, setRetinaFile] = useState(null)
  const [retinaResult, setRetinaResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const predictionRequestId = useRef(0)

  function change(key, value) { setForm(current => ({ ...current, [key]: value })) }

  async function loadHistory() {
    try {
      const [diabetes, retina] = await Promise.all([getHistory(), getRetinopathyHistory()])
      setHistory(diabetes.records || [])
      setRetinaHistory(retina.records || [])
    } catch (e) { setError(e.message) }
  }

  useEffect(() => { loadHistory() }, [])

  async function submitPrediction(event) {
    event.preventDefault()
    const requestId = ++predictionRequestId.current
    setError(''); setResult(null); setLoading(true)
    try {
      const payload = makePayload(form)
      const data = await predictDiabetes(payload)
      if (requestId !== predictionRequestId.current) return
      setResult(data)
      await loadHistory()
    } catch (e) { if (requestId === predictionRequestId.current) setError(e.message) }
    finally { if (requestId === predictionRequestId.current) setLoading(false) }
  }

  function resetPrediction() {
    predictionRequestId.current += 1
    setForm(resetForm)
    setResult(null)
    setError('')
    setLoading(false)
  }

  async function submitRetina(event) {
    event.preventDefault()
    if (!retinaFile) { setError('Choose a retinal fundus image first.'); return }
    setError(''); setRetinaResult(null); setLoading(true)
    try {
      const data = await predictRetinopathy(retinaFile)
      setRetinaResult(data)
      await loadHistory()
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function onClearHistory() {
    if (!window.confirm('Delete all diabetes prediction history? This cannot be undone.')) return
    try { await clearHistory(); setHistory([]); setError('') }
    catch (e) { setError(e.message) }
  }

  async function onClearRetinopathyHistory() {
    if (!window.confirm('Delete all retinopathy prediction history? This cannot be undone.')) return
    try {
      await clearRetinopathyHistory()
      setRetinaHistory([])
      setError('')
    } catch (e) { setError(e.message) }
  }

  const payloadPreview = makePayload(form)
  const highDiabeticProbability = Number(result?.diabeticProbability) > 50
  const resultTone = highDiabeticProbability ? 'risk-red' : result?.prediction === 'Non-Diabetic' ? 'risk-green' : ''
  const predictionPageRisk = page === 'prediction' && highDiabeticProbability
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-icon"><HeartPulse size={23}/></div><div><strong>IntelliGluco</strong><span>ML HEALTH SCREENING</span></div></div>
        <div className="nav-label">WORKSPACE</div>
        <button className={`nav-item ${page === 'prediction' ? 'active' : ''} ${predictionPageRisk ? 'prediction-risk-tab' : ''}`} onClick={() => setPage('prediction')}><Activity size={18}/> Diabetes prediction</button>
        <button className={`nav-item ${page === 'retinopathy' ? 'active' : ''}`} onClick={() => setPage('retinopathy')}><Eye size={18}/> Retinopathy</button>
        <button className={`nav-item ${page === 'history' ? 'active' : ''}`} onClick={() => { setPage('history'); loadHistory() }}><History size={18}/> Prediction history</button>
        <button className={`nav-item ${page === 'about' ? 'active' : ''}`} onClick={() => setPage('about')}><BookOpen size={18}/> About IntelliGluco</button>
        <div className="sidebar-bottom">
          <a href="https://github.com/FuturisticAtul-70/TRCS-102_IntelliGluco" target="_blank" rel="noreferrer"><Github size={15}/> GitHub repository</a>
          <a href="https://www.linkedin.com/in/atul-pandey-832820318?utm_source=share_via&utm_content=profile&utm_medium=member_android" target="_blank" rel="noreferrer"><Linkedin size={15}/> LinkedIn</a>
          <a href="https://colab.research.google.com/drive/1aVsjJwNS-HLNQwkHWE4PePvxjCo6jjn3?usp=sharing" target="_blank" rel="noreferrer"><BookOpen size={15}/> Open Colab Notebook</a>
        </div>
      </aside>

      <main className={`main-content ${predictionPageRisk ? 'prediction-risk-page' : ''}`}>
        <header className="topbar"><div><span className="eyebrow">HEALTH INTELLIGENCE PLATFORM</span><h1>{page === 'prediction' ? 'Diabetes prediction' : page === 'retinopathy' ? 'Diabetic retinopathy' : page === 'history' ? 'Prediction history' : 'About IntelliGluco'}</h1></div>{page === 'prediction' && <button type="button" className="button secondary reset-button" onClick={resetPrediction}><RefreshCw size={16}/> Reset</button>}</header>
        {error && <div className="alert error" role="alert">{error}<button onClick={() => setError('')}>Dismiss</button></div>}
        {page === 'prediction' && <div className={`page-grid ${result ? 'with-result' : 'without-result'}`}>
          <section className="panel form-panel">
            <div className="panel-heading"><div className="panel-icon"><Microscope size={20}/></div><div><h2>Patient details</h2><p>Enter the same health features used by the trained model.</p></div></div>
            <form onSubmit={submitPrediction}>
              <div className="form-grid">
                <Field label="Gender"><select value={form.gender} onChange={e => change('gender', e.target.value)} required><option value="" disabled>Select gender</option><option value={0}>Female</option><option value={1}>Male</option></select></Field>
                <Field label="Age" hint="Years; valid range 1–120"><input type="number" min="1" max="120" value={form.age} onChange={e => change('age', e.target.value)} required/></Field>
                <Field label="Hypertension"><select value={form.hypertension} onChange={e => change('hypertension', e.target.value)}><option value={0}>No</option><option value={1}>Yes</option></select></Field>
                <Field label="Heart disease"><select value={form.heart_disease} onChange={e => change('heart_disease', e.target.value)}><option value={0}>No</option><option value={1}>Yes</option></select></Field>
                <Field label="Smoking history"><select value={form.smoking_history} onChange={e => change('smoking_history', e.target.value)}>{smokingLabels.map((label, i) => <option key={label} value={i}>{label}</option>)}</select></Field>
                <Field label="BMI (kg/m²)" hint="Valid range 10–100"><input type="number" min="10" max="100" step="0.1" value={form.bmi} onChange={e => change('bmi', e.target.value)} required/></Field>
                <Field label="HbA1c level (%)" hint="Valid range 3–15"><input type="number" min="3" max="15" step="0.1" value={form.hba1c} onChange={e => change('hba1c', e.target.value)} required/></Field>
                <Field label="Blood glucose (mg/dL)" hint="Valid range 50–800"><input type="number" min="50" max="800" value={form.blood_glucose} onChange={e => change('blood_glucose', e.target.value)} required/></Field>
              </div>
              <div className="derived-box"><div><span>Obese feature</span><strong>{payloadPreview.obese ? 'Yes' : 'No'}</strong></div><div><span>High glucose feature</span><strong>{payloadPreview.high_glucose ? 'Yes' : 'No'}</strong></div><div><span>BMI × glucose</span><strong>{payloadPreview.bmi_glucose.toLocaleString()}</strong></div><small>Derived features are calculated automatically using BMI ≥ 30 and glucose ≥ 140.</small></div>
              <div className="form-actions"><button type="button" className="button secondary" onClick={() => { setForm({gender:1,age:52,hypertension:1,heart_disease:0,smoking_history:3,bmi:31.5,hba1c:7.2,blood_glucose:185}); setResult(null); setError(''); }}>Load sample data</button><button className="button primary" disabled={loading}>{loading ? <><LoaderCircle className="spin" size={17}/> Predicting…</> : <><BrainCircuit size={17}/> Predict result</>}</button></div>
            </form>
          </section>
          {result && <section className={`panel result-panel ${resultTone}`}>
            <div className="panel-heading"><div className="panel-icon"><ChartNoAxesCombined size={20}/></div><div><h2>Prediction result</h2><p>Model output for the submitted patient details.</p></div></div>
            <div className="result-content"><span className={`result-tag ${result.prediction === 'Diabetic' ? 'risk' : 'ok'}`}>{result.prediction === 'Diabetic' ? 'Review recommended' : 'Screening result'}</span><h3>{result.prediction}</h3><div className="probability"><strong>{Number(result.diabeticProbability).toFixed(2)}%</strong><span>Estimated diabetic probability</span></div><div className="meter"><span style={{width: `${Math.max(0, Math.min(100, Number(result.diabeticProbability)))}%`}}/></div><h4>{result.riskLevel}</h4><h4>Suggested next steps</h4><ul>{(result.precautions || []).map(item => <li key={item}>{item}</li>)}</ul><p className="medical-note">This model output is not a diagnosis. Consult a qualified healthcare professional for clinical interpretation and confirmatory testing.</p></div>
          </section>}
        </div>}

        {page === 'retinopathy' && <section className="panel narrow-panel"><div className="panel-heading"><div className="panel-icon"><Eye size={20}/></div><div><h2>Retinal fundus image</h2><p>Accepted formats: JPG, JPEG and PNG. Use a clinically captured fundus image.</p></div></div><form onSubmit={submitRetina} className="upload-form"><label className="upload-zone"><UploadCloud size={32}/><strong>{retinaFile ? retinaFile.name : 'Choose an image to analyze'}</strong><span>Click to select a JPG or PNG file</span><input type="file" accept="image/jpeg,image/png" onChange={e => setRetinaFile(e.target.files?.[0] || null)}/></label><button className="button primary" disabled={loading || !retinaFile}>{loading ? 'Analyzing…' : 'Analyze retinal image'}</button></form>{retinaResult && <div className="retina-result"><h3>{retinaResult.stage}</h3><p>Confidence: {Number(retinaResult.confidence).toFixed(2)}%</p><p>{retinaResult.message}</p><ClassProbabilityList probabilities={retinaResult.classProbabilities}/></div>}</section>}

        {page === 'history' && <HistorySection history={history} retinaHistory={retinaHistory} onClearHistory={onClearHistory} onClearRetinopathyHistory={onClearRetinopathyHistory} />}

        {page === 'about' && <AboutPage />}
        <footer>Know your sugar, own your health.</footer>
      </main>
    </div>
  )
}

const diabetesHistoryLabels = ['Date', 'Gender', 'Age', 'Hypertension', 'Heart disease', 'Smoking history', 'BMI', 'HbA1c', 'Blood glucose', 'Obese feature', 'High glucose feature', 'BMI × glucose', 'Prediction', 'Diabetic probability', 'Risk level']
const retinaStages = ['No_DR', 'Mild', 'Moderate', 'Severe', 'Proliferative_DR']
const retinaHistoryLabels = ['Date', 'Fundus image', 'Format', 'Status', 'Predicted stage', 'Confidence', 'Second stage', 'Second confidence', ...retinaStages.map(stage => `${stage} probability`)]

function getHistoryDate(row) {
  const date = row.createdAt || row.date
  return date ? new Date(date).toLocaleString() : '—'
}

function getDiabetesHistoryValues(row) {
  const inputs = row.inputs || row
  return [getHistoryDate(row), inputs.gender == null ? '—' : Number(inputs.gender) === 1 ? 'Male' : 'Female', inputs.age == null ? '—' : `${inputs.age} years`, formatBinary(inputs.hypertension), formatBinary(inputs.heart_disease), formatSmokingHistory(inputs.smoking_history), inputs.bmi == null ? '—' : `${inputs.bmi} kg/m²`, inputs.hba1c == null ? '—' : `${inputs.hba1c}%`, inputs.blood_glucose == null ? '—' : `${inputs.blood_glucose} mg/dL`, formatBinary(inputs.obese), formatBinary(inputs.high_glucose), inputs.bmi_glucose ?? '—', row.prediction || '—', row.diabeticProbability == null && row.diabeticProbabilityPercent == null ? '—' : `${Number(row.diabeticProbability ?? row.diabeticProbabilityPercent).toFixed(2)}%`, row.riskLevel || '—']
}

function getRetinaHistoryValues(row) {
  const probabilities = { ...(row.classProbabilities || row.probabilities || {}) }
  if (row.stage && probabilities[row.stage] == null && row.confidence != null) probabilities[row.stage] = Number(row.confidence) / 100
  if (row.secondStage && probabilities[row.secondStage] == null && row.secondConfidence != null) probabilities[row.secondStage] = Number(row.secondConfidence) / 100
  return [getHistoryDate(row), row.filename || row.imageName || '—', getImageFormat(row), row.status || '—', row.stage || row.prediction || '—', row.confidence == null ? '—' : `${Number(row.confidence).toFixed(2)}%`, row.secondStage || '—', row.secondConfidence == null ? '—' : `${Number(row.secondConfidence).toFixed(2)}%`, ...retinaStages.map(stage => formatPercent(probabilities[stage]))]
}

function HistoryTable({ rows, labels, getValues, emptyMessage, className = '' }) {
  return <div className="table-wrap history-table-wrap"><table className={`history-table ${className}`}><thead><tr>{labels.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{rows.map(row => <tr key={row._id}>{getValues(row).map((value, index) => <td key={`${labels[index]}-${index}`}>{value}</td>)}</tr>)}</tbody></table>{rows.length === 0 && <div className="table-empty">{emptyMessage}</div>}</div>
}

function HistorySection({ history, retinaHistory, onClearHistory, onClearRetinopathyHistory }) {
  return <section className="panel"><div className="panel-heading spread"><div><h2>Diabetes prediction history</h2></div><div className="inline-actions"><button className="button danger small" onClick={onClearHistory}>Clear diabetes history</button></div></div><HistoryTable rows={history} labels={diabetesHistoryLabels} getValues={getDiabetesHistoryValues} emptyMessage="No diabetes prediction records found."/><div className="panel-heading spread history-second"><div><h2>Retinopathy history</h2></div><div className="inline-actions"><button className="button danger small" onClick={onClearRetinopathyHistory}>Clear retinopathy history</button></div></div><HistoryTable rows={retinaHistory} labels={retinaHistoryLabels} getValues={getRetinaHistoryValues} emptyMessage="No retinopathy history records found." className="retina-history-table"/></section>
}
