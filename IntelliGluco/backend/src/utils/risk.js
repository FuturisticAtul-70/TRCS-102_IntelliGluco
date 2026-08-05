export function getRisk(probability) {
  if (probability >= 90) return {
    riskLevel: 'Very High Diabetes Risk',
    precautions: [
      'Seek medical evaluation by a qualified physician promptly.',
      'Ask a healthcare professional whether confirmatory HbA1c, fasting blood glucose, or an oral glucose tolerance test is appropriate.',
      'Discuss dietary changes and glucose monitoring with your healthcare provider.',
      'Maintain a healthy body weight and follow an appropriate physical activity plan.',
      'Discuss blood pressure and cardiovascular risk factors with your clinician.',
    ]
  }
  if (probability >= 75) return {
    riskLevel: 'High Diabetes Risk',
    precautions: [
      'Consult a physician for further evaluation.',
      'Ask whether HbA1c and fasting blood glucose testing is appropriate.',
      'Choose a balanced diet with vegetables, whole grains, and lean proteins.',
      'Build regular physical activity into your routine if medically appropriate.',
      'Monitor body weight and blood pressure as advised.',
      'Reduce sugary drinks and highly processed foods.'
    ]
  }
  if (probability >= 60) return {
    riskLevel: 'Moderate Diabetes Risk',
    precautions: [
      'Maintain healthy eating habits and regular physical activity.',
      'Limit foods high in added sugars and refined carbohydrates.',
      'Maintain a healthy body weight.',
      'Consider routine diabetes screening with a healthcare professional.'
    ]
  }
  return {
    riskLevel: 'Mild Diabetes Risk',
    precautions: [
      'Continue healthy eating habits and regular exercise.',
      'Maintain a healthy body weight.',
      'Schedule preventive health checkups as recommended.',
      'Seek medical advice if concerning symptoms develop.'
    ]
  }
}

export function getNonDiabeticAdvice() {
  return {
    riskLevel: 'No Diabetes Predicted',
    precautions: [
      'Continue maintaining a healthy lifestyle.',
      'Exercise regularly and maintain a healthy body weight.',
      'Follow a balanced diet with limited added sugars.',
      'Have routine health checkups and screening as recommended.'
    ]
  }
}
