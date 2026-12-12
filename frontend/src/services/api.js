const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
export async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, options)
  if (!response.ok) throw new Error((await response.json()).detail || 'The service could not complete this request.')
  return response.json()
}
