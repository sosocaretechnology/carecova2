import { useEffect, useState } from 'react'
import { User, Phone, Mail, Briefcase, MapPin, AlertCircle, CheckCircle, Edit2, Save, X } from 'lucide-react'
import { adminService } from '../../../services/adminService'
import { firstCentralService } from '../../../services/firstCentralService'

const SCORE_COLOR = (s) => s == null ? '#64748b' : s >= 700 ? '#10b981' : s >= 580 ? '#f59e0b' : '#ef4444'
const SCORE_LABEL = (s) => s == null ? '—' : s >= 700 ? 'Good' : s >= 580 ? 'Fair' : 'Poor'
const fmt = (v) => v != null ? v.toLocaleString() : '—'
const fmtDate = (v) => v ? new Date(v).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

function FieldRow({ label, value, mono, missing }) {
  return (
    <div style={{ display: 'flex', gap: '10px', padding: '7px 0', borderBottom: '1px solid #f1f5f9', alignItems: 'flex-start' }}>
      <div style={{ width: '150px', flexShrink: 0, fontSize: '0.78rem', color: '#64748b', fontWeight: 600, paddingTop: '1px' }}>{label}</div>
      <div style={{ flex: 1, fontSize: '0.8125rem', fontWeight: missing ? 400 : 500, color: missing ? '#94a3b8' : '#111827', fontStyle: missing ? 'italic' : 'normal', fontFamily: mono ? 'monospace' : undefined }}>
        {missing ? 'Not provided' : (value || '—')}
      </div>
      {missing
        ? <AlertCircle size={13} color="#f59e0b" style={{ flexShrink: 0, marginTop: '2px' }} />
        : value
          ? <CheckCircle size={13} color="#16a34a" style={{ flexShrink: 0, marginTop: '2px' }} />
          : null}
    </div>
  )
}

function InfoRow({ label, value, highlight }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: '1px solid #f1f5f9' }}>
      <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500 }}>{label}</span>
      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: highlight || '#1e293b' }}>{value}</span>
    </div>
  )
}

export default function GuarantorTab({ loan, onUpdated }) {
  // Pull guarantor fields from wherever they're stored on the loan object
  const g = loan?.guarantor || {}

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    fullName:           g.fullName           || loan?.guarantorName         || '',
    phone:              g.phone              || loan?.guarantorPhone        || '',
    email:              g.email              || loan?.guarantorEmail        || '',
    bvn:                g.bvn               || loan?.guarantorBvn          || '',
    relationship:       g.relationship       || loan?.guarantorRelationship || '',
    address:            g.address            || loan?.guarantorAddress      || '',
    employmentType:     g.employmentType     || loan?.guarantorEmploymentType || '',
    employerName:       g.employerName       || loan?.guarantorEmployerName  || '',
    monthlyIncome:      g.monthlyIncome      || loan?.guarantorMonthlyIncome  || '',
  })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Bureau check state
  const [bureauResult, setBureauResult] = useState(loan?.guarantorFirstCentralResult || null)
  const [bureauCheckedAt, setBureauCheckedAt] = useState(loan?.guarantorFirstCentralCheckedAt || null)
  const [bureauLoading, setBureauLoading] = useState(false)
  const [bureauError, setBureauError] = useState('')

  useEffect(() => {
    const g2 = loan?.guarantor || {}
    setForm({
      fullName:       g2.fullName       || loan?.guarantorName          || '',
      phone:          g2.phone          || loan?.guarantorPhone         || '',
      email:          g2.email          || loan?.guarantorEmail         || '',
      bvn:            g2.bvn            || loan?.guarantorBvn           || '',
      relationship:   g2.relationship   || loan?.guarantorRelationship  || '',
      address:        g2.address        || loan?.guarantorAddress       || '',
      employmentType: g2.employmentType || loan?.guarantorEmploymentType|| '',
      employerName:   g2.employerName   || loan?.guarantorEmployerName  || '',
      monthlyIncome:  g2.monthlyIncome  || loan?.guarantorMonthlyIncome  || '',
    })
    // Only overwrite an in-session bureau result if the backend has a saved value.
    // Without this guard, calling onUpdated() after a check reloads the loan, which
    // has no guarantorFirstCentralResult (backend endpoint not yet implemented), and
    // the useEffect would wipe the result that was just displayed to the admin.
    const savedResult = loan?.guarantorFirstCentralResult
    if (savedResult) {
      setBureauResult(savedResult)
      setBureauCheckedAt(loan?.guarantorFirstCentralCheckedAt || null)
    }
  }, [loan])

  const handleSave = async () => {
    setSaving(true)
    setSaveError('')
    setSaveSuccess(false)
    try {
      await adminService.updateGuarantor(loan.id, form)
      setSaveSuccess(true)
      setEditing(false)
      onUpdated?.()
      setTimeout(() => setSaveSuccess(false), 4000)
    } catch (err) {
      setSaveError(err.message || 'Failed to save guarantor details')
    } finally {
      setSaving(false)
    }
  }

  const runBureauCheck = async () => {
    const bvn = form.bvn.trim()
    if (!bvn) {
      setBureauError('No BVN on file for this guarantor — add it above first.')
      return
    }
    setBureauLoading(true)
    setBureauError('')
    try {
      const data = await firstCentralService.runGuarantorCreditCheck(loan.id, bvn)
      setBureauResult(data)
      setBureauCheckedAt(data.enquiryDate || new Date().toISOString())
      onUpdated?.()
    } catch (err) {
      setBureauError(err.message || 'Guarantor bureau check failed — please try again.')
    } finally {
      setBureauLoading(false)
    }
  }

  const hasProfile = !!(form.fullName || form.phone || form.bvn)
  const hasBvn = !!form.bvn.trim()

  return (
    <div className="cc-main-sections">

      {/* ── Guarantor Profile Card ───────────────────────── */}
      <div className="detail-card" style={{ borderLeft: '4px solid #8b5cf6' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '18px' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
            <User size={18} color="#8b5cf6" style={{ flexShrink: 0, marginTop: '1px' }} />
            <div>
              <h3 style={{ margin: '0 0 3px', fontSize: '0.9375rem', fontWeight: 700, color: '#111827' }}>Guarantor Profile</h3>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>
                {hasProfile
                  ? `${form.fullName || 'Unnamed guarantor'} — ${form.relationship || 'relationship not specified'}`
                  : 'No guarantor details collected yet.'}
              </p>
            </div>
          </div>
          {!editing && (
            <button
              onClick={() => { setEditing(true); setSaveError('') }}
              style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '5px 12px', borderRadius: '7px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#374151', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}
            >
              <Edit2 size={13} /> {hasProfile ? 'Edit' : 'Add details'}
            </button>
          )}
        </div>

        {editing ? (
          <div style={{ padding: '14px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>
                  <User size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />Full Name
                </label>
                <input type="text" value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} placeholder="e.g. Chukwuemeka Obi" style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>
                  <Phone size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />Phone
                </label>
                <input type="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+234 XXX XXX XXXX" style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>
                  <Mail size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />Email
                </label>
                <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="guarantor@email.com" style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>BVN</label>
                <input type="text" inputMode="numeric" maxLength={11} value={form.bvn} onChange={(e) => setForm((f) => ({ ...f, bvn: e.target.value.replace(/\D/g, '') }))} placeholder="11-digit BVN" style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff', fontFamily: 'monospace' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>Relationship to Patient</label>
                <input type="text" value={form.relationship} onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value }))} placeholder="e.g. Spouse, Parent" style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff' }} />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>
                  <MapPin size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />Address
                </label>
                <input type="text" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="Residential address" style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>
                  <Briefcase size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />Employment Type
                </label>
                <select value={form.employmentType} onChange={(e) => setForm((f) => ({ ...f, employmentType: e.target.value }))} style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff' }}>
                  <option value="">Select…</option>
                  <option value="employed">Employed</option>
                  <option value="self_employed">Self-employed</option>
                  <option value="business_owner">Business owner</option>
                  <option value="retired">Retired</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>Employer / Business Name</label>
                <input type="text" value={form.employerName} onChange={(e) => setForm((f) => ({ ...f, employerName: e.target.value }))} placeholder="e.g. Dangote Group" style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>Monthly Income (NGN)</label>
                <input type="number" value={form.monthlyIncome} onChange={(e) => setForm((f) => ({ ...f, monthlyIncome: e.target.value }))} placeholder="e.g. 250000" min="0" style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff' }} />
              </div>
            </div>

            {saveError && <p style={{ margin: '0 0 10px', fontSize: '0.8rem', color: '#dc2626' }}>{saveError}</p>}

            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button onClick={() => { setEditing(false); setSaveError('') }} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 14px', borderRadius: '7px', border: '1px solid #e2e8f0', background: '#fff', color: '#374151', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}>
                <X size={13} /> Cancel
              </button>
              <button onClick={handleSave} disabled={saving} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 16px', borderRadius: '7px', border: 'none', background: saving ? '#a78bfa' : '#8b5cf6', color: '#fff', fontSize: '0.8125rem', fontWeight: 600, cursor: saving ? 'wait' : 'pointer' }}>
                <Save size={13} /> {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <FieldRow label="Full Name"      value={form.fullName}      missing={!form.fullName} />
            <FieldRow label="Phone"          value={form.phone}         missing={!form.phone} />
            <FieldRow label="Email"          value={form.email}         missing={!form.email} />
            <FieldRow label="BVN"            value={form.bvn ? `${form.bvn.slice(0, 3)}****${form.bvn.slice(-2)}` : ''} mono missing={!form.bvn} />
            <FieldRow label="Relationship"   value={form.relationship}  missing={!form.relationship} />
            <FieldRow label="Address"        value={form.address}       missing={!form.address} />
            <FieldRow label="Employment"     value={form.employmentType} missing={!form.employmentType} />
            <FieldRow label="Employer"       value={form.employerName}  missing={!form.employerName} />
            <FieldRow label="Monthly Income" value={form.monthlyIncome ? `₦${Number(form.monthlyIncome).toLocaleString()}` : ''} missing={!form.monthlyIncome} />
          </div>
        )}

        {saveSuccess && (
          <p style={{ margin: '10px 0 0', fontSize: '0.8rem', color: '#16a34a', fontWeight: 600 }}>
            <CheckCircle size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />Guarantor details saved
          </p>
        )}
      </div>

      {/* ── First Central Bureau Check ───────────────────── */}
      <div className="detail-card" style={{ borderLeft: '4px solid #6366f1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: '0 0 3px', fontSize: '0.9375rem', fontWeight: 700, color: '#111827' }}>FirstCentral Bureau Check</h3>
            <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>
              {bureauResult
                ? `Last checked: ${fmtDate(bureauCheckedAt)}${bureauResult._isMock ? ' · UAT mock data' : ''}`
                : hasBvn
                  ? `BVN on file: ${form.bvn.slice(0, 3)}****${form.bvn.slice(-2)} — ready to check`
                  : 'Add the guarantor\'s BVN above, then run the check.'}
            </p>
          </div>
          <button
            onClick={runBureauCheck}
            disabled={bureauLoading || !hasBvn}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '8px 18px', borderRadius: '8px', border: 'none',
              background: bureauLoading ? '#c7d2fe' : hasBvn ? '#6366f1' : '#e2e8f0',
              color: bureauLoading ? '#6366f1' : hasBvn ? '#fff' : '#94a3b8',
              fontWeight: 700, fontSize: '0.8125rem',
              cursor: bureauLoading || !hasBvn ? 'not-allowed' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {bureauLoading ? 'Checking…' : bureauResult ? 'Re-run Check' : 'Run Bureau Check'}
          </button>
        </div>

        {!hasBvn && (
          <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#fffbeb', border: '1px solid #fde68a', fontSize: '0.8125rem', color: '#92400e', fontWeight: 600, marginBottom: '12px' }}>
            BVN is required to run a FirstCentral bureau check. Add it in the Guarantor Profile above.
          </div>
        )}

        {bureauError && (
          <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca', fontSize: '0.8125rem', color: '#dc2626', fontWeight: 600, marginBottom: '12px' }}>
            {bureauError}
          </div>
        )}

        {bureauResult && (
          <>
            {/* iScore banner */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', background: '#f8faff', borderRadius: '10px', padding: '16px 20px', marginBottom: '16px', border: '1px solid #e0e7ff' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2.5rem', fontWeight: 900, color: SCORE_COLOR(bureauResult.iScore), lineHeight: 1 }}>
                  {bureauResult.iScore ?? '—'}
                </div>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '4px' }}>iScore</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: SCORE_COLOR(bureauResult.iScore) }}>
                  {SCORE_LABEL(bureauResult.iScore)}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
                  Repayment rating: <strong>{bureauResult.riskBand ?? '—'}</strong>
                </div>
                <div style={{ marginTop: '8px', height: '6px', borderRadius: '99px', background: '#e2e8f0', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.min(((bureauResult.iScore || 0) / 850) * 100, 100)}%`, background: SCORE_COLOR(bureauResult.iScore), borderRadius: '99px', transition: 'width 0.6s ease' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#94a3b8', marginTop: '2px' }}>
                  <span>300</span><span>850</span>
                </div>
              </div>
            </div>

            <InfoRow label="Total Facilities"    value={fmt(bureauResult.totalFacilities)} />
            <InfoRow label="Performing"          value={fmt(bureauResult.performingFacilities)} highlight="#10b981" />
            <InfoRow label="Non-Performing"      value={fmt(bureauResult.nonPerformingFacilities)} highlight={bureauResult.nonPerformingFacilities > 0 ? '#ef4444' : undefined} />
            <InfoRow label="Total Outstanding"   value={bureauResult.totalOutstanding != null ? `₦${fmt(bureauResult.totalOutstanding)}` : '—'} />
            <InfoRow label="Total Overdue"       value={bureauResult.totalOverdue != null ? `₦${fmt(bureauResult.totalOverdue)}` : '—'} highlight={bureauResult.totalOverdue > 0 ? '#ef4444' : '#10b981'} />
            <InfoRow label="Consumer ID"         value={bureauResult.consumerID || '—'} />
            <InfoRow label="Checked At"          value={fmtDate(bureauCheckedAt)} />

            {bureauResult._isMock && (
              <div style={{ marginTop: '12px', padding: '8px 12px', background: '#fef9c3', borderRadius: '7px', fontSize: '0.75rem', color: '#a16207', fontWeight: 600 }}>
                ⚠ UAT mock data — connect backend to fetch live bureau results.
              </div>
            )}
          </>
        )}

        {!bureauResult && !bureauLoading && !bureauError && hasBvn && (
          <div style={{ textAlign: 'center', padding: '24px 0', color: '#94a3b8', fontSize: '0.85rem' }}>
            Click <strong>Run Bureau Check</strong> to query FirstCentral with the guarantor's BVN.
          </div>
        )}
      </div>

    </div>
  )
}
