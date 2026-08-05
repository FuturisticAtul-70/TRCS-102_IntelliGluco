const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`)
  return data
}

export function predictDiabetes(payload) {
  return request('/predictions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function getHistory() {
  return request('/predictions')
}

export function clearHistory() {
  return request('/predictions', { method: 'DELETE', headers: { 'X-Confirm-Delete': 'yes' } })
}

export function getRetinopathyHistory() {
  return request('/retinopathy/history')
}

export function clearRetinopathyHistory() {
  return request('/retinopathy/history', { method: 'DELETE', headers: { 'X-Confirm-Delete': 'yes' } })
}

export async function predictRetinopathy(file) {
  const form = new FormData()
  form.append('image', file)
  return request('/retinopathy/predict', { method: 'POST', body: form })
}
