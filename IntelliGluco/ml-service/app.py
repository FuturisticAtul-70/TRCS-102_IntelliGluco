import os
from pathlib import Path
from functools import lru_cache
import joblib
import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from io import BytesIO

import numpy as np
import tensorflow as tf
from PIL import Image
from fastapi import UploadFile, File
from tensorflow.keras.applications.efficientnet import preprocess_input
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.image import img_to_array
load_dotenv()
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = Path(os.getenv('DIABETES_MODEL_PATH', str(BASE_DIR / 'models/diabetes_pr1lk_model.joblib')))
SCALER_PATH = Path(os.getenv('DIABETES_SCALER_PATH', str(BASE_DIR / 'models/dia1lk_scaler(1).joblib')))
RETINOPATHY_MODEL_PATH = Path(
    os.getenv(
        "RETINOPATHY_MODEL_PATH",
        str(BASE_DIR / "models/Diabetic_Retinopathy_99.keras")
    )
)

RETINOPATHY_CLASSES = [
    "No_DR",
    "Mild",
    "Moderate",
    "Severe",
    "Proliferative_DR",
]
app = FastAPI(title='IntelliGluco ML Service', version='1.0.0')

FEATURE_COLUMNS = [
    'gender', 'age', 'hypertension', 'heart_disease', 'smoking_history',
    'bmi', 'hbA1c_level', 'blood_glucose_level', 'obese', 'high_glucose', 'BMI_Glucose'
]

class DiabetesInput(BaseModel):
    gender: int = Field(ge=0, le=1)
    age: float = Field(ge=1, le=120)
    hypertension: int = Field(ge=0, le=1)
    heart_disease: int = Field(ge=0, le=1)
    smoking_history: int = Field(ge=0, le=5)
    bmi: float = Field(ge=10, le=100)
    hba1c: float = Field(ge=3, le=15)
    blood_glucose: float = Field(ge=50, le=800)
    obese: int = Field(ge=0, le=1)
    high_glucose: int = Field(ge=0, le=1)
    bmi_glucose: float = Field(ge=500, le=18000)

@lru_cache(maxsize=1)
def load_models():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f'Model not found: {MODEL_PATH}')
    if not SCALER_PATH.exists():
        raise FileNotFoundError(f'Scaler not found: {SCALER_PATH}')
    return joblib.load(MODEL_PATH), joblib.load(SCALER_PATH)

@app.get('/health')
def health():
    return {'status': 'ok', 'service': 'IntelliGluco ML Service'}

@app.post('/predict/diabetes')
def predict_diabetes(data: DiabetesInput):
    try:
        model, scaler = load_models()
        row = {
            'gender': data.gender,
            'age': data.age,
            'hypertension': data.hypertension,
            'heart_disease': data.heart_disease,
            'smoking_history': data.smoking_history,
            'bmi': data.bmi,
            'hbA1c_level': data.hba1c,
            'blood_glucose_level': data.blood_glucose,
            'obese': data.obese,
            'high_glucose': data.high_glucose,
            'BMI_Glucose': data.bmi_glucose,
        }
        frame = pd.DataFrame([row], columns=FEATURE_COLUMNS)
        scaled = scaler.transform(frame)
        prediction = int(model.predict(scaled)[0])
        probabilities = model.predict_proba(scaled)[0]
        if len(probabilities) < 2:
            raise ValueError('Model did not return two class probabilities.')
        # This preserves the class-index assumption in the provided Streamlit code:
        # probability[1] is the diabetic probability. Verify model.classes_ to confirm.
        diabetic_probability = float(probabilities[1])
        return {
            'prediction': prediction,
            'diabeticProbability': diabetic_probability,
            'classProbabilities': [float(x) for x in probabilities],
        }
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f'Model prediction failed: {exc}')
@lru_cache(maxsize=1)
def load_retinopathy_model():
    if not RETINOPATHY_MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Retinopathy model not found: {RETINOPATHY_MODEL_PATH}"
        )

    return load_model(RETINOPATHY_MODEL_PATH)


@app.post("/predict/retinopathy")
async def predict_retinopathy(file: UploadFile = File(...)):
    if file.content_type not in {
        "image/jpeg",
        "image/png",
        "image/jpg",
    }:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPG, JPEG, or PNG image."
        )

    try:
        image_bytes = await file.read()

        image = Image.open(BytesIO(image_bytes)).convert("RGB")
        image = image.resize((300, 300))

        img = img_to_array(image)
        img = preprocess_input(img)
        img = np.expand_dims(img, axis=0)

        model = load_retinopathy_model()
        probabilities = model.predict(img, verbose=0)[0]

        if len(probabilities) != len(RETINOPATHY_CLASSES):
            raise ValueError(
                "Model output does not match the five expected classes."
            )

        if not np.isfinite(probabilities).all():
            raise ValueError("Model returned invalid probabilities.")

        predicted_index = int(np.argmax(probabilities))
        sorted_indices = np.argsort(probabilities)[::-1]

        stage = RETINOPATHY_CLASSES[predicted_index]
        second_index = int(sorted_indices[1])

        return {
            "filename": file.filename,
            "status": "Non-Diabetic" if predicted_index == 0 else "Diabetic",
            "stage": stage,
            "confidence": float(probabilities[predicted_index] * 100),
            "secondStage": RETINOPATHY_CLASSES[second_index],
            "secondConfidence": float(probabilities[second_index] * 100),
            "classProbabilities": {
                name: float(probability)
                for name, probability in zip(
                    RETINOPATHY_CLASSES, probabilities
                )
            },
        }

    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Retinopathy prediction failed: {exc}"
        )

    finally:
        await file.close()