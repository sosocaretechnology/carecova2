import { useState, useEffect } from 'react'
import { Plus, Copy, ToggleLeft, ToggleRight, Trash2, CheckCircle, Users, Star } from 'lucide-react'
import { referralService } from '../../services/referralService'

const TYPE_LABELS = { influencer: 'Influencer', staff: 'Staff', user: 'User' }
const TYPE_COLORS = { influencer: '#7c3aed', staff: '#2563eb', user: '#10b981' }

const EMPTY_FORM = { ownerName: '', ownerEmail: '', type: 'influencer', customCode: '' }

export default function ReferralCodes() {
  const [tab, setTab] = useState('managed') // 'managed' | 'users'
  const [codes, setCodes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [createLoading, setCreateLoading] = useState(false)
  const [createError, setCreateError] = useState('')
  const [copiedId, setCopiedId] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await referralService.listCodes()
      setCodes(Array.isArray(data) ? data : (data?.items || []))
    } catch (err) {
      setError(err.message || 'Failed to load referral codes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const managedCodes = codes.filter((c) => c.type === 'influencer' || c.type === 'staff')
  const userCodes = codes.filter((c) => c.type === 'user')

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.ownerName.trim()) { setCreateError('Owner name is required'); return }
    setCreateLoading(true)
    setCreateError('')
    try {
      const created = await referralService.createCode(form)
      setCodes((prev) => [created, ...prev])
      setShowModal(false)
      setForm(EMPTY_FORM)
    } catch (err) {
      setCreateError(err.message || 'Failed to create referral code')
    } finally {
      setCreateLoading(false)
    }
  }

  const handleToggle = async (code) => {
    const newStatus = code.status === 'active' ? 'disabled' : 'active'
    try {
      await referralService.toggleStatus(code.id, newStatus)
      setCodes((prev) => prev.map((c) => c.id === code.id ? { ...c, status: newStatus } : c))
    } catch (err) {
      alert(err.message || 'Failed to update status')
    }
  }

  const handleDelete = async (codeId) => {
    if (!window.confirm('Delete this referral code?')) return
    try {
      await referralService.deleteCode(codeId)
      setCodes((prev) => prev.filter((c) => c.id !== codeId))
    } catch (err) {
      alert(err.message || 'Failed to delete code')
    }
  }

  const handleCopy = (code, id) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 1500)
    })
  }

  const tabStyle = (active) => ({
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 18px', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer',
    fontSize: '0.875rem',
    background: active ? '#2563eb' : 'transparent',
    color: active ? '#fff' : '#64748b',
    transition: 'background 0.15s, color 0.15s',
  })

  const CodeTable = ({ rows, showActions }) => (
    rows.length === 0 ? (
      <div style={{ textAlign: 'center', padding: 48, color: '#94a3b8', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12 }}>
        <p style={{ fontWeight: 600, color: '#64748b', marginBottom: 8 }}>
          {showActions ? 'No staff or influencer codes yet' : 'No user referral codes yet'}
        </p>
        <p style={{ fontSize: '0.875rem' }}>
          {showActions
            ? 'Create the first code using the button above.'
            : 'User codes are auto-generated when customers submit an application.'}
        </p>
      </div>
    ) : (
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              {['Code', 'Owner', 'Type', 'Referrals', 'Earnings', 'Status', ...(showActions ? ['Actions'] : [])].map((h) => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 700, color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: '1rem', letterSpacing: '0.08em', color: '#1e293b' }}>{c.code}</span>
                    <button onClick={() => handleCopy(c.code, c.id)} title="Copy" style={{ background: 'none', border: 'none', cursor: 'pointer', color: copiedId === c.id ? '#10b981' : '#94a3b8', padding: 2 }}>
                      {copiedId === c.id ? <CheckCircle size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ fontWeight: 600, color: '#1e293b' }}>{c.ownerName || c.ownerPhone || '—'}</div>
                  {c.ownerEmail && <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>{c.ownerEmail}</div>}
                  {c.ownerPhone && !c.ownerName && <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>{c.ownerPhone}</div>}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ background: TYPE_COLORS[c.type] + '18', color: TYPE_COLORS[c.type], fontWeight: 700, fontSize: '0.75rem', padding: '3px 8px', borderRadius: 20 }}>{TYPE_LABELS[c.type] || c.type}</span>
                </td>
                <td style={{ padding: '12px 16px', color: '#1e293b', fontWeight: 600 }}>{c.referralCount ?? 0}</td>
                <td style={{ padding: '12px 16px', color: '#10b981', fontWeight: 600 }}>₦{(c.referralEarnings ?? 0).toLocaleString()}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ background: c.status === 'active' ? '#dcfce7' : '#f1f5f9', color: c.status === 'active' ? '#16a34a' : '#94a3b8', fontWeight: 700, fontSize: '0.75rem', padding: '3px 8px', borderRadius: 20 }}>
                    {c.status === 'active' ? 'Active' : 'Disabled'}
                  </span>
                </td>
                {showActions && (
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => handleToggle(c)} title={c.status === 'active' ? 'Disable' : 'Enable'} style={{ background: 'none', border: 'none', cursor: 'pointer', color: c.status === 'active' ? '#f59e0b' : '#10b981' }}>
                        {c.status === 'active' ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                      </button>
                      <button onClick={() => handleDelete(c.id)} title="Delete" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  )

  return (
    <div style={{ padding: '24px 32px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', color: '#1e293b' }}>Referral Codes</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.875rem' }}>Manage referral codes and track earnings.</p>
        </div>
        {tab === 'managed' && (
          <button
            onClick={() => { setShowModal(true); setCreateError('') }}
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 18px', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}
          >
            <Plus size={16} /> Create Code
          </button>
        )}
      </div>

      {/* Stats summary */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 24, flexWrap: 'wrap' }}>
        {[
          { label: 'Total codes', value: codes.length },
          { label: 'Staff & Influencer', value: managedCodes.length },
          { label: 'User codes', value: userCodes.length },
          { label: 'Total referrals', value: codes.reduce((s, c) => s + (c.referralCount ?? 0), 0) },
          { label: 'Total earnings', value: `₦${codes.reduce((s, c) => s + (c.referralEarnings ?? 0), 0).toLocaleString()}` },
        ].map((stat) => (
          <div key={stat.label} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 20px', flex: '1 1 120px', minWidth: 120 }}>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94a3b8', marginBottom: 4 }}>{stat.label}</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#1e293b' }}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Tab switcher */}
      <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', borderRadius: 10, padding: 4, marginBottom: 20, width: 'fit-content' }}>
        <button style={tabStyle(tab === 'managed')} onClick={() => setTab('managed')}>
          <Star size={14} /> Staff &amp; Influencers
        </button>
        <button style={tabStyle(tab === 'users')} onClick={() => setTab('users')}>
          <Users size={14} /> User Referrals
          {userCodes.length > 0 && (
            <span style={{ background: tab === 'users' ? 'rgba(255,255,255,0.3)' : '#2563eb', color: '#fff', borderRadius: 20, fontSize: '0.72rem', padding: '1px 7px', marginLeft: 2, fontWeight: 700 }}>
              {userCodes.length}
            </span>
          )}
        </button>
      </div>

      {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 14px', borderRadius: 8, marginBottom: 16, fontSize: '0.875rem' }}>{error}</div>}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: '#94a3b8' }}>Loading...</div>
      ) : tab === 'managed' ? (
        <CodeTable rows={managedCodes} showActions />
      ) : (
        <>
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: '0.85rem', color: '#1d4ed8' }}>
            User referral codes are auto-generated for every customer when they submit an application. They can be viewed and shared from the customer's profile.
          </div>
          <CodeTable rows={userCodes} showActions={false} />
        </>
      )}

      {/* Create Code Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: '28px 32px', width: '100%', maxWidth: 440, boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }}>
            <h2 style={{ margin: '0 0 20px', fontSize: '1.1rem', color: '#1e293b' }}>Create Referral Code</h2>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 5, color: '#374151' }}>Owner Name <span style={{ color: 'red' }}>*</span></label>
                <input className="input" value={form.ownerName} onChange={(e) => setForm((p) => ({ ...p, ownerName: e.target.value }))} placeholder="e.g. Chisom Okafor" required style={{ width: '100%' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 5, color: '#374151' }}>Owner Email (optional)</label>
                <input className="input" type="email" value={form.ownerEmail} onChange={(e) => setForm((p) => ({ ...p, ownerEmail: e.target.value }))} placeholder="email@example.com" style={{ width: '100%' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 5, color: '#374151' }}>Type</label>
                <select className="input" value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} style={{ width: '100%' }}>
                  <option value="influencer">Influencer</option>
                  <option value="staff">Staff</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 5, color: '#374151' }}>Custom Code (optional — auto-generated if blank)</label>
                <input className="input" value={form.customCode} onChange={(e) => setForm((p) => ({ ...p, customCode: e.target.value.toUpperCase() }))} placeholder="Leave blank to auto-generate" maxLength={12} style={{ width: '100%', textTransform: 'uppercase', letterSpacing: '0.08em' }} />
              </div>
              {createError && <p style={{ color: '#ef4444', fontSize: '0.82rem', margin: 0 }}>{createError}</p>}
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: '10px', background: '#f1f5f9', border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer', color: '#475569' }}>Cancel</button>
                <button type="submit" disabled={createLoading} style={{ flex: 2, padding: '10px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: createLoading ? 'not-allowed' : 'pointer' }}>
                  {createLoading ? 'Creating…' : 'Create Code'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
