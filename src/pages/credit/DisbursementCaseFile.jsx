import { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { adminService } from '../../services/adminService'
import StatusBadge from '../../components/StatusBadge'
import FullScreenLoader from '../../components/ui/FullScreenLoader'
import { getRiskConfig } from '../../data/riskConfig'
import {
    CheckCircle, AlertTriangle, XCircle, ArrowLeft, Loader, Beaker,
    RefreshCw, Building2, Banknote, User, Clock,
} from 'lucide-react'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const USE_BACKEND = !!API_BASE_URL

const BANKS = [
    'Access Bank', 'GTBank', 'First Bank', 'Zenith Bank', 'UBA',
    'Kuda Bank', 'Opay', 'Palmpay', 'Sterling Bank', 'Wema Bank',
    'Polaris Bank', 'Fidelity Bank', 'FCMB', 'Union Bank', 'Stanbic IBTC',
]

const fmtDate = (v) => v ? new Date(v).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

// ── P2Vest Lifecycle Tracker ──────────────────────────────────────────────────

const LIFECYCLE_STEPS = [
    { key: 'submitted',               label: 'Submitted to P2Vest' },
    { key: 'decision_received',       label: 'Credit decision received' },
    { key: 'accepted',                label: 'Loan offer accepted' },
    { key: 'pending_lender_approval', label: 'P2Vest lender reviewing' },
    { key: 'disbursed',               label: 'Disbursed to hospital' },
]

function getLifecycleStep(loan) {
    const ls = loan.p2vestLifecycleStatus || loan.disbursementStatus
    if (ls === 'confirmed' || ls === 'disbursed') return 4
    if (ls === 'pending_lender_approval') return 3
    if (loan.p2vestLoanId) return 2            // accepted
    if (loan.p2vestDecision?.decisionStatus) return 1
    if (loan.p2vestRequestId) return 0
    return -1
}

function LifecycleTracker({ loan }) {
    const currentStep = getLifecycleStep(loan)
    const failed = loan.p2vestLifecycleStatus === 'disbursement_failed' || loan.disbursementStatus === 'failed'

    return (
        <div style={{ marginBottom: '20px' }}>
            {LIFECYCLE_STEPS.map((step, i) => {
                const done = i <= currentStep && !failed
                const isCurrent = i === currentStep
                const isFailed = failed && i === currentStep
                return (
                    <div key={step.key} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '2px' }}>
                            <div style={{
                                width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                background: isFailed ? '#fef2f2' : done ? '#10b981' : isCurrent ? '#eff6ff' : '#f1f5f9',
                                border: `2px solid ${isFailed ? '#fecaca' : done ? '#10b981' : isCurrent ? '#2563eb' : '#e2e8f0'}`,
                                fontSize: '0.65rem', fontWeight: 700,
                                color: isFailed ? '#dc2626' : done ? '#fff' : isCurrent ? '#2563eb' : '#94a3b8',
                            }}>
                                {isFailed ? '✗' : done ? '✓' : i + 1}
                            </div>
                            {i < LIFECYCLE_STEPS.length - 1 && (
                                <div style={{ width: 2, height: 16, background: done ? '#10b981' : '#e2e8f0', marginTop: '2px' }} />
                            )}
                        </div>
                        <div style={{ paddingTop: '1px' }}>
                            <div style={{ fontSize: '0.8125rem', fontWeight: isCurrent ? 700 : 500, color: isFailed ? '#dc2626' : done ? '#111827' : isCurrent ? '#1d4ed8' : '#94a3b8' }}>
                                {step.label}
                                {isFailed && ' — FAILED'}
                            </div>
                            {isCurrent && i === 3 && !failed && (
                                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '1px' }}>
                                    P2Vest's lender is reviewing — disbursement follows automatically.
                                </div>
                            )}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

function P2VestCaseView({ loan, setLoan, queuePath, navigate }) {
    const [polling, setPolling] = useState(false)
    const [pollError, setPollError] = useState('')
    const [marking, setMarking] = useState(false)
    const [markNote, setMarkNote] = useState('')
    const [showMarkForm, setShowMarkForm] = useState(false)
    const [markError, setMarkError] = useState('')

    const isDisbursed = loan.p2vestLifecycleStatus === 'disbursed' || loan.disbursementStatus === 'confirmed'
    const isFailed   = loan.p2vestLifecycleStatus === 'disbursement_failed' || loan.disbursementStatus === 'failed'

    const pollStatus = async () => {
        setPolling(true)
        setPollError('')
        try {
            const fresh = await adminService.pollP2VestLoanStatus(loan.id)
            if (fresh) setLoan(fresh)
        } catch (err) {
            setPollError(err.message || 'Could not refresh P2Vest status')
        } finally {
            setPolling(false)
        }
    }

    const handleMarkDisbursed = async () => {
        if (!markNote.trim()) { setMarkError('Please enter a note explaining why you are marking this manually.'); return }
        setMarking(true)
        setMarkError('')
        try {
            const fresh = await adminService.markP2VestDisbursedManually(loan.id, markNote)
            if (fresh) setLoan(fresh)
            setShowMarkForm(false)
        } catch (err) {
            setMarkError(err.message || 'Failed to mark as disbursed')
        } finally {
            setMarking(false)
        }
    }

    const approvedAmount = loan.approvedAmount || loan.p2vestDecision?.recommendedLoanAmount || 0

    return (
        <div className="detail-layout-3col">
            {/* LEFT — Applicant & Loan Summary */}
            <div className="detail-column">
                <div className="detail-card">
                    <h3 className="detail-card-title">
                        <User size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />Applicant
                    </h3>
                    <div className="detail-field-row"><span className="detail-label">Full Name</span><span className="detail-value font-medium">{loan.fullName || loan.patientName}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Phone</span><span className="detail-value">{loan.phone || '—'}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Email</span><span className="detail-value">{loan.email || '—'}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Employment</span><span className="detail-value capitalize">{loan.employmentSector || loan.employmentType || '—'}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Employer</span><span className="detail-value">{loan.employerName || '—'}</span></div>
                </div>

                <div className="detail-card mt-4">
                    <h3 className="detail-card-title">
                        <Banknote size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />Loan Terms from P2Vest
                    </h3>
                    <div className="detail-field-row"><span className="detail-label">Amount</span><span className="detail-value font-bold">₦{Number(approvedAmount).toLocaleString()}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Duration</span><span className="detail-value">{loan.p2vestDecision?.recommendedTenure || loan.approvedDuration} months</span></div>
                    <div className="detail-field-row"><span className="detail-label">Credit Score (P2Vest)</span><span className="detail-value">{loan.p2vestDecision?.creditScore ?? '—'}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Risk Rating</span><span className="detail-value">{loan.p2vestDecision?.riskRating ?? '—'}</span></div>
                    <div className="detail-field-row"><span className="detail-label">P2Vest Request ID</span><span className="detail-value font-mono text-xs">{loan.p2vestRequestId || '—'}</span></div>
                    <div className="detail-field-row"><span className="detail-label">P2Vest Loan ID</span><span className="detail-value font-mono text-xs">{loan.p2vestLoanId || '—'}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Accepted At</span><span className="detail-value text-xs">{fmtDate(loan.p2vestAcceptedAt)}</span></div>
                </div>
            </div>

            {/* MIDDLE — Hospital & Virtual Account */}
            <div className="detail-column">
                <div className="detail-card">
                    <h3 className="detail-card-title">
                        <Building2 size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />Hospital (Disbursement Destination)
                    </h3>
                    <p style={{ margin: '0 0 12px', fontSize: '0.78rem', color: '#64748b' }}>
                        P2Vest disburses directly to this hospital account. These details were sent during submission.
                    </p>
                    <div className="detail-field-row"><span className="detail-label">Hospital</span><span className="detail-value font-medium">{loan.providerName || loan.provider?.name || loan.hospital || '—'}</span></div>
                    <div className="detail-field-row">
                        <span className="detail-label">Account Number</span>
                        <span className="detail-value font-mono font-bold" style={{ color: loan.p2vestSubmittedAccountNumber ? '#111827' : '#dc2626' }}>
                            {loan.p2vestSubmittedAccountNumber || loan.provider?.accountNumber || '—'}
                        </span>
                    </div>
                    <div className="detail-field-row"><span className="detail-label">Account Name</span><span className="detail-value">{loan.p2vestSubmittedAccountName || loan.provider?.accountName || '—'}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Bank Code</span><span className="detail-value">{loan.p2vestSubmittedBankCode || loan.provider?.bankCode || '—'}</span></div>
                </div>

                {(loan.p2vestVirtualAccountNumber || loan.p2vestUserId) && (
                    <div className="detail-card mt-4">
                        <h3 className="detail-card-title">Patient Virtual Account (Repayment)</h3>
                        <p style={{ margin: '0 0 12px', fontSize: '0.78rem', color: '#64748b' }}>
                            Created by P2Vest on acceptance. Patient makes repayments to this account.
                        </p>
                        {loan.p2vestVirtualAccountNumber && (
                            <div className="detail-field-row"><span className="detail-label">Virtual Account</span><span className="detail-value font-mono font-bold">{loan.p2vestVirtualAccountNumber}</span></div>
                        )}
                        {loan.p2vestVirtualAccountName && (
                            <div className="detail-field-row"><span className="detail-label">Account Name</span><span className="detail-value">{loan.p2vestVirtualAccountName}</span></div>
                        )}
                        {loan.p2vestVirtualAccountBank && (
                            <div className="detail-field-row"><span className="detail-label">Bank</span><span className="detail-value">{loan.p2vestVirtualAccountBank}</span></div>
                        )}
                        {loan.p2vestUserId && (
                            <div className="detail-field-row"><span className="detail-label">P2Vest User ID</span><span className="detail-value font-mono text-xs">{loan.p2vestUserId}</span></div>
                        )}
                    </div>
                )}
            </div>

            {/* RIGHT — Lifecycle Status Panel */}
            <div className="detail-column">
                <div className="detail-card" style={{ position: 'sticky', top: '20px' }}>
                    <h3 className="detail-card-title">P2Vest Disbursement Status</h3>

                    <LifecycleTracker loan={loan} />

                    {isDisbursed && (
                        <div className="cc-status-banner cc-status-banner--success" style={{ marginBottom: '16px' }}>
                            <CheckCircle size={18} />
                            <div>
                                <div className="cc-status-banner-title">Disbursed by P2Vest</div>
                                {loan.amountDisbursed && (
                                    <div className="cc-status-banner-body">Amount: ₦{Number(loan.amountDisbursed).toLocaleString()}</div>
                                )}
                                {loan.disbursedAt && (
                                    <div className="cc-status-banner-body">{fmtDate(loan.disbursedAt)}</div>
                                )}
                            </div>
                        </div>
                    )}

                    {isFailed && (
                        <div className="cc-status-banner cc-status-banner--error" style={{ marginBottom: '16px' }}>
                            <XCircle size={18} />
                            <div>
                                <div className="cc-status-banner-title">Disbursement Failed</div>
                                <div className="cc-status-banner-body">P2Vest reported a disbursement failure. Contact P2Vest support with Loan ID: {loan.p2vestLoanId}</div>
                            </div>
                        </div>
                    )}

                    {pollError && (
                        <div style={{ padding: '8px 10px', borderRadius: '6px', background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: '0.8rem', marginBottom: '12px' }}>
                            {pollError}
                        </div>
                    )}

                    {!isDisbursed && (
                        <button
                            onClick={pollStatus}
                            disabled={polling}
                            className="button button--secondary w-100 mb-3"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                        >
                            <RefreshCw size={14} className={polling ? 'animate-spin' : ''} />
                            {polling ? 'Refreshing…' : 'Refresh P2Vest Status'}
                        </button>
                    )}

                    <p style={{ margin: '0 0 16px', fontSize: '0.75rem', color: '#64748b' }}>
                        P2Vest automatically disburses after lender approval. The status above updates when P2Vest fires its lifecycle webhook to our backend. Click Refresh to fetch the latest.
                    </p>

                    {/* Manual override — when webhook fails to fire */}
                    {!isDisbursed && (
                        <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
                            {!showMarkForm ? (
                                <button
                                    onClick={() => setShowMarkForm(true)}
                                    style={{ width: '100%', padding: '8px', borderRadius: '7px', border: '1px dashed #cbd5e1', background: '#f8fafc', color: '#64748b', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                                >
                                    Mark as Disbursed Manually
                                </button>
                            ) : (
                                <div>
                                    <p style={{ margin: '0 0 8px', fontSize: '0.8rem', color: '#92400e', fontWeight: 600 }}>
                                        Only use this if the P2Vest webhook failed to fire and you have confirmed directly with P2Vest that disbursement occurred.
                                    </p>
                                    <textarea
                                        rows={3}
                                        className="input"
                                        value={markNote}
                                        onChange={e => setMarkNote(e.target.value)}
                                        placeholder="Reason: e.g. Confirmed via P2Vest portal on 2024-01-10, Ref: P2V-123456"
                                        style={{ marginBottom: '8px', fontSize: '0.8rem' }}
                                    />
                                    {markError && <p style={{ margin: '0 0 6px', fontSize: '0.75rem', color: '#dc2626' }}>{markError}</p>}
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                        <button onClick={() => { setShowMarkForm(false); setMarkNote(''); setMarkError('') }} className="button button--secondary" style={{ flex: 1, fontSize: '0.8rem' }}>Cancel</button>
                                        <button onClick={handleMarkDisbursed} disabled={marking} className="button button--primary" style={{ flex: 2, fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                                            {marking ? <Loader size={13} className="animate-spin" /> : <CheckCircle size={13} />}
                                            {marking ? 'Saving…' : 'Confirm Manual Mark'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

// ── Standard (manual) Case File ───────────────────────────────────────────────

function StandardCaseView({ loan, setLoan, payout, setPayout, queuePath, navigate }) {
    const [submitting, setSubmitting] = useState(false)
    const [simulateResult, setSimulateResult] = useState('success')
    const [notes, setNotes] = useState('')
    const [correctionNotes, setCorrectionNotes] = useState('')
    const [accountConfirmed, setAccountConfirmed] = useState(false)

    const handlePayoutChange = (field, value) => setPayout(prev => ({ ...prev, [field]: value }))

    const config = getRiskConfig()
    const providerPct = config.providerCommissionPct ?? 0.07
    const approvedAmount = loan ? (loan.approvedAmount ?? loan.estimatedCost ?? loan.requestedAmount ?? 0) : 0
    const approvedAmountNum = typeof approvedAmount === 'number' ? approvedAmount : Number(approvedAmount) || 0
    const providerPayoutComputed = Math.round(approvedAmountNum * (1 - providerPct))
    const platformCommissionAmount = Math.round(approvedAmountNum * providerPct)

    const validationErrors = {
        hospitalName:          !payout.hospitalName.trim() ? 'Hospital name is required' : null,
        hospitalAccountName:   !payout.hospitalAccountName.trim() ? 'Account name is required' : null,
        hospitalBankName:      !payout.hospitalBankName ? 'Select a bank' : null,
        hospitalAccountNumber: String(payout.hospitalAccountNumber).length < 10 ? `Account number must be 10 digits (${String(payout.hospitalAccountNumber).length}/10)` : null,
        payoutAmount:          Number(payout.payoutAmount) <= 0 ? 'Enter a payout amount greater than 0' : null,
    }
    const isFormValid = () => Object.values(validationErrors).every(e => e === null)

    const isDone = ['disbursement_processing', 'active'].includes(loan.status)
    const isFailed = loan.disbursementIntent?.status === 'FAILED'

    const handleConfirm = async () => {
        if (!isFormValid()) return alert('Please fill all required hospital details.')
        setSubmitting(true)
        try {
            const result = await adminService.confirmDisbursement(loan.id, { ...payout, notes }, simulateResult)
            setLoan(result)
            try {
                const fresh = await adminService.getLoanById(loan.id)
                if (fresh) setLoan(fresh)
            } catch (_) {}
        } catch (err) {
            alert(err.message)
        } finally {
            setSubmitting(false)
        }
    }

    const handleRequestCorrection = async () => {
        if (!correctionNotes.trim()) return alert('Please enter correction notes.')
        await adminService.requestDisbursementCorrection(loan.id, correctionNotes)
        navigate(queuePath)
    }

    return (
        <div className="detail-layout-3col">
            {/* LEFT */}
            <div className="detail-column">
                <div className="detail-card">
                    <h3 className="detail-card-title">Applicant Summary</h3>
                    <div className="detail-field-row"><span className="detail-label">Full Name</span><span className="detail-value font-medium">{loan.fullName || loan.patientName}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Employment</span><span className="detail-value capitalize">{loan.employmentSector || loan.employmentType || '—'}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Phone</span><span className="detail-value">{loan.phone || '—'}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Employer</span><span className="detail-value">{loan.employerName || '—'}</span></div>
                </div>
                <div className="detail-card mt-4">
                    <h3 className="detail-card-title">Offer Terms</h3>
                    <div className="detail-field-row"><span className="detail-label">Approved Amount</span><span className="detail-value font-bold">₦{approvedAmountNum.toLocaleString()}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Duration</span><span className="detail-value">{loan.approvedDuration} months</span></div>
                    <div className="detail-field-row"><span className="detail-label">Monthly Installment</span><span className="detail-value">₦{(loan.monthlyInstallment || 0).toLocaleString()}</span></div>
                    <div className="detail-field-row"><span className="detail-label">Total Repayment</span><span className="detail-value">₦{(loan.totalRepayment || 0).toLocaleString()}</span></div>
                </div>
                {(loan.medicalInsights || loan.medicalDetails || loan.repaymentStrategy) && (
                    <div className="detail-card mt-4">
                        <h3 className="detail-card-title">RM Notes</h3>
                        {(loan.medicalInsights || loan.medicalDetails) && (
                            <div className="mb-3">
                                <span className="detail-label block mb-1">Medical Insights</span>
                                {typeof (loan.medicalInsights || loan.medicalDetails) === 'object' ? (
                                    <dl className="text-sm" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 12px' }}>
                                        {Object.entries(loan.medicalInsights || loan.medicalDetails).map(([k, v]) => (
                                            <><dt className="text-muted capitalize" key={k + 'dt'}>{k.replace(/([A-Z])/g, ' $1')}</dt><dd className="font-medium" key={k + 'dd'}>{String(v)}</dd></>
                                        ))}
                                    </dl>
                                ) : (
                                    <p className="text-sm text-gray-700 italic">{String(loan.medicalInsights || loan.medicalDetails)}</p>
                                )}
                            </div>
                        )}
                        {loan.repaymentStrategy && (
                            <div>
                                <span className="detail-label block mb-1">Repayment Strategy</span>
                                <p className="text-sm text-gray-700 italic">
                                    {typeof loan.repaymentStrategy === 'object' ? JSON.stringify(loan.repaymentStrategy, null, 2) : loan.repaymentStrategy}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* MIDDLE — Hospital & Payout */}
            <div className="detail-column">
                <div className="detail-card">
                    <h3 className="detail-card-title">Hospital &amp; Payout Verification</h3>
                    <p className="text-xs text-muted mb-4">Fill all fields before confirming disbursement.</p>

                    <div className="form-group">
                        <label className="form-label">Hospital Legal Name *</label>
                        <input className="input" value={payout.hospitalName} disabled={isDone}
                            onChange={e => handlePayoutChange('hospitalName', e.target.value)}
                            placeholder="e.g. Lagos Island General Hospital"
                            style={validationErrors.hospitalName && payout.hospitalName !== undefined ? { borderColor: '#ef4444' } : {}}
                        />
                        {validationErrors.hospitalName && <p className="cc-field-error">⚠ {validationErrors.hospitalName}</p>}
                    </div>

                    <div className="form-group">
                        <label className="form-label">Hospital Account Name *</label>
                        <input className="input" value={payout.hospitalAccountName} disabled={isDone}
                            onChange={e => handlePayoutChange('hospitalAccountName', e.target.value)}
                            placeholder="Exact name on bank account"
                        />
                        {validationErrors.hospitalAccountName && <p className="cc-field-error">⚠ {validationErrors.hospitalAccountName}</p>}
                    </div>

                    <div className="form-row cc-form-row-2">
                        <div className="form-group">
                            <label className="form-label">Bank Name *</label>
                            <select className="input" value={payout.hospitalBankName} disabled={isDone}
                                onChange={e => handlePayoutChange('hospitalBankName', e.target.value)}>
                                <option value="">Select bank</option>
                                {BANKS.map(b => <option key={b} value={b}>{b}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Account Number *</label>
                            <input className="input" value={payout.hospitalAccountNumber} disabled={isDone}
                                maxLength={10}
                                onChange={e => handlePayoutChange('hospitalAccountNumber', e.target.value.replace(/\D/g, ''))}
                                placeholder="10-digit NUBAN"
                            />
                            {validationErrors.hospitalAccountNumber && <p className="cc-field-error">⚠ {validationErrors.hospitalAccountNumber}</p>}
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Hospital Contact Phone</label>
                        <input className="input" value={payout.hospitalContactPhone} disabled={isDone}
                            onChange={e => handlePayoutChange('hospitalContactPhone', e.target.value)}
                            placeholder="+234..." />
                    </div>

                    <div className="form-row cc-form-row-2">
                        <div className="form-group">
                            <label className="form-label">Invoice Amount (₦)</label>
                            <input type="number" className="input" value={payout.invoiceAmount} disabled={isDone}
                                onChange={e => handlePayoutChange('invoiceAmount', e.target.value)} placeholder="0" />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Invoice Date</label>
                            <input type="date" className="input" value={payout.invoiceDate} disabled={isDone}
                                onChange={e => handlePayoutChange('invoiceDate', e.target.value)} />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Payout breakdown</label>
                        <div className="cc-payout-breakdown">
                            <div className="cc-payout-row"><span>Approved (loan amount)</span><span>₦{approvedAmountNum.toLocaleString()}</span></div>
                            <div className="cc-payout-row"><span>Provider commission ({(providerPct * 100).toFixed(0)}%)</span><span>− ₦{platformCommissionAmount.toLocaleString()}</span></div>
                            <div className="cc-payout-row cc-payout-row--total"><span>Amount to provider</span><span>₦{providerPayoutComputed.toLocaleString()}</span></div>
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Payout Amount (₦) — to provider</label>
                        <input type="number" className="input" value={payout.payoutAmount} readOnly style={{ backgroundColor: '#f1f5f9', cursor: 'not-allowed' }} />
                        <p className="text-xs text-muted mt-1">Computed from approved amount minus provider commission.</p>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Disbursement Method *</label>
                        <select className="input" value={payout.payoutMethod} disabled={isDone}
                            onChange={e => handlePayoutChange('payoutMethod', e.target.value)}>
                            <option value="bank_transfer">Bank Transfer</option>
                            <option value="remita">Remita</option>
                            <option value="manual">Manual (Testing only)</option>
                        </select>
                    </div>

                    {!isDone && (
                        <div
                            onClick={() => setAccountConfirmed(v => !v)}
                            className={`cc-account-confirm${accountConfirmed ? ' is-confirmed' : ''}`}
                        >
                            <div className="cc-account-confirm-radio">{accountConfirmed && '✓'}</div>
                            <span className="cc-account-confirm-label">I confirm the account name matches the hospital name on the invoice</span>
                        </div>
                    )}
                </div>

                <div className="form-group mt-4">
                    <label className="form-label">Internal Note (optional)</label>
                    <textarea className="input" rows={3} value={notes} disabled={isDone}
                        onChange={e => setNotes(e.target.value)}
                        placeholder="e.g. Invoice reviewed, account verified by credit team" />
                </div>
            </div>

            {/* RIGHT — Decision Panel */}
            <div className="detail-column">
                <div className="detail-card" style={{ position: 'sticky', top: '20px' }}>
                    <h3 className="detail-card-title">Decision Panel</h3>

                    {!isDone && !isFailed ? (
                        <>
                            {!USE_BACKEND && (
                                <div className="cc-dev-panel">
                                    <div className="cc-dev-panel-label"><Beaker size={14} />Simulate Payout (Dev Tool)</div>
                                    <select className="input" value={simulateResult} onChange={e => setSimulateResult(e.target.value)}>
                                        <option value="success">✅ Simulate Success (3s)</option>
                                        <option value="fail">❌ Simulate Failure</option>
                                    </select>
                                </div>
                            )}
                            <button
                                className="button button--primary w-100 mb-3"
                                disabled={submitting || !isFormValid()}
                                onClick={handleConfirm}
                            >
                                {submitting ? (
                                    <span className="flex items-center gap-2 justify-center">
                                        <Loader size={16} className="animate-spin" /> Processing...
                                    </span>
                                ) : accountConfirmed ? '✅ Confirm Disbursement' : '🔒 Confirm Disbursement'}
                            </button>
                            {!isFormValid() && (
                                <div className="cc-validation-list">
                                    <p className="cc-validation-list-title">Complete these to proceed:</p>
                                    {Object.entries(validationErrors).filter(([, v]) => v !== null).map(([k, msg]) => (
                                        <p key={k} className="cc-validation-item">✗ {msg}</p>
                                    ))}
                                    {!accountConfirmed && <p className="cc-validation-item">✗ Tick the account confirmation below the form</p>}
                                </div>
                            )}
                            {!accountConfirmed && isFormValid() && (
                                <p className="cc-confirm-hint">☝ Tick the account confirmation above to proceed</p>
                            )}
                            <div className="form-group">
                                <label className="form-label text-xs">Correction Notes (for RM)</label>
                                <textarea className="input text-sm" rows={2}
                                    value={correctionNotes}
                                    onChange={e => setCorrectionNotes(e.target.value)}
                                    placeholder="What needs to be fixed?" />
                            </div>
                            <button className="button button--secondary w-100 mb-2" onClick={handleRequestCorrection}>
                                🟠 Needs Clarification
                            </button>
                        </>
                    ) : (
                        <div>
                            {loan.status === 'active' && (
                                <div className="text-center p-4">
                                    <CheckCircle size={40} className="text-success mx-auto mb-3" />
                                    <div className="font-bold">Disbursement Complete</div>
                                    <div className="text-sm text-muted mt-1">Loan is now Active</div>
                                    <div className="text-xs font-mono mt-2">{loan.disbursementIntent?.providerReference}</div>
                                </div>
                            )}
                            {loan.status === 'disbursement_processing' && (
                                <div className="text-center p-4">
                                    <Loader size={40} className="animate-spin text-primary mx-auto mb-3" />
                                    <div className="font-bold">Processing...</div>
                                    <div className="text-sm text-muted mt-1">Payout in progress. Refresh in a moment.</div>
                                    <button className="button button--secondary mt-3 text-sm" onClick={() => window.location.reload()}>Refresh</button>
                                </div>
                            )}
                            {isFailed && (
                                <div className="text-center p-4">
                                    <XCircle size={40} className="text-error mx-auto mb-3" />
                                    <div className="font-bold text-error">Payout Failed</div>
                                    <div className="text-sm text-muted mt-1">{loan.disbursementIntent?.failureReason}</div>
                                    <button className="button button--primary mt-3 text-sm" onClick={() => window.location.reload()}>Retry</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

// ── Root Component ────────────────────────────────────────────────────────────

export default function DisbursementCaseFile() {
    const { id } = useParams()
    const navigate = useNavigate()
    const location = useLocation()
    const queuePath = location.pathname.startsWith('/admin') ? '/admin/disbursements' : '/credit/disbursements'
    const [loan, setLoan] = useState(null)
    const [loading, setLoading] = useState(true)

    const [payout, setPayout] = useState({
        hospitalName: '',
        hospitalAccountName: '',
        hospitalBankName: '',
        hospitalAccountNumber: '',
        hospitalContactPhone: '',
        invoiceAmount: '',
        invoiceDate: '',
        payoutAmount: '',
        payoutMethod: 'bank_transfer',
    })

    useEffect(() => {
        async function load() {
            setLoading(true)
            try {
                const found = await adminService.getLoanById(id)
                if (found) {
                    setLoan(found)
                    // Pre-fill payout form for standard loans
                    if (!found.p2vestLoanId) {
                        const config = getRiskConfig()
                        const providerPct = config.providerCommissionPct ?? 0.07
                        const approved = found.approvedAmount ?? found.estimatedCost ?? found.requestedAmount ?? 0
                        const approvedNum = typeof approved === 'number' ? approved : Number(approved) || 0
                        const providerPayout = Math.round(approvedNum * (1 - providerPct))
                        if (found.disbursementIntent) {
                            const existing = found.disbursementIntent
                            const payoutAmt = existing.payoutAmount ?? existing.providerPayout ?? providerPayout
                            setPayout(prev => ({ ...prev, ...existing, payoutAmount: payoutAmt > 0 ? payoutAmt : providerPayout }))
                        } else {
                            setPayout(prev => ({ ...prev, payoutAmount: providerPayout > 0 ? providerPayout : approvedNum }))
                        }
                    }
                }
            } finally {
                setLoading(false)
            }
        }
        load()
    }, [id])

    if (loading) return <FullScreenLoader label="Loading case file…" />
    if (!loan) return <div className="admin-page"><p>Case not found.</p></div>

    const isP2Vest = !!loan.p2vestLoanId

    return (
        <div className="admin-page">
            <div className="admin-page-header mb-5">
                <div>
                    <button className="cc-back-link" style={{ marginBottom: 8 }} onClick={() => navigate(queuePath)}>
                        ← Back to Queue
                    </button>
                    <div className="flex items-center gap-3">
                        <h1 className="mb-0">Case: {loan.id}</h1>
                        <StatusBadge status={loan.status} />
                        {isP2Vest && (
                            <span style={{ padding: '3px 10px', borderRadius: '999px', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.78rem', fontWeight: 700, border: '1px solid #bfdbfe' }}>
                                P2Vest
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-muted mt-1">
                        {isP2Vest
                            ? `Funded by P2Vest · Loan ID: ${loan.p2vestLoanId}`
                            : `Approved ₦${(loan.approvedAmount ?? 0).toLocaleString()} for ${loan.approvedDuration ?? loan.duration} months`}
                    </p>
                </div>
            </div>

            {/* Status Banners (standard loans only) */}
            {!isP2Vest && loan.status === 'active' && (
                <div className="cc-status-banner cc-status-banner--success">
                    <CheckCircle size={22} />
                    <div>
                        <div className="cc-status-banner-title">Disbursement Successful</div>
                        <div className="cc-status-banner-body">Ref: {loan.disbursementIntent?.providerReference} · Loan is now Active</div>
                    </div>
                </div>
            )}
            {!isP2Vest && loan.status === 'disbursement_processing' && (
                <div className="cc-status-banner cc-status-banner--info">
                    <Loader className="animate-spin" size={22} />
                    <div className="cc-status-banner-title">Payout processing…</div>
                </div>
            )}
            {!isP2Vest && loan.disbursementIntent?.status === 'FAILED' && (
                <div className="cc-status-banner cc-status-banner--error">
                    <XCircle size={22} />
                    <div>
                        <div className="cc-status-banner-title">Disbursement Failed</div>
                        <div className="cc-status-banner-body">{loan.disbursementIntent?.failureReason}</div>
                    </div>
                </div>
            )}

            {isP2Vest
                ? <P2VestCaseView loan={loan} setLoan={setLoan} queuePath={queuePath} navigate={navigate} />
                : <StandardCaseView loan={loan} setLoan={setLoan} payout={payout} setPayout={setPayout} queuePath={queuePath} navigate={navigate} />
            }
        </div>
    )
}
