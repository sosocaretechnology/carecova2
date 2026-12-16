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

// Deterministic code from a phone number — same phone always produces the same code
function generateCodeForPhone(phone) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return generateLocalCode()
  // FNV-1a-inspired hash — produces a stable 8-char code for the same phone
  let h = 2166136261
  for (let i = 0; i < digits.length; i++) {
    h ^= digits.charCodeAt(i)
    h = (Math.imul(h, 16777619)) >>> 0
  }
  let code = ''
  for (let i = 0; i < 8; i++) {
    h = (Math.imul(h ^ (h >>> 16), 2246822507)) >>> 0
    h = (Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0
    h = h ^ (h >>> 16)
    code += chars[h % chars.length]
  }
  return code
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

  // Returns the user's referral code with stats. Phone is used to generate a stable local code.
  getMyReferralCode: async (phone) => {
    if (USE_BACKEND) {
      try {
        const result = await customerRequest('/loan-applications/my-referral-code')
        const code = result?.code
        const isValid = code && !code.includes('undefined') && !code.includes('null') && code.length <= 16
        if (isValid) return result
      } catch {}
    }
    // Local fallback: generate a stable code tied to this phone number
    const storageKey = 'carecova_my_referral'
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || 'null')
      if (stored?.code && stored?.phone === phone) {
        return { code: stored.code, referralCount: 0, referralEarnings: 0, _isLocal: true }
      }
      const code = phone ? generateCodeForPhone(phone) : generateLocalCode()
      localStorage.setItem(storageKey, JSON.stringify({ code, phone: phone || '', generatedAt: new Date().toISOString() }))
      return { code, referralCount: 0, referralEarnings: 0, _isLocal: true }
    } catch {
      return null
    }
  },

  // Customer: fetch referral stats (count + earnings) from backend
  getMyReferralStats: async () => {
    if (!USE_BACKEND) return { referralCount: 0, referralEarnings: 0 }
    try {
      return await customerRequest('/loan-applications/my-referral-stats')
    } catch {
      return { referralCount: 0, referralEarnings: 0 }
    }
  },

  // Admin: list all referral codes (pass params like { type: 'user' } to filter)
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
