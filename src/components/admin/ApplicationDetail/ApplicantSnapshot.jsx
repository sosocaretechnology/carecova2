import { useState } from 'react'
import StatusBadge from '../../StatusBadge'
import { useRiskBadge } from '../../../hooks/useAffordabilityCheck'
import { adminService } from '../../../services/adminService'

function CoBorrowerActions({ loanId, coBorrower, index }) {
    const [monoStatus, setMonoStatus] = useState(null)
    const [emailStatus, setEmailStatus] = useState(null)

    const sendMonoLink = async () => {
        setMonoStatus('sending')
        try {
            await adminService.initiateCoBorrowerMonoConnect(loanId, coBorrower)
            setMonoStatus('sent')
        } catch (err) {
            setMonoStatus('error')
            console.error(err)
        }
    }

    const sendEmail = async () => {
        setEmailStatus('sending')
        try {
            await adminService.notifyCoBorrowersByAdmin(loanId, [coBorrower])
            setEmailStatus('sent')
        } catch (err) {
            setEmailStatus('error')
            console.error(err)
        }
    }

    return (
        <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
            <button
                onClick={sendEmail}
                disabled={emailStatus === 'sending' || emailStatus === 'sent'}
                style={{ padding: '6px 14px', borderRadius: '8px', border: '1.5px solid #8b5cf6', background: emailStatus === 'sent' ? '#f5f3ff' : '#fff', color: '#8b5cf6', fontSize: '0.75rem', fontWeight: 700, cursor: emailStatus === 'sent' ? 'default' : 'pointer' }}
            >
                {emailStatus === 'sending' ? 'Sending…' : emailStatus === 'sent' ? '✓ Email Sent' : emailStatus === 'error' ? 'Retry Email' : 'Send Notification Email'}
            </button>
            <button
                onClick={sendMonoLink}
                disabled={monoStatus === 'sending' || monoStatus === 'sent'}
                style={{ padding: '6px 14px', borderRadius: '8px', border: '1.5px solid #0ea5e9', background: monoStatus === 'sent' ? '#f0f9ff' : '#fff', color: '#0ea5e9', fontSize: '0.75rem', fontWeight: 700, cursor: monoStatus === 'sent' ? 'default' : 'pointer' }}
            >
                {monoStatus === 'sending' ? 'Sending…' : monoStatus === 'sent' ? '✓ Mono Link Sent' : monoStatus === 'error' ? 'Retry Mono Link' : 'Send Mono Link'}
            </button>
        </div>
    )
}

export default function ApplicantSnapshot({ loan, onUpdated }) {
    const getDocumentStatus = (docKey) => {
        if (!loan.documents) return 'missing'
        const doc = loan.documents[docKey]
        if (!doc) return 'missing'
        return doc.status || 'uploaded'
    }

    const formatDocName = (key) => key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())

    const [editingIdentity, setEditingIdentity] = useState(false)
    const [bvnInput, setBvnInput] = useState(loan.bvn || '')
    const [ninInput, setNinInput] = useState(loan.nin || '')
    const [savingIdentity, setSavingIdentity] = useState(false)
    const [identityError, setIdentityError] = useState('')

    const [editingGuarantor, setEditingGuarantor] = useState(false)
    const [gForm, setGForm] = useState({
      guarantorName: '',
      guarantorPhone: '',
      guarantorEmail: '',
      guarantorBvn: '',
      guarantorRelationship: '',
      guarantorEmploymentSector: '',
      guarantorMonthlyIncome: '',
    })
    const [savingGuarantor, setSavingGuarantor] = useState(false)
    const [guarantorError, setGuarantorError] = useState('')

    const openGuarantorEdit = () => {
      setGForm({
        guarantorName: loan.guarantorName || guarantor.fullName || '',
        guarantorPhone: loan.guarantorPhone || guarantor.phone || '',
        guarantorEmail: loan.guarantorEmail || guarantor.email || '',
        guarantorBvn: loan.guarantorBvn || guarantor.bvn || '',
        guarantorRelationship: loan.guarantorRelationship || guarantor.relationship || '',
        guarantorEmploymentSector: loan.guarantorEmploymentSector || guarantor.employmentSector || '',
        guarantorMonthlyIncome: loan.guarantorMonthlyIncome || guarantor.monthlyIncome || '',
      })
      setGuarantorError('')
      setEditingGuarantor(true)
    }

    const handleSaveGuarantor = async () => {
      setSavingGuarantor(true)
      setGuarantorError('')
      try {
        const payload = {
          guarantorName: gForm.guarantorName.trim(),
          guarantorPhone: gForm.guarantorPhone.trim(),
          guarantorEmail: gForm.guarantorEmail.trim(),
          guarantorBvn: gForm.guarantorBvn.trim(),
          guarantorRelationship: gForm.guarantorRelationship.trim(),
          ...(gForm.guarantorEmploymentSector ? { guarantorEmploymentSector: gForm.guarantorEmploymentSector } : {}),
          ...(gForm.guarantorMonthlyIncome ? { guarantorMonthlyIncome: Number(gForm.guarantorMonthlyIncome) } : {}),
          guarantor: {
            fullName: gForm.guarantorName.trim(),
            phone: gForm.guarantorPhone.trim(),
            email: gForm.guarantorEmail.trim(),
            bvn: gForm.guarantorBvn.trim(),
          },
        }
        await adminService.updateGuarantor(loan.id, payload)
        setEditingGuarantor(false)
        onUpdated?.()
      } catch (err) {
        setGuarantorError(err.message || 'Failed to save guarantor details')
      } finally {
        setSavingGuarantor(false)
      }
    }

    const handleSaveIdentity = async () => {
      setSavingIdentity(true)
      setIdentityError('')
      try {
        await adminService.updateLoanIdentity(loan.id, { bvn: bvnInput, nin: ninInput })
        setEditingIdentity(false)
        onUpdated?.()
      } catch (err) {
        setIdentityError(err.message || 'Failed to save')
      } finally {
        setSavingIdentity(false)
      }
    }

    // Safe extraction of nested structures from new Apply hook output
    const location = loan.location || { state: loan.state, city: loan.city }
    const hospital = loan.hospital || { name: loan.hospitalName || loan.hospital, isPartnerSuggested: false }
    const riskMetrics = loan.internalRiskMetrics || loan.affordability || {}
    const guarantor = loan.guarantor || {}
    const guarantorName = loan.guarantorName || guarantor.fullName
    const guarantorPhone = loan.guarantorPhone || guarantor.phone
    const guarantorEmail = loan.guarantorEmail || guarantor.email
    const guarantorBvn = loan.guarantorBvn || guarantor.bvn
    const guarantorRelationship = loan.guarantorRelationship || guarantor.relationship
    const guarantorEmploymentSector = loan.guarantorEmploymentSector || guarantor.employmentSector
    const guarantorMonthlyIncome = loan.guarantorMonthlyIncome || guarantor.monthlyIncome

    // Fallbacks if not set
    const badgeInfo = useRiskBadge(riskMetrics.riskLevel || 'LOW')
    const income = loan.monthlyIncome || loan.monthlyIncomeRange || 0;
    const expenses = loan.monthlyExpenses || 0;
    const dispIncome = riskMetrics.disposableIncome || (income - expenses);

    return (
        <div className="detail-column column-snapshot">
            <div className="detail-card">
                <h2>Applicant Identity</h2>
                <div className="identity-header">
                    {loan.applicantPhoto?.dataUrl && (
                        <div className="identity-photo">
                            <img
                                src={loan.applicantPhoto.dataUrl}
                                alt={loan.fullName || loan.patientName}
                                className="identity-photo-img"
                            />
                        </div>
                    )}
                    <div className="identity-primary">
                        <div className="info-group">
                            <div className="info-label">Full Name</div>
                            <div className="info-value text-lg font-bold">{loan.fullName || loan.patientName}</div>
                        </div>
                        <div className="info-grid mt-3">
                            <div className="info-group">
                                <div className="info-label">Phone</div>
                                <div className="info-value">{loan.phone}</div>
                            </div>
                            <div className="info-group">
                                <div className="info-label">Email</div>
                                <div className="info-value">{loan.email || '—'}</div>
                            </div>
                            {editingIdentity ? (
                              <div className="info-group col-span-2" style={{ gridColumn: '1 / -1' }}>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                                  <div>
                                    <div className="info-label">BVN</div>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      maxLength={11}
                                      value={bvnInput}
                                      onChange={(e) => setBvnInput(e.target.value.replace(/\D/g, ''))}
                                      placeholder="11-digit BVN"
                                      style={{ padding: '6px 10px', borderRadius: '6px', border: '1.5px solid #d1d5db', fontSize: '0.875rem', width: '150px' }}
                                    />
                                  </div>
                                  <div>
                                    <div className="info-label">NIN</div>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      maxLength={11}
                                      value={ninInput}
                                      onChange={(e) => setNinInput(e.target.value.replace(/\D/g, ''))}
                                      placeholder="11-digit NIN"
                                      style={{ padding: '6px 10px', borderRadius: '6px', border: '1.5px solid #d1d5db', fontSize: '0.875rem', width: '150px' }}
                                    />
                                  </div>
                                  <button
                                    onClick={handleSaveIdentity}
                                    disabled={savingIdentity}
                                    style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', background: '#2563eb', color: '#fff', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}
                                  >
                                    {savingIdentity ? 'Saving…' : 'Save'}
                                  </button>
                                  <button
                                    onClick={() => { setEditingIdentity(false); setBvnInput(loan.bvn || ''); setNinInput(loan.nin || '') }}
                                    style={{ padding: '6px 14px', borderRadius: '6px', border: '1px solid #d1d5db', background: '#fff', fontSize: '0.8125rem', cursor: 'pointer' }}
                                  >
                                    Cancel
                                  </button>
                                </div>
                                {identityError && <p style={{ margin: '4px 0 0', fontSize: '0.75rem', color: '#dc2626' }}>{identityError}</p>}
                              </div>
                            ) : (
                              <>
                                <div className="info-group">
                                  <div className="info-label">BVN</div>
                                  <div className="info-value" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {loan.bvn || <span style={{ color: '#ef4444', fontWeight: 600 }}>Missing</span>}
                                    <button
                                      onClick={() => { setEditingIdentity(true); setBvnInput(loan.bvn || ''); setNinInput(loan.nin || '') }}
                                      style={{ fontSize: '0.7rem', padding: '2px 7px', borderRadius: '4px', border: '1px solid #d1d5db', background: '#f9fafb', cursor: 'pointer', color: '#6b7280' }}
                                    >
                                      Edit
                                    </button>
                                  </div>
                                </div>
                                <div className="info-group">
                                  <div className="info-label">NIN</div>
                                  <div className="info-value" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {loan.nin || <span style={{ color: '#ef4444', fontWeight: 600 }}>Missing</span>}
                                    <button
                                      onClick={() => { setEditingIdentity(true); setBvnInput(loan.bvn || ''); setNinInput(loan.nin || '') }}
                                      style={{ fontSize: '0.7rem', padding: '2px 7px', borderRadius: '4px', border: '1px solid #d1d5db', background: '#f9fafb', cursor: 'pointer', color: '#6b7280' }}
                                    >
                                      Edit
                                    </button>
                                  </div>
                                </div>
                              </>
                            )}
                            <div className="info-group">
                                <div className="info-label">Location (Triangulated)</div>
                                <div className="info-value">{location.city}, {location.state}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="detail-card">
                <h2>Employment & Income</h2>
                <div className="info-grid">
                    <div className="info-group">
                        <div className="info-label">Sector</div>
                        <div className="info-value capitalize font-bold">{loan.employmentSector || loan.employmentType || '—'}</div>
                    </div>
                    <div className="info-group col-span-2">
                        <div className="info-label">Employer / Business</div>
                        <div className="info-value">{loan.employerName || '—'}</div>
                    </div>
                    <div className="info-group">
                        <div className="info-label">Stated Income</div>
                        <div className="info-value font-medium text-primary">
                            ₦{income ? income.toLocaleString() : '—'}
                        </div>
                    </div>
                    <div className="info-group">
                        <div className="info-label">Stated Expenses</div>
                        <div className="info-value font-medium">
                            ₦{expenses ? expenses.toLocaleString() : '—'}
                        </div>
                    </div>
                </div>
            </div>

            <div className="detail-card bg-sage-light" style={{ borderLeft: `4px solid ${riskMetrics.riskLevel === 'HIGH' ? '#ef4444' : riskMetrics.riskLevel === 'MEDIUM' ? '#f59e0b' : '#10b981'}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 style={{ margin: 0 }}>Internal Risk & Affordability</h2>
                    <span className={`badge ${badgeInfo.className}`}>{badgeInfo.label}</span>
                </div>
                <div className="info-grid mt-3">
                    <div className="info-group">
                        <div className="info-label">Disposable Income</div>
                        <div className={`info-value font-bold ${dispIncome <= 0 ? 'text-danger' : 'text-success'}`}>
                            ₦{dispIncome.toLocaleString()}
                        </div>
                    </div>
                    <div className="info-group">
                        <div className="info-label">DTI Ratio (Affordability)</div>
                        <div className="info-value font-bold">
                            {riskMetrics.affordabilityRatio ? (riskMetrics.affordabilityRatio * 100).toFixed(1) + '%' : '—'}
                        </div>
                    </div>
                    {riskMetrics.riskReasons && riskMetrics.riskReasons.length > 0 && (
                        <div className="info-group col-span-2" style={{ marginTop: '10px' }}>
                            <div className="info-label text-danger">Risk Flags:</div>
                            <ul style={{ color: '#ef4444', fontSize: '0.85rem', margin: 0, paddingLeft: '20px' }}>
                                {riskMetrics.riskReasons.map((r, i) => <li key={i}>{r}</li>)}
                            </ul>
                        </div>
                    )}
                </div>
            </div>

            <div className="detail-card">
                <h2>Medical Context</h2>
                <div className="info-grid">
                    <div className="info-group col-span-2">
                        <div className="info-label">Treatment Category</div>
                        <div className="info-value font-medium">{loan.treatmentCategory}</div>
                    </div>
                    <div className="info-group col-span-2">
                        <div className="info-label">Hospital</div>
                        <div className="info-value">
                            {hospital.name || 'Any partner near me'}
                            {hospital.isPartnerSuggested && <span className="badge badge-success ml-2" style={{ fontSize: '0.7em' }}>Partner Range</span>}
                        </div>
                    </div>
                    <div className="info-group col-span-2">
                        <div className="info-label">Description</div>
                        <div className="info-value text-sm">{loan.healthDescription || loan.procedureOrService || '—'}</div>
                    </div>
                </div>
            </div>

            <div className="detail-card">
                <h2>Completeness & Case File</h2>
                <div className="doc-list">
                    {['id_document', 'treatment_estimate', 'payslip'].map(docKey => {
                        const status = getDocumentStatus(docKey)
                        const doc = loan.documents?.[docKey]
                        const hasUrl = !!doc?.url
                        return (
                            <div key={docKey} className="doc-item" style={{ alignItems: 'flex-start' }}>
                                <div className="doc-info">
                                    <span className="doc-icon">📄</span>
                                    <div>
                                        <div className="doc-name">{formatDocName(docKey)}</div>
                                        {doc?.fileName && <div className="doc-meta">{doc.fileName}</div>}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                                    <div className={`doc-status status-${status}`}>
                                        {hasUrl ? '✓ Uploaded' : '❌ Missing'}
                                    </div>
                                    {hasUrl && (
                                        <div style={{ display: 'flex', gap: '6px' }}>
                                            <a href={doc.url} target="_blank" rel="noopener noreferrer"
                                                style={{ fontSize: '0.72rem', color: '#2563eb', textDecoration: 'underline' }}>
                                                View
                                            </a>
                                            <a href={doc.url} download={doc.fileName}
                                                style={{ fontSize: '0.72rem', color: '#059669', textDecoration: 'underline' }}>
                                                Download
                                            </a>
                                            <button
                                                onClick={() => navigator.clipboard.writeText(doc.url)}
                                                style={{ fontSize: '0.72rem', color: '#7c3aed', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
                                                Share link
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            <div className="detail-card" style={{ borderLeft: `4px solid ${!guarantorName ? '#ef4444' : '#3b82f6'}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                        <h2 style={{ margin: 0 }}>
                            Guarantor (Required)
                            {!guarantorName && <span style={{ marginLeft: '8px', fontSize: '0.72rem', background: '#fef2f2', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: '4px', padding: '2px 7px', fontWeight: 600, verticalAlign: 'middle' }}>Missing</span>}
                        </h2>
                        {!editingGuarantor && (
                            <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                                <button
                                    onClick={openGuarantorEdit}
                                    style={{ padding: '5px 12px', borderRadius: '6px', border: '1.5px solid #3b82f6', background: '#eff6ff', color: '#2563eb', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                                >
                                    {guarantorName ? 'Edit' : 'Fill In Details'}
                                </button>
                                {loan.phone && (
                                    <a
                                        href={`https://wa.me/${loan.phone.replace(/\D/g, '').replace(/^0/, '234')}?text=${encodeURIComponent(`Hello ${loan.fullName || loan.patientName || ''}, CareCova needs your guarantor's details to process your application. Please reply with your guarantor's full name, phone, email, BVN and their relationship to you.`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ padding: '5px 12px', borderRadius: '6px', border: '1.5px solid #25d366', background: '#f0fdf4', color: '#15803d', fontSize: '0.78rem', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                    >
                                        Request via WhatsApp
                                    </a>
                                )}
                            </div>
                        )}
                    </div>

                    {editingGuarantor ? (
                        <div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                                {[
                                  { key: 'guarantorName',         label: 'Full Name',     type: 'text',   placeholder: 'Guarantor full name' },
                                  { key: 'guarantorPhone',        label: 'Phone',         type: 'tel',    placeholder: '08012345678' },
                                  { key: 'guarantorEmail',        label: 'Email',         type: 'email',  placeholder: 'guarantor@email.com' },
                                  { key: 'guarantorBvn',         label: 'BVN',           type: 'text',   placeholder: '11 digits', numeric: true, maxLen: 11 },
                                  { key: 'guarantorRelationship', label: 'Relationship',  type: 'text',   placeholder: 'e.g. Spouse, Sibling, Parent' },
                                  { key: 'guarantorMonthlyIncome', label: 'Monthly Income (₦)', type: 'text', placeholder: '0', numeric: true },
                                ].map(({ key, label, type, placeholder, numeric, maxLen }) => (
                                  <div key={key} style={{ gridColumn: key === 'guarantorName' || key === 'guarantorRelationship' ? '1 / -1' : undefined }}>
                                    <div className="info-label" style={{ marginBottom: '3px' }}>{label}</div>
                                    <input
                                      type={type}
                                      value={gForm[key]}
                                      onChange={e => setGForm(f => ({ ...f, [key]: numeric ? e.target.value.replace(/\D/g, '').slice(0, maxLen || 20) : e.target.value }))}
                                      placeholder={placeholder}
                                      style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', border: '1.5px solid #d1d5db', fontSize: '0.8125rem', boxSizing: 'border-box' }}
                                    />
                                  </div>
                                ))}
                                <div style={{ gridColumn: '1 / -1' }}>
                                  <div className="info-label" style={{ marginBottom: '3px' }}>Employment Sector</div>
                                  <select
                                    value={gForm.guarantorEmploymentSector}
                                    onChange={e => setGForm(f => ({ ...f, guarantorEmploymentSector: e.target.value }))}
                                    style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', border: '1.5px solid #d1d5db', fontSize: '0.8125rem', background: '#fff' }}
                                  >
                                    <option value="">— Select sector —</option>
                                    {['private', 'public', 'self_employed', 'business_owner', 'student', 'retired', 'unemployed'].map(s => (
                                      <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
                                    ))}
                                  </select>
                                </div>
                            </div>
                            {guarantorError && <p style={{ margin: '0 0 8px', fontSize: '0.75rem', color: '#dc2626' }}>{guarantorError}</p>}
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                    onClick={handleSaveGuarantor}
                                    disabled={savingGuarantor}
                                    style={{ padding: '7px 18px', borderRadius: '6px', border: 'none', background: '#2563eb', color: '#fff', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}
                                >
                                    {savingGuarantor ? 'Saving…' : 'Save Guarantor Details'}
                                </button>
                                <button
                                    onClick={() => setEditingGuarantor(false)}
                                    style={{ padding: '7px 14px', borderRadius: '6px', border: '1px solid #d1d5db', background: '#fff', fontSize: '0.8125rem', cursor: 'pointer' }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="info-grid">
                            <div className="info-group">
                                <div className="info-label">Name</div>
                                <div className="info-value" style={!guarantorName ? { color: '#ef4444' } : {}}>{guarantorName || 'Not provided'}</div>
                            </div>
                            <div className="info-group">
                                <div className="info-label">Phone</div>
                                <div className="info-value" style={!guarantorPhone ? { color: '#ef4444' } : {}}>{guarantorPhone || 'Not provided'}</div>
                            </div>
                            <div className="info-group">
                                <div className="info-label">Email</div>
                                <div className="info-value" style={!guarantorEmail ? { color: '#ef4444' } : {}}>{guarantorEmail || 'Not provided'}</div>
                            </div>
                            <div className="info-group">
                                <div className="info-label">BVN</div>
                                <div className="info-value" style={!guarantorBvn ? { color: '#ef4444' } : {}}>{guarantorBvn || 'Not provided'}</div>
                            </div>
                            <div className="info-group">
                                <div className="info-label">Relationship</div>
                                <div className="info-value" style={!guarantorRelationship ? { color: '#ef4444' } : {}}>{guarantorRelationship || 'Not provided'}</div>
                            </div>
                            <div className="info-group">
                                <div className="info-label">Sector</div>
                                <div className="info-value capitalize">{guarantorEmploymentSector || '—'}</div>
                            </div>
                            <div className="info-group col-span-2">
                                <div className="info-label">Income</div>
                                <div className="info-value">{guarantorMonthlyIncome ? `₦${Number(guarantorMonthlyIncome).toLocaleString()}` : '—'}</div>
                            </div>
                        </div>
                    )}
            </div>

            <div className="detail-card" style={{ borderLeft: '4px solid #10b981' }}>
                <h2>Consents &amp; Agreements</h2>
                <div className="info-grid">
                    <div className="info-group">
                        <div className="info-label">Terms &amp; Conditions</div>
                        <div className="info-value" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {loan.consentTerms
                                ? <><span style={{ color: '#10b981', fontWeight: 700 }}>✓ Agreed</span>{loan.consentTermsAt && <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>{new Date(loan.consentTermsAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>}</>
                                : <span style={{ color: '#ef4444' }}>✗ Not agreed</span>
                            }
                        </div>
                    </div>
                    <div className="info-group">
                        <div className="info-label">Data Processing</div>
                        <div className="info-value" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {loan.consentDataProcessing
                                ? <><span style={{ color: '#10b981', fontWeight: 700 }}>✓ Agreed</span>{loan.consentDataProcessingAt && <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>{new Date(loan.consentDataProcessingAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>}</>
                                : <span style={{ color: '#ef4444' }}>✗ Not agreed</span>
                            }
                        </div>
                    </div>
                </div>
            </div>

            {(loan.coBorrowers || []).length > 0 && (
                <div className="detail-card" style={{ borderLeft: '4px solid #8b5cf6' }}>
                    <h2>Co-Borrowers ({loan.coBorrowers.length})</h2>
                    {loan.coBorrowers.map((cb, i) => (
                        <div key={i} style={{ marginBottom: i < loan.coBorrowers.length - 1 ? '1.25rem' : 0, paddingBottom: i < loan.coBorrowers.length - 1 ? '1.25rem' : 0, borderBottom: i < loan.coBorrowers.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
                            <p style={{ fontWeight: 700, fontSize: '0.8rem', color: '#8b5cf6', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Co-Borrower {i + 1}</p>
                            <div className="info-grid">
                                <div className="info-group">
                                    <div className="info-label">Name</div>
                                    <div className="info-value">{cb.name || '—'}</div>
                                </div>
                                <div className="info-group">
                                    <div className="info-label">Phone</div>
                                    <div className="info-value">{cb.phone || '—'}</div>
                                </div>
                                <div className="info-group">
                                    <div className="info-label">Email</div>
                                    <div className="info-value">{cb.email || '—'}</div>
                                </div>
                                <div className="info-group">
                                    <div className="info-label">BVN</div>
                                    <div className="info-value">{cb.bvn || '—'}</div>
                                </div>
                                <div className="info-group col-span-2">
                                    <div className="info-label">Relationship</div>
                                    <div className="info-value">{cb.relationship || '—'}</div>
                                </div>
                            </div>
                            <CoBorrowerActions loanId={loan.id} coBorrower={cb} index={i} />
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
