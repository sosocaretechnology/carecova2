import { useState } from 'react'
import { ExternalLink, CheckCircle, AlertTriangle, XCircle } from 'lucide-react'

const SCORE_CONFIG = {
  low:    { label: 'Low Risk',    color: '#10b981', bg: '#dcfce7' },
  medium: { label: 'Medium Risk', color: '#f59e0b', bg: '#fef9c3' },
  high:   { label: 'High Risk',   color: '#ef4444', bg: '#fee2e2' },
}

function ProfileLink({ label, value, urlPrefix }) {
  if (!value) return <div style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{label}: —</div>
  const url = value.startsWith('http') ? value : `${urlPrefix}${value.replace(/^@/, '')}`
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: '#374151' }}>
      <span style={{ fontWeight: 600, color: '#64748b', minWidth: 70 }}>{label}:</span>
      <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb', display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>
        {value} <ExternalLink size={11} style={{ flexShrink: 0 }} />
      </a>
    </div>
  )
}

export default function SocialMediaCard({ loan, onUpdated }) {
  const { socialLinkedin, socialInstagram, socialFacebook, socialTwitter, socialMediaScore, socialMediaFlags } = loan

  const [adminStatus, setAdminStatus] = useState(loan.socialMediaAdminStatus || null)
  const [adminNote, setAdminNote] = useState(loan.socialMediaAdminNote || '')
  const [saving, setSaving] = useState(false)
  const [noteInput, setNoteInput] = useState(loan.socialMediaAdminNote || '')
  const [editing, setEditing] = useState(false)

  const hasAny = socialLinkedin || socialInstagram || socialFacebook || socialTwitter
  const score = socialMediaScore || (hasAny ? 'medium' : 'high')
  const flags = Array.isArray(socialMediaFlags) ? socialMediaFlags : []
  const cfg = SCORE_CONFIG[score] || SCORE_CONFIG.high

  const handleSave = async (status) => {
    setSaving(true)
    try {
      // Fire-and-forget to backend if available; fall through on failure
      const API_ROOT = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '') + '/api'
      const session = JSON.parse(localStorage.getItem('carecova_admin_session') || '{}')
      const token = session?.accessToken
      if (token) {
        await fetch(`${API_ROOT}/admin/loan-applications/${loan.id}/social-media-review`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ status, note: noteInput }),
        }).catch(() => {})
      }
      setAdminStatus(status)
      setAdminNote(noteInput)
      setEditing(false)
      onUpdated?.()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="detail-card" style={{ borderLeft: '4px solid #8b5cf6' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
        <div>
          <h2 style={{ margin: 0 }}>Social Media Check</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#64748b' }}>Profiles submitted by applicant and auto-flag analysis.</p>
        </div>
        <span style={{ background: cfg.bg, color: cfg.color, fontWeight: 700, fontSize: '0.75rem', padding: '4px 10px', borderRadius: 20, whiteSpace: 'nowrap' }}>
          {cfg.label}
        </span>
      </div>

      {/* Profiles */}
      <div style={{ background: '#f8fafc', borderRadius: 8, padding: '12px 14px', marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <ProfileLink label="LinkedIn"  value={socialLinkedin}  urlPrefix="https://linkedin.com/in/"  />
        <ProfileLink label="Instagram" value={socialInstagram} urlPrefix="https://instagram.com/"    />
        <ProfileLink label="Facebook"  value={socialFacebook}  urlPrefix="https://facebook.com/"     />
        <ProfileLink label="Twitter/X" value={socialTwitter}   urlPrefix="https://x.com/"            />
      </div>

      {/* Flags */}
      {flags.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <p style={{ fontWeight: 700, fontSize: '0.78rem', color: '#64748b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Auto-detected flags</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {flags.map((f, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.82rem', color: '#dc2626' }}>
                <AlertTriangle size={13} style={{ flexShrink: 0 }} /> {f}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Admin Review */}
      <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 14 }}>
        <p style={{ fontWeight: 700, fontSize: '0.78rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Admin Review</p>

        {adminStatus && !editing ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              {adminStatus === 'verified'
                ? <CheckCircle size={16} style={{ color: '#10b981' }} />
                : <XCircle size={16} style={{ color: '#ef4444' }} />}
              <span style={{ fontWeight: 700, fontSize: '0.875rem', color: adminStatus === 'verified' ? '#10b981' : '#ef4444' }}>
                {adminStatus === 'verified' ? 'Verified' : 'Flagged'}
              </span>
            </div>
            {adminNote && <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0 0 8px' }}>{adminNote}</p>}
            <button onClick={() => setEditing(true)} style={{ background: 'none', border: '1px solid #e2e8f0', borderRadius: 6, padding: '5px 12px', cursor: 'pointer', fontSize: '0.78rem', color: '#475569', fontWeight: 600 }}>Edit review</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <textarea
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Add a note (optional)"
              rows={2}
              style={{ border: '1.5px solid #e2e8f0', borderRadius: 7, padding: '8px 10px', fontSize: '0.82rem', resize: 'vertical', outline: 'none' }}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => handleSave('verified')} disabled={saving} style={{ flex: 1, background: '#10b981', color: '#fff', border: 'none', borderRadius: 7, padding: '8px', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontSize: '0.82rem' }}>
                Mark Verified
              </button>
              <button onClick={() => handleSave('flagged')} disabled={saving} style={{ flex: 1, background: '#ef4444', color: '#fff', border: 'none', borderRadius: 7, padding: '8px', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontSize: '0.82rem' }}>
                Mark Flagged
              </button>
              {editing && <button onClick={() => setEditing(false)} style={{ padding: '8px 12px', background: '#f1f5f9', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: '0.82rem', color: '#475569' }}>Cancel</button>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
