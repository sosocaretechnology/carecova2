/**
 * FirstCentral Credit Bureau integration.
 *
 * In backend mode:  proxies through CareCova backend so credentials stay server-side.
 * In local/UAT mode: calls FirstCentral directly using UAT test credentials.
 *
 * Production credentials must live in the backend .env, not here.
 */

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const API_ROOT = API_BASE_URL ? `${API_BASE_URL}/api` : ''
const USE_BACKEND = !!API_BASE_URL

// Reads from .env.local — falls back to public UAT test credentials if not set
const FC_UAT_BASE = import.meta.env.VITE_FC_BASE_URL || 'https://uat.firstcentralcreditbureau.com/firstcentralrestv2'
const FC_UAT_USERNAME = import.meta.env.VITE_FC_USERNAME || 'demo'
const FC_UAT_PASSWORD = import.meta.env.VITE_FC_PASSWORD || 'demo@123'

// Token cache — FirstCentral tokens are valid for 5 hours
let _cachedToken = null
let _tokenFetchedAt = null
const TOKEN_TTL_MS = 4.5 * 60 * 60 * 1000 // 4.5 hours (refresh before expiry)

function getAdminToken() {
  try {
    const s = localStorage.getItem('carecova_admin_session')
    return s ? JSON.parse(s)?.accessToken : null
  } catch { return null }
}

// ─── UAT direct helpers (local mode only) ────────────────────────────────────

async function fcRequest(path, body) {
  const res = await fetch(`${FC_UAT_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`FirstCentral ${path} → HTTP ${res.status}`)
  return res.json()
}

async function getToken() {
  const now = Date.now()
  if (_cachedToken && _tokenFetchedAt && (now - _tokenFetchedAt) < TOKEN_TTL_MS) {
    return _cachedToken
  }
  const data = await fcRequest('/login', { username: FC_UAT_USERNAME, password: FC_UAT_PASSWORD })
  _cachedToken = data?.DataTicket || data?.dataTicket
  _tokenFetchedAt = now
  if (!_cachedToken) throw new Error('FirstCentral login did not return a DataTicket')
  return _cachedToken
}

async function matchConsumer(token, identifier) {
  const data = await fcRequest('/ConnectConsumerMatch', {
    DataTicket: token,
    EnquiryReason: 'Credit Application',
    ConsumerName: '',
    DateOfBirth: '',
    Identification: identifier,
    Accountno: '',
    ProductID: 45, // Consumer Detailed Credit
  })
  const records = Array.isArray(data) ? data : [data]
  const outer = records.find((record) => record && typeof record === 'object') || {}
  const match = (outer.MatchedConsumer || outer.matchedConsumer || [])[0]
  if (!match) throw new Error('No matching consumer record found in FirstCentral')
  return match
}

async function fetchReport(token, match, productId = 70) {
  return fcRequest('/consumerreports', {
    DataTicket: token,
    consumerID: match.ConsumerID || match.consumerID || match.consumerId,
    EnquiryID: match.EnquiryID || match.enquiryId,
    SubscriberEnquiryEngineID: match.SubscriberEnquiryEngineID || match.subscriberEnquiryEngineId,
    consumerMergeList: match.ConsumerMergeList || match.consumerMergeList || match.ConsumerID || match.consumerID || match.consumerId,
    productid: productId,
  })
}

// ─── Mock response for fully local mode (no backend, CORS blocked) ────────────

function buildMockResult(bvn) {
  return {
    _isMock: true,
    bvn,
    iScore: 620,
    riskBand: 'Medium',
    totalFacilities: 3,
    performingFacilities: 2,
    nonPerformingFacilities: 1,
    totalOutstanding: 450000,
    totalOverdue: 85000,
    enquiryDate: new Date().toISOString(),
    summary: 'UAT mock result — connect backend to get live bureau data.',
  }
}

// ─── Backend proxy helpers ────────────────────────────────────────────────────

async function backendCheck(loanId, lookupType = 'bvn') {
  const token = getAdminToken()
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${API_ROOT}/admin/loan-applications/${loanId}/first-central/check`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ lookupType }),
  })
  // 404 means the backend endpoint hasn't been deployed yet — fall through to direct call
  if (res.status === 404) return null
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.message || `Backend first-central check failed (${res.status})`)
  }
  const data = await res.json()
  // Backend returns { error: '...' } with HTTP 200 when credentials not configured
  if (data?.error) throw new Error(data.error)
  return data
}

async function backendGet(path) {
  const token = getAdminToken()
  if (!token) throw new Error('Not authenticated')
  const res = await fetch(`${API_ROOT}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.message || `FirstCentral report request failed (${res.status})`)
  return data
}

// ─── Public API ───────────────────────────────────────────────────────────────

export const firstCentralService = {
  getSavedReport: async (loanId) => {
    if (!USE_BACKEND) return null
    return backendGet(`/admin/loan-applications/${encodeURIComponent(loanId)}/first-central/report`)
  },

  getCustomerReports: async (phone) => {
    if (!USE_BACKEND) return []
    return backendGet(`/admin/loan-applications/customer/${encodeURIComponent(phone)}/first-central/reports`)
  },

  /**
   * Run a full credit bureau check for a loan application.
   * In backend mode: proxied through CareCova API.
   * In UAT/local mode: calls FirstCentral directly (test credentials).
   */
  runGuarantorCreditCheck: async (loanId, guarantorBvn) => {
    if (!guarantorBvn) throw new Error('No guarantor BVN provided')
    if (USE_BACKEND) {
      const token = getAdminToken()
      const headers = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`
      const res = await fetch(`${API_ROOT}/admin/loan-applications/${loanId}/first-central/guarantor-check`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ bvn: guarantorBvn }),
      })
      if (res.status === 404) {
        // Backend doesn't have this endpoint yet — return a mock result rather than
        // falling through to a direct browser-to-FC call (blocked by CORS in production).
        return { ...buildMockResult(guarantorBvn), _isMock: true, _reason: 'Backend guarantor-check endpoint not yet implemented.' }
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.message || `Guarantor bureau check failed (${res.status})`)
      }
      const data = await res.json()
      if (data?.error) throw new Error(data.error)
      return data
    }
    // No backend — direct UAT call (local dev only)
    try {
      const token = await getToken()
      const match = await matchConsumer(token, guarantorBvn)
      const [iScoreRaw, basicCreditRaw] = await Promise.allSettled([
        fetchReport(token, match, 70),
        fetchReport(token, match, 45),
      ])
      return {
        _isMock: false,
        bvn: guarantorBvn,
        lookupType: 'bvn',
        iScore: iScoreRaw.status === 'fulfilled' ? (iScoreRaw.value?.Score ?? iScoreRaw.value?.iScore ?? null) : null,
        riskBand: iScoreRaw.status === 'fulfilled' ? (iScoreRaw.value?.RiskBand ?? iScoreRaw.value?.riskBand ?? null) : null,
        iScoreRaw: iScoreRaw.status === 'fulfilled' ? iScoreRaw.value : null,
        basicCreditRaw: basicCreditRaw.status === 'fulfilled' ? basicCreditRaw.value : null,
        enquiryDate: new Date().toISOString(),
        consumerID: match.ConsumerID || match.consumerID || match.consumerId,
      }
    } catch (err) {
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        return buildMockResult(guarantorBvn)
      }
      throw err
    }
  },

  runCreditCheck: async (loanId, bvn, lookupType = 'bvn', phone = '') => {
    if (USE_BACKEND) {
      const backendResult = await backendCheck(loanId, lookupType)
      // If backend returned a result, use it; if 404 (endpoint not yet deployed), fall through to direct UAT call
      if (backendResult) return backendResult
    }
    const identifier = lookupType === 'phone' ? phone : bvn
    if (!identifier) throw new Error(`No ${lookupType === 'phone' ? 'phone number' : 'BVN'} found on this application`)

    // Direct UAT path: login → match by BVN or phone → iScore and Basic Credit reports.
    try {
      const token = await getToken()
      const match = await matchConsumer(token, identifier)
      // Fetch iScore (70) and Consumer Detailed Credit (45) in parallel
      const [iScoreRaw, basicCreditRaw] = await Promise.allSettled([
        fetchReport(token, match, 70),
        fetchReport(token, match, 45),
      ])
      return {
        _isMock: false,
        bvn: lookupType === 'bvn' ? bvn : undefined,
        lookupType,
        iScore: iScoreRaw.status === 'fulfilled' ? (iScoreRaw.value?.Score ?? iScoreRaw.value?.iScore ?? null) : null,
        riskBand: iScoreRaw.status === 'fulfilled' ? (iScoreRaw.value?.RiskBand ?? iScoreRaw.value?.riskBand ?? null) : null,
        iScoreRaw: iScoreRaw.status === 'fulfilled' ? iScoreRaw.value : null,
        basicCreditRaw: basicCreditRaw.status === 'fulfilled' ? basicCreditRaw.value : null,
        enquiryDate: new Date().toISOString(),
        consumerID: match.ConsumerID || match.consumerID || match.consumerId,
      }
    } catch (err) {
      // CORS will block direct calls in browser in some environments — return mock
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        console.warn('[FirstCentral] Direct call blocked (likely CORS) — using mock data for local testing')
        return buildMockResult(bvn)
      }
      throw err
    }
  },

}
