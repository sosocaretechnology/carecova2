import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useCustomerAuth } from '../../hooks/useCustomerAuth'
import { loanService } from '../../services/loanService'
import { trackingService } from '../../services/trackingService'
import { paymentService } from '../../services/paymentService'
import { referralService } from '../../services/referralService'
import RepaymentDashboard from '../../components/RepaymentDashboard'
import StatusBadge from '../../components/StatusBadge'
import FullScreenLoader from '../../components/ui/FullScreenLoader'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const API_ROOT = API_BASE_URL ? `${API_BASE_URL}/api` : ''
const REAPPLY_COOLDOWN_DAYS = 30

function getCustomerToken() {
  try {
    const s = localStorage.getItem('carecova_customer_session')
    return s ? JSON.parse(s)?.accessToken : null
  } catch { return null }
}

const asNaira = (nairaValue, koboValue) => {
  if (typeof nairaValue === 'number' && Number.isFinite(nairaValue)) return nairaValue
  const fromKobo = Number(koboValue)
  return Number.isFinite(fromKobo) ? fromKobo / 100 : 0
}

const formatNaira = (value) => `₦${Math.round(Number(value || 0)).toLocaleString()}`

const formatDateTime = (value) => {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}

export default function CustomerLoanDetail() {
  const { id } = useParams()
  const { customer } = useCustomerAuth()
  const navigate = useNavigate()
  const [loan, setLoan] = useState(null)
  const [repayments, setRepayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)
  const [reapplyLoading, setReapplyLoading] = useState(false)
  const [reapplyStatus, setReapplyStatus] = useState(null) // 'requested' | 'approved' | 'declined' | 'error'
  const [reapplyMessage, setReapplyMessage] = useState('')
  const [referralData, setReferralData] = useState(null)
  const [referralCopied, setReferralCopied] = useState(false)
  const USE_BACKEND = !!API_BASE_URL

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!id || !customer?.phone) {
        if (!cancelled) setLoading(false)
        return
      }
      try {
        const myLoans = await loanService.getLoansByCustomerId(null, customer.phone)
        const found = myLoans.find((l) => l.id === id)
        if (!cancelled) {
          setLoan(found ? trackingService.enrichLoan(found) : null)
          setForbidden(!found && myLoans.length > 0)
        }
      } catch (e) {
        if (!cancelled) setLoan(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [id, customer?.phone])

  useEffect(() => {
    let cancelled = false
    async function loadRepayments() {
      if (!USE_BACKEND || !loan?.id) {
        setRepayments([])
        return
      }
      try {
        const list = await paymentService.getLoanRepayments({
          loanId: loan.id,
          limit: 100,
        })
        if (!cancelled) setRepayments(Array.isArray(list) ? list : [])
      } catch (_) {
        if (!cancelled) setRepayments([])
      }
    }
    loadRepayments()
    return () => { cancelled = true }
  }, [USE_BACKEND, loan?.id])

  useEffect(() => {
    let cancelled = false
    async function loadReferral() {
      if (!customer?.phone) return
      const [codeData, statsData] = await Promise.all([
        referralService.getMyReferralCode(customer.phone),
        referralService.getMyReferralStats(),
      ])
      if (!cancelled && codeData) {
        setReferralData({
          ...codeData,
          referralCount: statsData?.referralCount ?? codeData?.referralCount ?? 0,
          referralEarnings: statsData?.referralEarnings ?? codeData?.referralEarnings ?? 0,
        })
      }
    }
    loadReferral()
    return () => { cancelled = true }
  }, [customer?.phone])

  if (loading) return <FullScreenLoader label="Loading credit details…" />

  if (forbidden || !loan) {
    return (
      <div className="customer-portal-error">
        <h2>Credit not found</h2>
        <p>This credit doesn't belong to your account or doesn't exist.</p>
        <Link to="/portal/loans">Back to my credits</Link>
      </div>
    )
  }

  const isApproved = loan.status === 'approved' && !loan.offerAcceptedAt
  const isActiveOrCompleted = loan.status === 'active' || loan.status === 'overdue' || loan.status === 'completed'
  const schedule = Array.isArray(loan.repaymentSchedule)
    ? loan.repaymentSchedule.map((item, index) => {
        const amount = asNaira(item.amount, item.amountKobo)
        const paidAmount = asNaira(item.paidAmount, item.paidAmountKobo)
        const normalizedStatus = String(item.status || '').toLowerCase()
        const paid = item.paid === true || normalizedStatus === 'paid' || paidAmount >= amount
        return {
          ...item,
          month: item.month || index + 1,
          amount,
          paidAmount,
          paymentReference: item.paymentReference || item.txReference || item.lastPaymentReference,
          paymentChannel: item.paymentChannel || item.paymentMethod || item.lastPaymentChannel,
          paymentDate: item.paymentDate || item.paidOn || item.paidAt,
          status: normalizedStatus || (paid ? 'paid' : 'scheduled'),
          paid,
        }
      })
    : []
  const totalRepayment =
    schedule.reduce((sum, item) => sum + item.amount, 0) ||
    asNaira(loan.totalRepayment, loan.totalRepaymentKobo)
  const totalPaid =
    schedule.reduce((sum, item) => sum + (item.paidAmount || (item.paid ? item.amount : 0)), 0) ||
    asNaira(loan.totalPaid, loan.totalPaidKobo)
  const outstanding =
    asNaira(loan.outstandingBalance, loan.outstandingBalanceKobo) ||
    Math.max(totalRepayment - totalPaid, 0)
  const nextPayment = schedule.find((item) => !item.paid)
  const fallbackNextDue = loan.nextDueDate
    ? {
        amount: asNaira(loan.monthlyInstallment, loan.monthlyInstallmentKobo) || 0,
        dueDate: loan.nextDueDate,
      }
    : null
  const nextDue = nextPayment || fallbackNextDue
  const repaymentRows = repayments.map((item) => ({
    id: item.id,
    amount: Number(item.amountNaira ?? (Number(item.amountKobo || 0) / 100) ?? 0),
    channel: item.paymentChannel || '—',
    reference: item.paymentReference || item.id,
    status: item.status || 'paid',
    paidAt: item.paidAt || item.createdAt || null,
  }))
  const lifecycle = [
    { label: 'Submitted', value: loan.submittedAt || loan.createdAt, type: 'base' },
    { label: 'Offer approved', value: loan.approvedAt || loan.decidedAt, type: 'success' },
    { label: 'Offer accepted', value: loan.offerAcceptedAt, type: 'success' },
    { label: 'Disbursed', value: loan.disbursedAt || loan.disbursementConfirmedAt, type: 'success' },
    { label: 'Completed', value: loan.completedAt, type: 'success' },
    { label: 'Rejected', value: loan.rejectedAt, type: 'danger' },
  ].filter((item) => item.value)
  const canPay = (loan.status === 'active' || loan.status === 'overdue') && nextDue && outstanding > 0

  const isRejected = loan.status === 'rejected'
  const decidedAt = loan.decidedAt || loan.rejectedAt
  const daysSinceDecision = decidedAt ? Math.floor((Date.now() - new Date(decidedAt).getTime()) / (1000 * 60 * 60 * 24)) : 0
  const reapplyCooldownMet = daysSinceDecision >= REAPPLY_COOLDOWN_DAYS
  const reapplyAlreadyRequested = loan.status === 'reapplication_requested'
  const reapplyApproved = loan.status === 'reapplication_approved'
  const reapplyDeclined = loan.status === 'reapplication_declined'

  const handleCopyReferralCode = () => {
    if (!referralData?.code) return
    navigator.clipboard.writeText(referralData.code).then(() => {
      setReferralCopied(true)
      setTimeout(() => setReferralCopied(false), 1800)
    })
  }

  const handleShareReferralCode = () => {
    if (!referralData?.code) return
    const text = `Use my Care Cova referral code ${referralData.code} when applying for health financing at carecova.com`
    if (navigator.share) {
      navigator.share({ title: 'Care Cova Referral Code', text })
    } else {
      navigator.clipboard.writeText(text).then(() => alert('Share message copied to clipboard!'))
    }
  }

  const handleRequestReapply = async () => {
    setReapplyLoading(true)
    setReapplyMessage('')
    try {
      const token = getCustomerToken()
      const headers = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`
      const res = await fetch(`${API_ROOT}/loan-applications/${loan.id}/request-reapply`, { method: 'POST', headers })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.message || 'Failed to submit reapplication request')
      }
      setReapplyStatus('requested')
      setReapplyMessage('Your reapplication request has been submitted. Our team will review and get back to you.')
      setLoan((prev) => ({ ...prev, status: 'reapplication_requested' }))
    } catch (err) {
      setReapplyStatus('error')
      setReapplyMessage(err.message || 'Something went wrong. Please try again or contact support.')
    } finally {
      setReapplyLoading(false)
    }
  }
  const hospitalPhone = loan.hospitalPhone || loan.facilityPhone || loan.providerPhone || ''
  const hospitalEmail = loan.hospitalEmail || loan.facilityEmail || loan.providerEmail || ''

  return (
    <div className="customer-loan-detail">
      <div className="customer-loan-detail-header">
        <Link to="/portal/loans" className="customer-loan-detail-back">← My credits</Link>
        <h1 className="customer-loan-detail-title">Application {loan.id}</h1>
        <StatusBadge status={loan.status} context="customer" />
      </div>

      {isApproved && (
        <div className="customer-loan-detail-cta">
          <p>Your application has been approved. Review and accept your offer to proceed.</p>
          <Link to={`/offer/${loan.id}`} className="button button--primary">View and accept offer</Link>
        </div>
      )}

      <div className="customer-loan-detail-summary-grid">
        <div className="customer-loan-detail-summary-card">
          <div className="customer-loan-detail-summary-label">Principal</div>
          <div className="customer-loan-detail-summary-value">{formatNaira(loan.approvedAmount || loan.estimatedCost || loan.requestedAmount)}</div>
        </div>
        <div className="customer-loan-detail-summary-card">
          <div className="customer-loan-detail-summary-label">Total repayable</div>
          <div className="customer-loan-detail-summary-value">{formatNaira(totalRepayment)}</div>
        </div>
        <div className="customer-loan-detail-summary-card">
          <div className="customer-loan-detail-summary-label">Total paid</div>
          <div className="customer-loan-detail-summary-value">{formatNaira(totalPaid)}</div>
        </div>
        <div className="customer-loan-detail-summary-card">
          <div className="customer-loan-detail-summary-label">Outstanding</div>
          <div className="customer-loan-detail-summary-value">{formatNaira(outstanding)}</div>
        </div>
        <div className="customer-loan-detail-summary-card">
          <div className="customer-loan-detail-summary-label">Next due</div>
          <div className="customer-loan-detail-summary-value">
            {nextDue ? `${formatNaira(nextDue.amount)} • ${new Date(nextDue.dueDate).toLocaleDateString('en-GB')}` : '—'}
          </div>
        </div>
        <div className="customer-loan-detail-summary-card">
          <div className="customer-loan-detail-summary-label">Days past due</div>
          <div className="customer-loan-detail-summary-value">{Number(loan.dpd || 0)}</div>
        </div>
      </div>

      <div className="customer-loan-detail-actions">
        {canPay ? (
          <Link to={`/make-payment?loanId=${loan.id}`} className="button button--primary">
            Make repayment
          </Link>
        ) : (
          <button type="button" className="button button--secondary" disabled title="Repayment opens once loan is active with due installment">
            Repayment unavailable
          </button>
        )}
        <a href="#payment-history" className="button button--secondary">
          Verify past payments
        </a>
        {hospitalPhone ? (
          <a href={`tel:${hospitalPhone}`} className="button button--ghost">
            Contact facility
          </a>
        ) : hospitalEmail ? (
          <a href={`mailto:${hospitalEmail}`} className="button button--ghost">
            Contact facility
          </a>
        ) : (
          <a href="mailto:support@carecova.com" className="button button--ghost">
            Contact support
          </a>
        )}
      </div>

      {/* Reapplication section — shown for rejected applications */}
      {(isRejected || reapplyAlreadyRequested || reapplyApproved || reapplyDeclined) && (
        <div style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: 12, padding: '18px 20px', marginBottom: 20 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: '1rem', color: '#1e293b' }}>Reapplication</h3>

          {reapplyApproved && (
            <div style={{ marginBottom: 12 }}>
              <p style={{ color: '#10b981', fontWeight: 700, margin: '0 0 4px' }}>Your reapplication has been approved!</p>
              <p style={{ color: '#374151', fontSize: '0.875rem', margin: '0 0 12px' }}>You can now submit a new application. Your previous details will be pre-filled.</p>
              <button
                onClick={() => navigate(`/apply?reapply=${loan.id}`)}
                style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}
              >
                Start Reapplication
              </button>
            </div>
          )}

          {reapplyAlreadyRequested && !reapplyApproved && (
            <p style={{ color: '#f59e0b', fontWeight: 600, margin: 0, fontSize: '0.875rem' }}>
              Your reapplication request is under review. We will notify you once a decision is made.
            </p>
          )}

          {reapplyDeclined && (
            <p style={{ color: '#ef4444', fontWeight: 600, margin: 0, fontSize: '0.875rem' }}>
              Your reapplication request was declined. {loan.reapplyDeclineReason ? `Reason: ${loan.reapplyDeclineReason}` : 'Contact support for more details.'}
            </p>
          )}

          {isRejected && !reapplyAlreadyRequested && !reapplyApproved && !reapplyDeclined && (
            reapplyCooldownMet ? (
              <div>
                <p style={{ color: '#374151', fontSize: '0.875rem', margin: '0 0 12px' }}>
                  Your application was rejected. You may request a reapplication review for consideration.
                </p>
                {reapplyStatus === 'requested' && (
                  <p style={{ color: '#10b981', fontWeight: 600, fontSize: '0.875rem', margin: '0 0 8px' }}>{reapplyMessage}</p>
                )}
                {reapplyStatus === 'error' && (
                  <p style={{ color: '#ef4444', fontSize: '0.875rem', margin: '0 0 8px' }}>{reapplyMessage}</p>
                )}
                {reapplyStatus !== 'requested' && (
                  <button
                    onClick={handleRequestReapply}
                    disabled={reapplyLoading}
                    style={{ background: reapplyLoading ? '#e2e8f0' : '#2563eb', color: reapplyLoading ? '#94a3b8' : '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 700, cursor: reapplyLoading ? 'not-allowed' : 'pointer', fontSize: '0.875rem' }}
                  >
                    {reapplyLoading ? 'Submitting…' : 'Request Reapplication'}
                  </button>
                )}
              </div>
            ) : (
              <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>
                Reapplication will be available {REAPPLY_COOLDOWN_DAYS - daysSinceDecision} day{REAPPLY_COOLDOWN_DAYS - daysSinceDecision !== 1 ? 's' : ''} after the rejection date.
              </p>
            )
          )}
        </div>
      )}

      <div className="customer-loan-detail-info">
        <h2>Lifecycle timeline</h2>
        {lifecycle.length === 0 ? (
          <p className="customer-loan-detail-status-note">No lifecycle events yet.</p>
        ) : (
          <ul className="customer-loan-detail-timeline">
            {lifecycle.map((event) => (
              <li key={`${event.label}-${event.value}`} className={`customer-loan-detail-timeline-item ${event.type}`}>
                <span className="customer-loan-detail-timeline-label">{event.label}</span>
                <span className="customer-loan-detail-timeline-date">{formatDateTime(event.value)}</span>
              </li>
            ))}
          </ul>
        )}
        {(loan.rejectionReason || loan.infoRequest || loan.decisionNotes) && (
          <div className="customer-loan-detail-note-stack">
            {loan.rejectionReason ? (
              <div className="customer-loan-detail-note customer-loan-detail-note--danger">
                <strong>Rejection reason:</strong> {loan.rejectionReason}
              </div>
            ) : null}
            {loan.infoRequest ? (
              <div className="customer-loan-detail-note customer-loan-detail-note--warning">
                <strong>Information requested:</strong> {loan.infoRequest}
              </div>
            ) : null}
            {loan.decisionNotes ? (
              <div className="customer-loan-detail-note">
                <strong>Decision notes:</strong> {loan.decisionNotes}
              </div>
            ) : null}
          </div>
        )}
      </div>

      {isActiveOrCompleted && loan.repaymentSchedule && (
        <>
          <RepaymentDashboard loan={{ ...loan, repaymentSchedule: schedule }} />
          <div id="payment-history" className="customer-loan-detail-info">
            <h2>Repayment details</h2>
            {schedule.length === 0 ? (
              <p className="customer-loan-detail-status-note">Repayment schedule is not available yet.</p>
            ) : (
              <div className="customer-repayment-table-wrap">
                <table className="customer-repayment-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Due date</th>
                      <th>Amount</th>
                      <th>Paid amount</th>
                      <th>Status</th>
                      <th>Payment date</th>
                      <th>Reference</th>
                      <th>Channel</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedule.map((item) => (
                      <tr key={`${item.month}-${item.dueDate}`}>
                        <td>{item.month}</td>
                        <td>{item.dueDate ? new Date(item.dueDate).toLocaleDateString('en-GB') : '—'}</td>
                        <td>{formatNaira(item.amount)}</td>
                        <td>{formatNaira(item.paidAmount)}</td>
                        <td className="capitalize">{item.status || (item.paid ? 'paid' : 'scheduled')}</td>
                        <td>{item.paymentDate ? formatDateTime(item.paymentDate) : '—'}</td>
                        <td>{item.paymentReference || '—'}</td>
                        <td>{item.paymentChannel || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {USE_BACKEND && (
              <div className="customer-repayment-table-wrap" style={{ marginTop: 16 }}>
                <h3 style={{ marginBottom: 8 }}>Repayment transactions</h3>
                <table className="customer-repayment-table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Amount</th>
                      <th>Channel</th>
                      <th>Status</th>
                      <th>Paid at</th>
                    </tr>
                  </thead>
                  <tbody>
                    {repaymentRows.length === 0 ? (
                      <tr>
                        <td colSpan="5">No repayments recorded yet.</td>
                      </tr>
                    ) : repaymentRows.map((row) => (
                      <tr key={row.id}>
                        <td>{row.reference}</td>
                        <td>{formatNaira(row.amount)}</td>
                        <td>{row.channel}</td>
                        <td className="capitalize">{String(row.status).toLowerCase()}</td>
                        <td>{row.paidAt ? formatDateTime(row.paidAt) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <div className="customer-loan-detail-info">
        <h2>What you applied for</h2>
        <dl className="customer-loan-detail-dl">
          <dt>Patient name</dt>
          <dd>{loan.fullName || loan.patientName || '—'}</dd>
          <dt>Treatment</dt>
          <dd>{loan.treatmentCategory || '—'}</dd>
          {loan.procedureOrService && <><dt>Procedure / service</dt><dd>{loan.procedureOrService}</dd></>}
          <dt>Hospital / facility</dt>
          <dd>{loan.hospital || loan.hospitalName || '—'}</dd>
          <dt>Amount requested</dt>
          <dd>{formatNaira(loan.estimatedCost || loan.requestedAmount)}</dd>
          {(loan.preferredDuration || loan.preferredTenor) && (
            <><dt>Preferred tenor</dt><dd>{loan.preferredDuration ? `${loan.preferredDuration} months` : loan.preferredTenor}</dd></>
          )}
          <dt>Repayment method</dt>
          <dd>{loan.repaymentMethod ? loan.repaymentMethod.replace(/_/g, ' ') : '—'}</dd>
          <dt>Date submitted</dt>
          <dd>{loan.submittedAt || loan.createdAt ? new Date(loan.submittedAt || loan.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}</dd>
        </dl>
        {!isApproved && !isActiveOrCompleted && (
          <p className="customer-loan-detail-status-note">Our team will review your application and contact you. You can also track status here at any time.</p>
        )}
      </div>

      {/* Referral Benefits */}
      <div style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)', borderRadius: 14, padding: '22px 24px', marginBottom: 20, color: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <span style={{ fontSize: '1.25rem' }}>🎁</span>
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#fff' }}>Referral Benefits</h2>
        </div>
        <p style={{ margin: '0 0 18px', fontSize: '0.85rem', color: '#bfdbfe' }}>
          Share your unique code with family and friends. Earn rewards every time someone applies using your code.
        </p>

        {referralData?.code ? (
          <>
            <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 10, padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#93c5fd', marginBottom: 4 }}>Your referral code</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 900, letterSpacing: '0.15em', color: '#fff' }}>{referralData.code}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={handleCopyReferralCode}
                  style={{ background: referralCopied ? '#10b981' : 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem', transition: 'background 0.2s' }}
                >
                  {referralCopied ? '✓ Copied!' : 'Copy'}
                </button>
                <button
                  onClick={handleShareReferralCode}
                  style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem' }}
                >
                  Share
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: '10px 16px', flex: '1 1 100px', minWidth: 100 }}>
                <div style={{ fontSize: '0.72rem', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Referrals</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#fff' }}>{referralData.referralCount ?? 0}</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: '10px 16px', flex: '1 1 100px', minWidth: 100 }}>
                <div style={{ fontSize: '0.72rem', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Earned</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#fff' }}>₦{(referralData.referralEarnings ?? 0).toLocaleString()}</div>
              </div>
            </div>

            <p style={{ margin: '14px 0 0', fontSize: '0.78rem', color: '#bfdbfe' }}>
              Earnings are credited after a referred application is approved and disbursed.
            </p>
          </>
        ) : (
          <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: '12px 16px', fontSize: '0.85rem', color: '#bfdbfe' }}>
            Loading your referral code…
          </div>
        )}
      </div>
    </div>
  )
}
