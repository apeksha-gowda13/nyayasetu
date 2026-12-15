// Vercel routes same-origin /api requests to the backend service. Keep the
// local backend URL for Vite development, unless an explicit base is set.
const API = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8000' : 'https://nyayasetu-vmnz.onrender.com')
export async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API}${path}`, options)
  } catch {
    throw new Error('The service is temporarily unavailable. Please try again in a moment.')
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const detail = typeof body?.detail === 'string' ? body.detail : ''
    const fallback = response.status === 429
      ? 'Please wait a minute and try again.'
      : 'The document could not be processed. Please check the file or text and try again.'
    throw new Error(detail || fallback)
  }
  return response.json()
}
