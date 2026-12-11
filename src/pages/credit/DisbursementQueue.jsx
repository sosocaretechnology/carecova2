import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { adminService } from '../../services/adminService'
import StatusBadge from '../../components/StatusBadge'
import { getStageLabel } from '../../utils/statusModel'
import { Search, Filter, Clock, ArrowRight, RefreshCw } from 'lucide-react'
import FullScreenLoader from '../../components/ui/FullScreenLoader'

function timeInQueue(ts) {
    if (!ts) return '—'
    const ms = Date.now() - new Date(ts).getTime()
    const hours = Math.floor(ms / (1000 * 60 * 60))
    if (hours < 1) return '< 1h'
    if (hours < 24) return `${hours}h`
    return `${Math.floor(hours / 24)}d`
}

const P2VEST_LIFECYCLE_LABEL = {
    pending_lender_approval: { label: 'Awaiting P2Vest lender', color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
    disbursed:               { label: 'Disbursed by P2Vest',   color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' },
    disbursement_failed:     { label: 'Disbursement failed',   color: '#dc2626', bg: '#fef2f2', border: '#fecaca' },
}

function P2VestBadge({ loan }) {
    const status = loan.p2vestLifecycleStatus || loan.disbursementStatus
    const cfg = P2VEST_LIFECYCLE_LABEL[status] || { label: 'Accepted — tracking', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' }
    return (
        <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}>
            {cfg.label}
        </span>
    )
}

function MethodBadge({ loan }) {
    const isP2Vest = !!loan.p2vestLoanId
    if (isP2Vest) {
        return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>
                P2Vest
            </span>
        )
    }
    const method = loan.disbursementIntent?.payoutMethod
    const labels = { bank_transfer: 'Bank Transfer', remita: 'Remita', manual: 'Manual' }
    return <span className="text-sm capitalize">{labels[method] || method?.replace('_', ' ') || <span className="text-muted">—</span>}</span>
}

export default function DisbursementQueue() {
    const [loans, setLoans] = useState([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [search, setSearch] = useState('')
    const [methodFilter, setMethodFilter] = useState('all')
    const navigate = useNavigate()
    const location = useLocation()
    const basePath = location.pathname.startsWith('/admin') ? '/admin/disbursements' : '/credit/disbursements'

    const load = async (silent = false) => {
        if (!silent) setLoading(true)
        else setRefreshing(true)
        try {
            const q = await adminService.getDisbursementQueue()
            setLoans(q)
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }

    useEffect(() => { load() }, [])

    const isP2VestLoan = (l) => !!l.p2vestLoanId

    const filtered = loans.filter(l => {
        const name = (l.fullName || l.patientName || '').toLowerCase()
        const hospital = (l.disbursementIntent?.hospitalName || l.providerName || l.provider?.name || '').toLowerCase()
        const term = search.toLowerCase()
        const matchSearch = !term || name.includes(term) || hospital.includes(term) || l.id.toLowerCase().includes(term)
        let matchMethod = true
        if (methodFilter === 'p2vest') matchMethod = isP2VestLoan(l)
        else if (methodFilter !== 'all') matchMethod = !isP2VestLoan(l) && l.disbursementIntent?.payoutMethod === methodFilter
        return matchSearch && matchMethod
    })

    const p2vestCount = loans.filter(isP2VestLoan).length
    const standardCount = loans.filter(l => !isP2VestLoan(l)).length

    if (loading) return <FullScreenLoader label="Loading disbursement queue…" />

    return (
        <div className="admin-page">
            <div className="admin-page-header">
                <div>
                    <h1>Disbursement Queue</h1>
                    <p>Review and track payouts for approved applications</p>
                </div>
                <div className="flex items-center gap-3">
                    {p2vestCount > 0 && (
                        <span style={{ padding: '4px 12px', borderRadius: '999px', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.78rem', fontWeight: 700, border: '1px solid #bfdbfe' }}>
                            {p2vestCount} P2Vest
                        </span>
                    )}
                    {standardCount > 0 && (
                        <span style={{ padding: '4px 12px', borderRadius: '999px', background: '#f0fdf4', color: '#15803d', fontSize: '0.78rem', fontWeight: 700, border: '1px solid #bbf7d0' }}>
                            {standardCount} Manual
                        </span>
                    )}
                    <button
                        onClick={() => load(true)}
                        disabled={refreshing}
                        style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '7px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', fontSize: '0.8125rem', color: '#374151' }}
                    >
                        <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                        {refreshing ? 'Refreshing…' : 'Refresh'}
                    </button>
                </div>
            </div>

            <div className="admin-toolbar flex gap-3 mb-5">
                <div className="admin-search-wrapper flex-1">
                    <Search className="search-icon" size={18} />
                    <input
                        type="text"
                        placeholder="Search by name, hospital, or loan ID..."
                        className="admin-search-input"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex items-center gap-2">
                    <Filter size={16} className="text-muted" />
                    <select
                        className="admin-select"
                        value={methodFilter}
                        onChange={e => setMethodFilter(e.target.value)}
                    >
                        <option value="all">All Methods</option>
                        <option value="p2vest">P2Vest</option>
                        <option value="bank_transfer">Bank Transfer</option>
                        <option value="remita">Remita</option>
                        <option value="manual">Manual</option>
                    </select>
                </div>
            </div>

            <div className="admin-table-container">
              <div className="admin-table-wrapper">
                <table className="admin-table has-sticky-col">
                    <thead>
                        <tr>
                            <th>Applicant</th>
                            <th>Amount (₦)</th>
                            <th>Hospital</th>
                            <th>Funder / Method</th>
                            <th>Time in Queue</th>
                            <th>Application Status</th>
                            <th>Disbursement</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.length === 0 ? (
                            <tr><td colSpan="8" className="empty-table">No disbursements in queue.</td></tr>
                        ) : (
                            filtered.map(loan => {
                                const p2vest = isP2VestLoan(loan)
                                return (
                                    <tr key={loan.id} style={p2vest ? { background: '#fafcff' } : undefined}>
                                        <td>
                                            <div className="font-medium">{loan.fullName || loan.patientName}</div>
                                            <div className="text-xs text-muted font-mono">{loan.id}</div>
                                        </td>
                                        <td className="font-bold">
                                            {(loan.approvedAmount || loan.p2vestDecision?.recommendedLoanAmount || 0).toLocaleString()}
                                        </td>
                                        <td className="text-sm">
                                            {loan.disbursementIntent?.hospitalName || loan.providerName || loan.provider?.name || <span className="text-muted italic">Not linked</span>}
                                        </td>
                                        <td>
                                            <MethodBadge loan={loan} />
                                        </td>
                                        <td>
                                            <span className="flex items-center gap-1 text-xs">
                                                <Clock size={12} />
                                                {timeInQueue(loan.p2vestAcceptedAt || loan.approvedAt || loan.submittedAt)}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="stage-cell">
                                                <StatusBadge status={loan.status} />
                                                <span className="stage-pill">{getStageLabel(loan)}</span>
                                            </div>
                                        </td>
                                        <td>
                                            {p2vest
                                                ? <P2VestBadge loan={loan} />
                                                : <span className="text-xs text-muted">{loan.disbursementStatus || 'pending'}</span>}
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className="button button--primary button--compact flex items-center gap-1"
                                                onClick={() => navigate(`${basePath}/${loan.id}`)}
                                            >
                                                Open <ArrowRight size={12} />
                                            </button>
                                        </td>
                                    </tr>
                                )
                            })
                        )}
                    </tbody>
                </table>
              </div>
            </div>
        </div>
    )
}
