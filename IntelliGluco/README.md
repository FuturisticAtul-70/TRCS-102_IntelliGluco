# IntelliGluco MERN + Python ML starter

This starter recreates the main flows visible in the supplied Streamlit `main.py`:
- Diabetes form with the same 11 model features and smoking encoding
- Diabetes risk category and precaution text
- Prediction history
- About page
- Retinopathy upload/history UI scaffold

Architecture:
- `frontend/`: React + Vite
- `backend/`: Express + Mongoose, stores prediction records in MongoDB Atlas
- `ml-service/`: FastAPI Python service loads your existing diabetes model/scaler

## Important before running
The supplied file was `main.py` only. It references `database.py`, `retinopathy.py`, and model files that were not included. The starter therefore matches the visible diabetes feature names and risk/precaution text, but retinopathy preprocessing, class ordering, and the exact existing MongoDB document schema must be checked against those missing files before treating the retinopathy module as production-ready.

## 1. Prerequisites
- Node.js LTS + npm
- Python 3.10 or 3.11 recommended, depending on versions used to train the model
- MongoDB Atlas connection string
- Existing files:
  - `diabetes_pr1lk_model.joblib`
  - `dia1lk_scaler(1).joblib`

Copy the two diabetes model files into `ml-service/models/`. Do not commit model files or secrets to Git.

## 2. Configure environment
Copy `backend/.env.example` to `backend/.env` and fill in `MONGO_URI`.
Copy `ml-service/.env.example` to `ml-service/.env` if you want to change the model paths.

## 3. Start the Python ML service
```bash
cd ml-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

## 4. Start the Express backend (new terminal)
```bash
cd backend
npm install
cp .env.example .env
# edit .env and set MONGO_URI
npm run dev
```

## 5. Start React (new terminal)
```bash
cd frontend
npm install
npm run dev
```
Open the URL Vite prints, usually http://localhost:5173.

## APIs
- `GET /api/health`
- `POST /api/predictions` — validates inputs, calls Python ML service, saves record to MongoDB
- `GET /api/predictions` — returns saved diabetes prediction history
- `DELETE /api/predictions` — clears diabetes history (requires explicit confirmation header)
- `GET /api/retinopathy/history` — returns retinopathy records already stored in the chosen collection
- `POST /api/retinopathy/predict` — scaffold only; returns 501 until retinopathy model inference is implemented from your actual `retinopathy.py`

## Clinical note
Predictions and precaution lists are educational decision-support only, not a medical diagnosis. The probability is model output, not a verified clinical risk estimate. Consult a qualified clinician for interpretation.
