import { useState } from 'react'
import { CheckCircle, XCircle, RefreshCw } from 'lucide-react'

const REAPPLY_STATUSES = ['reapplication_requested', 'reapplication_approved', 'reapplication_declined']

function getAdminToken() {
  try {
    const s = localStorage.getItem('carecova_admin_session')
    return s ? JSON.parse(s)?.accessToken : null
  } catch { return null }
}

const API_ROOT = ((import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')) + '/api'

export default function ReapplicationCard({ loan, onUpdated }) {
  const isReapplyStatus = REAPPLY_STATUSES.includes(loan.status)
  const isRequested = loan.status === 'reapplication_requested'
  const isApproved = loan.status === 'reapplication_approved'
  const isDeclined = loan.status === 'reapplication_declined'

  const [declineReason, setDeclineReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showDeclineInput, setShowDeclineInput] = useState(false)

  if (!isReapplyStatus) return null

  const callEndpoint = async (endpoint, body = {}) => {
    const token = getAdminToken()
    const headers = { 'Content-Type': 'application/json' }
    if (token) headers['Authorization'] = `Bearer ${token}`
    const res = await fetch(`${API_ROOT}${endpoint}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.message || `Request failed (${res.status})`)
    }
    return res.json().catch(() => ({}))
  }

  const handleApprove = async () => {
    setLoading(true)
    setError('')
    try {
      await callEndpoint(`/admin/loan-applications/${loan.id}/approve-reapply`)
      onUpdated?.()
    } catch (err) {
      setError(err.message || 'Failed to approve reapplication')
    } finally {
      setLoading(false)
    }
  }

  const handleDecline = async () => {
    if (!declineReason.trim()) { setError('Please provide a reason for declining'); return }
    setLoading(true)
    setError('')
    try {
      await callEndpoint(`/admin/loan-applications/${loan.id}/decline-reapply`, { reason: declineReason })
      setShowDeclineInput(false)
      onUpdated?.()
    } catch (err) {
      setError(err.message || 'Failed to decline reapplication')
    } finally {
      setLoading(false)
    }
  }

  const fmtDate = (v) => v ? new Date(v).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—'

  return (
    <div className="detail-card" style={{ borderLeft: '4px solid #f59e0b' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
        <div>
          <h2 style={{ margin: 0 }}>Reapplication Request</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
            Customer has requested to reapply after rejection.
          </p>
        </div>
        <span style={{
          background: isRequested ? '#fef9c3' : isApproved ? '#dcfce7' : '#fee2e2',
          color: isRequested ? '#a16207' : isApproved ? '#16a34a' : '#dc2626',
          fontWeight: 700, fontSize: '0.75rem', padding: '4px 10px', borderRadius: 20,
        }}>
          {isRequested ? 'Pending Review' : isApproved ? 'Approved' : 'Declined'}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16, background: '#f8fafc', borderRadius: 8, padding: '12px 14px' }}>
        <div style={{ display: 'flex', gap: 12, fontSize: '0.82rem' }}>
          <span style={{ color: '#64748b', fontWeight: 600, minWidth: 110 }}>Original ref:</span>
          <span style={{ color: '#1e293b', fontWeight: 700 }}>{loan.applicationCode || loan.id}</span>
        </div>
        <div style={{ display: 'flex', gap: 12, fontSize: '0.82rem' }}>
          <span style={{ color: '#64748b', fontWeight: 600, minWidth: 110 }}>Rejected on:</span>
          <span style={{ color: '#1e293b' }}>{fmtDate(loan.decidedAt || loan.rejectedAt)}</span>
        </div>
        {loan.decisionNotes && (
          <div style={{ display: 'flex', gap: 12, fontSize: '0.82rem' }}>
            <span style={{ color: '#64748b', fontWeight: 600, minWidth: 110 }}>Rejection reason:</span>
            <span style={{ color: '#374151' }}>{loan.decisionNotes}</span>
          </div>
        )}
        <div style={{ display: 'flex', gap: 12, fontSize: '0.82rem' }}>
          <span style={{ color: '#64748b', fontWeight: 600, minWidth: 110 }}>Requested on:</span>
          <span style={{ color: '#1e293b' }}>{fmtDate(loan.reapplyRequestedAt)}</span>
        </div>
        {isDeclined && loan.reapplyDeclineReason && (
          <div style={{ display: 'flex', gap: 12, fontSize: '0.82rem' }}>
            <span style={{ color: '#64748b', fontWeight: 600, minWidth: 110 }}>Decline reason:</span>
            <span style={{ color: '#dc2626' }}>{loan.reapplyDeclineReason}</span>
          </div>
        )}
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '8px 12px', borderRadius: 7, marginBottom: 12, fontSize: '0.82rem', fontWeight: 600 }}>
          {error}
        </div>
      )}

      {isRequested && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {showDeclineInput ? (
            <>
              <textarea
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                placeholder="Reason for declining reapplication (required)"
                rows={3}
                style={{ border: '1.5px solid #e2e8f0', borderRadius: 7, padding: '8px 10px', fontSize: '0.82rem', resize: 'vertical', outline: 'none', width: '100%' }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={handleDecline}
                  disabled={loading}
                  style={{ flex: 1, background: '#ef4444', color: '#fff', border: 'none', borderRadius: 7, padding: '9px', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                >
                  <XCircle size={14} /> {loading ? 'Declining…' : 'Confirm Decline'}
                </button>
                <button onClick={() => setShowDeclineInput(false)} style={{ padding: '9px 14px', background: '#f1f5f9', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: '0.82rem', color: '#475569' }}>Cancel</button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={handleApprove}
                disabled={loading}
                style={{ flex: 1, background: '#10b981', color: '#fff', border: 'none', borderRadius: 7, padding: '9px', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <CheckCircle size={14} /> {loading ? 'Approving…' : 'Approve Reapplication'}
              </button>
              <button
                onClick={() => setShowDeclineInput(true)}
                disabled={loading}
                style={{ flex: 1, background: '#ef4444', color: '#fff', border: 'none', borderRadius: 7, padding: '9px', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <XCircle size={14} /> Decline
              </button>
            </div>
          )}
        </div>
      )}

      {isApproved && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#10b981', fontWeight: 600, fontSize: '0.875rem' }}>
          <CheckCircle size={16} /> Customer has been cleared to submit a new application.
        </div>
      )}

      {isDeclined && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontWeight: 600, fontSize: '0.875rem' }}>
          <XCircle size={16} /> Reapplication was declined.
          <button
            onClick={() => { setShowDeclineInput(false); setError('') }}
            style={{ marginLeft: 'auto', background: 'none', border: '1px solid #e2e8f0', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: 4 }}
          >
            <RefreshCw size={12} /> Reconsider
          </button>
        </div>
      )}
    </div>
  )
}
