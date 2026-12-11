import { useState, useEffect, useCallback } from 'react'
import { Building2, Banknote, User, AlertCircle, CheckCircle, Edit2, Save, X, Phone, Mail } from 'lucide-react'
import { adminService } from '../../../services/adminService'

function FieldRow({ label, value, missing }) {
  return (
    <div style={{ display: 'flex', gap: '10px', padding: '7px 0', borderBottom: '1px solid #f1f5f9', alignItems: 'flex-start' }}>
      <div style={{ width: '130px', flexShrink: 0, fontSize: '0.78rem', color: '#64748b', fontWeight: 600, paddingTop: '1px' }}>{label}</div>
      <div style={{ flex: 1, fontSize: '0.8125rem', fontWeight: missing ? 400 : 500, color: missing ? '#dc2626' : '#111827', fontStyle: missing ? 'italic' : 'normal' }}>
        {missing ? 'Not provided' : (value || '—')}
      </div>
      {missing
        ? <AlertCircle size={13} color="#dc2626" style={{ flexShrink: 0, marginTop: '2px' }} />
        : value
          ? <CheckCircle size={13} color="#16a34a" style={{ flexShrink: 0, marginTop: '2px' }} />
          : null}
    </div>
  )
}

export default function ProviderDetailsPanel({ loan, onUpdated }) {
  const [providerRecord, setProviderRecord] = useState(null)
  const [loadingProvider, setLoadingProvider] = useState(false)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    doctorName: '',
    doctorPhone: '',
    doctorEmail: '',
  })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)

  const providerId = loan?.provider?.id || loan?.provider?._id || loan?.suggestedHospitalId
  const linkedProviderName = loan?.providerName || loan?.provider?.name || loan?.hospital || loan?.hospitalName

  useEffect(() => {
    setForm({
      doctorName:  loan?.doctorName  || loan?.providerContact?.doctorName  || '',
      doctorPhone: loan?.doctorPhone || loan?.providerContact?.doctorPhone || '',
      doctorEmail: loan?.doctorEmail || loan?.providerContact?.doctorEmail || '',
    })
  }, [loan?.doctorName, loan?.doctorPhone, loan?.doctorEmail, loan?.providerContact])

  const loadProvider = useCallback(async () => {
    if (!providerId) return
    setLoadingProvider(true)
    try {
      const data = await adminService.getProviderById(providerId)
      if (data) setProviderRecord(data)
    } catch {
      // non-critical — panel degrades gracefully to loan fields
    } finally {
      setLoadingProvider(false)
    }
  }, [providerId])

  useEffect(() => {
    loadProvider()
  }, [loadProvider])

  const handleSave = async () => {
    setSaving(true)
    setSaveError('')
    setSaveSuccess(false)
    try {
      await adminService.updateLoanProviderContact(loan.id, form)
      setSaveSuccess(true)
      setEditing(false)
      onUpdated?.()
      setTimeout(() => setSaveSuccess(false), 4000)
    } catch (err) {
      setSaveError(err.message || 'Failed to save contact details')
    } finally {
      setSaving(false)
    }
  }

  const p = providerRecord || {}
  const lp = loan?.provider || {}

  // Prefer provider record fields; fall back to nested loan.provider, then top-level loan fields
  const accountNumber = p.accountNumber || lp.accountNumber || loan?.providerAccountNumber || null
  const accountName   = p.accountName   || lp.accountName   || loan?.providerAccountName   || null
  const bankCode      = p.bankCode      || p.bankName       || lp.bankCode || lp.bankName  || loan?.providerBankCode || null
  const address       = p.address       || lp.address       || loan?.hospitalAddress        || null
  const providerPhone = p.phone         || lp.phone         || loan?.hospitalPhone          || null
  const providerEmail = p.email         || lp.email         || loan?.hospitalEmail          || null

  const hasBankDetails   = !!(accountNumber && accountName && bankCode)
  const hasDoctorDetails = !!(form.doctorName && form.doctorPhone)

  if (!linkedProviderName && !providerId) {
    return (
      <div className="detail-card" style={{ borderLeft: '4px solid #f59e0b' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
          <AlertCircle size={18} color="#f59e0b" style={{ flexShrink: 0, marginTop: '1px' }} />
          <div>
            <h3 style={{ margin: '0 0 4px', fontSize: '0.9375rem', fontWeight: 700, color: '#111827' }}>No Hospital Linked</h3>
            <p style={{ margin: 0, fontSize: '0.8125rem', color: '#64748b' }}>
              Link a hospital from the P2Vest panel below before submitting. The hospital's bank account details will be verified here before submission.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="detail-card" style={{ borderLeft: `4px solid ${hasBankDetails ? '#10b981' : '#f59e0b'}` }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '18px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
          <Building2 size={18} color="#2563eb" style={{ flexShrink: 0, marginTop: '1px' }} />
          <div>
            <h3 style={{ margin: '0 0 3px', fontSize: '0.9375rem', fontWeight: 700, color: '#111827' }}>Provider Details</h3>
            <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>
              Verify all details before submitting. Incorrect bank details cause misdirected payments.
            </p>
          </div>
        </div>
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: '4px',
          padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700,
          background: hasBankDetails ? '#f0fdf4' : '#fffbeb',
          color:      hasBankDetails ? '#16a34a'  : '#d97706',
          border:     `1px solid ${hasBankDetails ? '#bbf7d0' : '#fde68a'}`,
          whiteSpace: 'nowrap',
        }}>
          {hasBankDetails ? <CheckCircle size={12} /> : <AlertCircle size={12} />}
          {hasBankDetails ? 'Bank details complete' : 'Bank details missing'}
        </span>
      </div>

      {/* Hospital info */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#94a3b8', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Building2 size={11} /> Hospital / Facility
          {loadingProvider && <span style={{ fontWeight: 400, color: '#94a3b8', textTransform: 'none' }}>— loading…</span>}
        </div>
        <FieldRow label="Hospital Name"    value={linkedProviderName} missing={!linkedProviderName} />
        <FieldRow label="Address"          value={address}            missing={!address} />
        <FieldRow label="Contact Phone"    value={providerPhone}      missing={!providerPhone} />
        <FieldRow label="Contact Email"    value={providerEmail}      missing={!providerEmail} />
      </div>

      {/* Disbursement bank account — most critical section */}
      <div style={{
        marginBottom: '16px', padding: '12px 14px', borderRadius: '8px',
        background: hasBankDetails ? '#f0fdf4' : '#fef9c3',
        border: `1px solid ${hasBankDetails ? '#bbf7d0' : '#fde68a'}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
          <Banknote size={15} color={hasBankDetails ? '#16a34a' : '#d97706'} />
          <span style={{
            fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '0.07em',
            color: hasBankDetails ? '#15803d' : '#92400e',
          }}>
            Disbursement Account {hasBankDetails ? '— on file' : '— INCOMPLETE'}
          </span>
        </div>

        {!hasBankDetails && (
          <div style={{ padding: '8px 10px', borderRadius: '6px', background: '#fef2f2', border: '1px solid #fecaca', marginBottom: '10px' }}>
            <p style={{ margin: 0, fontSize: '0.8125rem', color: '#dc2626', fontWeight: 600 }}>
              ⚠ One or more bank fields are missing. Go to Provider Management → edit this hospital to add the account number, account name, and bank code before submitting to P2Vest.
            </p>
          </div>
        )}

        <FieldRow label="Account Number" value={accountNumber} missing={!accountNumber} />
        <FieldRow label="Account Name"   value={accountName}   missing={!accountName} />
        <FieldRow label="Bank"           value={bankCode}       missing={!bankCode} />
      </div>

      {/* Doctor / treating contact */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <User size={11} /> Treating Doctor / Referral Contact
          </div>
          {!editing && (
            <button
              onClick={() => { setEditing(true); setSaveError('') }}
              style={{
                display: 'flex', alignItems: 'center', gap: '4px',
                padding: '4px 10px', borderRadius: '6px',
                border: '1px solid #e2e8f0', background: '#f8fafc',
                color: '#374151', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
              }}
            >
              <Edit2 size={12} /> {hasDoctorDetails ? 'Edit' : 'Add details'}
            </button>
          )}
        </div>

        {editing ? (
          <div style={{ padding: '12px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>
                  <User size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />Doctor / Contact Name
                </label>
                <input
                  type="text"
                  value={form.doctorName}
                  onChange={(e) => setForm((f) => ({ ...f, doctorName: e.target.value }))}
                  placeholder="e.g. Dr. Amara Okafor"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff', color: '#111827' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>
                  <Phone size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />Doctor Phone
                </label>
                <input
                  type="tel"
                  value={form.doctorPhone}
                  onChange={(e) => setForm((f) => ({ ...f, doctorPhone: e.target.value }))}
                  placeholder="+234 XXX XXX XXXX"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff', color: '#111827' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', marginBottom: '3px' }}>
                  <Mail size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />Doctor Email
                </label>
                <input
                  type="email"
                  value={form.doctorEmail}
                  onChange={(e) => setForm((f) => ({ ...f, doctorEmail: e.target.value }))}
                  placeholder="doctor@hospital.com"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '7px', border: '1.5px solid #e2e8f0', fontSize: '0.8125rem', background: '#fff', color: '#111827' }}
                />
              </div>
            </div>
            {saveError && (
              <p style={{ margin: '0 0 8px', fontSize: '0.75rem', color: '#dc2626' }}>{saveError}</p>
            )}
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => { setEditing(false); setSaveError('') }}
                style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', background: '#fff', color: '#374151', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}
              >
                <X size={13} /> Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 14px', borderRadius: '6px', border: 'none', background: '#2563eb', color: '#fff', fontSize: '0.8125rem', fontWeight: 600, cursor: saving ? 'wait' : 'pointer' }}
              >
                <Save size={13} /> {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <FieldRow label="Doctor Name"  value={form.doctorName}  missing={!form.doctorName} />
            <FieldRow label="Doctor Phone" value={form.doctorPhone} missing={!form.doctorPhone} />
            <FieldRow label="Doctor Email" value={form.doctorEmail} missing={!form.doctorEmail} />
          </>
        )}

        {saveSuccess && (
          <p style={{ margin: '8px 0 0', fontSize: '0.75rem', color: '#16a34a', fontWeight: 600 }}>
            <CheckCircle size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />Contact details saved
          </p>
        )}
      </div>
    </div>
  )
}
