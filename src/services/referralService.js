const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const API_ROOT = API_BASE_URL ? `${API_BASE_URL}/api` : ''
const USE_BACKEND = !!API_BASE_URL

function getAdminToken() {
  try {
    const s = localStorage.getItem('carecova_admin_session')
    return s ? JSON.parse(s)?.accessToken : null
  } catch { return null }
}

function getCustomerToken() {
  try {
    const s = localStorage.getItem('carecova_customer_session')
    return s ? JSON.parse(s)?.accessToken : null
  } catch { return null }
}

async function adminRequest(path, options = {}) {
  const token = getAdminToken()
  const headers = { 'Content-Type': 'application/json', ...options.headers }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${API_ROOT}${path}`, { ...options, headers })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.message || `Request failed (${res.status})`)
  }
  return res.json()
}

async function customerRequest(path, options = {}) {
  const token = getCustomerToken()
  const headers = { 'Content-Type': 'application/json', ...options.headers }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${API_ROOT}${path}`, { ...options, headers })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.message || `Request failed (${res.status})`)
  }
  return res.json()
}

function generateLocalCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export const referralService = {
  validateCode: async (code) => {
    if (!code || !USE_BACKEND) return null
    try {
      const data = await fetch(`${API_ROOT}/referral-codes/validate/${code.trim().toUpperCase()}`)
        .then((r) => r.ok ? r.json() : null)
      return data
    } catch {
      return null
    }
  },

  getMyReferralCode: async () => {
    if (!USE_BACKEND) {
      const cached = localStorage.getItem('carecova_referral_code')
      if (cached) return { code: cached, referralCount: 0, referralEarnings: 0 }
      return null
    }
    try {
      return await customerRequest('/loan-applications/my-referral-code')
    } catch {
      return null
    }
  },

  // Admin: list all referral codes
  listCodes: async (params = {}) => {
    if (!USE_BACKEND) return { items: [], total: 0 }
    const qs = new URLSearchParams(params).toString()
    return adminRequest(`/admin/referral-codes${qs ? `?${qs}` : ''}`)
  },

  // Admin: create a code for an influencer or staff member
  createCode: async ({ ownerName, ownerEmail, type, customCode }) => {
    if (!USE_BACKEND) {
      return {
        id: Date.now().toString(),
        code: customCode || generateLocalCode(),
        ownerName, ownerEmail, type,
        referralCount: 0,
        referralEarnings: 0,
        status: 'active',
        createdAt: new Date().toISOString(),
      }
    }
    return adminRequest('/admin/referral-codes', {
      method: 'POST',
      body: JSON.stringify({ ownerName, ownerEmail, type, customCode }),
    })
  },

  // Admin: toggle code active/disabled
  toggleStatus: async (codeId, status) => {
    if (!USE_BACKEND) return { status }
    return adminRequest(`/admin/referral-codes/${codeId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  },

  // Admin: delete a code
  deleteCode: async (codeId) => {
    if (!USE_BACKEND) return {}
    return adminRequest(`/admin/referral-codes/${codeId}`, { method: 'DELETE' })
  },
}
