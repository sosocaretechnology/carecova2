import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import ConsultationBooking from './pages/ConsultationBooking'
import { CONSULTATION_BOOKING_PATH } from './constants/consultation'
import HowItWorks from './pages/HowItWorks'
import Partners from './pages/Partners'
import Apply from './pages/Apply'
import Welcome from './pages/Welcome'
import Track from './pages/Track'
import CustomerLogin from './pages/CustomerLogin'
import CustomerLayout from './components/customer/CustomerLayout'
import CustomerOverview from './pages/customer/CustomerOverview'
import CustomerLoans from './pages/customer/CustomerLoans'
import CustomerLoanDetail from './pages/customer/CustomerLoanDetail'
import Offer from './pages/Offer'
import Calculator from './pages/Calculator'
import ResumeApplication from './pages/ResumeApplication'
import EligibilityCheck from './pages/EligibilityCheck'
import PrivacyPolicy from './pages/PrivacyPolicy'
import TermsAndConditions from './pages/TermsAndConditions'
import MakePayment from './pages/MakePayment'
import PaymentConfirmation from './pages/PaymentConfirmation'
import Notifications from './pages/Notifications'
import FAQ from './pages/FAQ'
import Blog from './pages/Blog'
import Profile from './pages/Profile'
import AdminLogin from './pages/AdminLogin'
import FinancierLogin from './pages/FinancierLogin'
import AdminLayout from './components/admin/AdminLayout'
import Dashboard from './pages/admin/Dashboard'
import Applications from './pages/admin/Applications'
import ApplicationDetail from './pages/admin/ApplicationDetail'
import InformedDecision from './pages/admin/InformedDecision'
import ActiveLoans from './pages/admin/ActiveLoans'
import LoanDetail from './pages/admin/LoanDetail'
import Repayments from './pages/admin/Repayments'
import RulesConfig from './pages/admin/RulesConfig'
import AuditLog from './pages/admin/AuditLog'
import UserManagement from './pages/admin/UserManagement'
import RecoveryWorkbench from './pages/admin/RecoveryWorkbench'
import OrganizationWallets from './pages/admin/OrganizationWallets'
import ProviderManagement from './pages/admin/ProviderManagement'
import FinancingQueue from './pages/admin/FinancingQueue'
import FinancierApplicationDetail from './pages/admin/FinancierApplicationDetail'
import Analytics from './pages/admin/Analytics'
import Customers from './pages/admin/Customers'
import CustomerDetail from './pages/admin/CustomerDetail'
import ConsultationManagement from './pages/admin/ConsultationManagement'
import ReferralCodes from './pages/admin/ReferralCodes'
// Credit Officer Portal
import CreditLayout from './pages/credit/CreditLayout'
import CreditDashboard from './pages/credit/CreditDashboard'
import DisbursementQueue from './pages/credit/DisbursementQueue'
import DisbursementCaseFile from './pages/credit/DisbursementCaseFile'
import ProviderLogin from './pages/provider/ProviderLogin'
import ProviderLayout from './components/provider/ProviderLayout'
import ProviderOverview from './pages/provider/ProviderOverview'
import ProviderPatients from './pages/provider/ProviderPatients'
import ProviderLoans from './pages/provider/ProviderLoans'
import ProviderRepayments from './pages/provider/ProviderRepayments'
import ProviderProfile from './pages/provider/ProviderProfile'
import ProviderRegisterPatient from './pages/provider/ProviderRegisterPatient'
import { useAuth } from './hooks/useAuth'
import { useCustomerAuth } from './hooks/useCustomerAuth'
import { useFinancierAuth } from './hooks/useFinancierAuth'
import { usePageTracking } from './hooks/usePageTracking'
import RequireRoles from './components/auth/RequireRoles'
import ProtectedFinancierRoute from './pages/ProtectedFinancierRoute'
import UploadDocuments from './pages/UploadDocuments'
import FinancialVerificationPage from './pages/FinancialVerification/FinancialVerificationPage'
import { NotificationProvider } from './context/NotificationContext'
import './App.css'
import './styles/admin-shell.css'
import logo from './assets/logo.png'

function AuthLoadingScreen() {
  return (
    <div className="admin-loading">
      <img src={logo} alt="CareCova" className="cc-auth-loading-logo" />
      <span className="cc-auth-loading-text">Loading CareCova…</span>
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading, session } = useAuth()

  if (loading) return <AuthLoadingScreen />
  if (!isAuthenticated) return <Navigate to="/admin" replace />
  if (session?.role === 'credit_officer') return <Navigate to="/credit/dashboard" replace />
  return children
}

function ProtectedCreditRoute({ children }) {
  const { isAuthenticated, loading, session } = useAuth()

  if (loading) return <AuthLoadingScreen />
  if (!isAuthenticated) return <Navigate to="/admin" replace />
  if (session?.role !== 'credit_officer' && session?.role !== 'admin') {
    return <Navigate to="/admin/dashboard" replace />
  }
  return children
}

function ProtectedCustomerRoute({ children }) {
  const { isAuthenticated, loading } = useCustomerAuth()
  if (loading) return <AuthLoadingScreen />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return children
}


function PageTracker() {
  usePageTracking()
  return null
}

function App() {
  return (
    <BrowserRouter>
      <PageTracker />
      <NotificationProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path={CONSULTATION_BOOKING_PATH} element={<ConsultationBooking />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/partners" element={<Navigate to="/" replace />} />
        <Route path="/apply" element={<Apply />} />
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/resume" element={<ResumeApplication />} />
        <Route path="/eligibility" element={<EligibilityCheck />} />
        <Route path="/track" element={<Track />} />
        <Route path="/upload-documents/:token" element={<UploadDocuments />} />
        <Route path="/financial-verification/:token" element={<FinancialVerificationPage />} />
        <Route path="/login" element={<CustomerLogin />} />
        <Route path="/provider">
          <Route path="login" element={<ProviderLogin />} />
          <Route element={<ProviderLayout />}>
            <Route index element={<ProviderOverview />} />
            <Route path="patients" element={<ProviderPatients />} />
            <Route path="loans" element={<ProviderLoans />} />
            <Route path="repayments" element={<ProviderRepayments />} />
            <Route path="profile" element={<ProviderProfile />} />
            <Route path="register-patient" element={<ProviderRegisterPatient />} />
          </Route>
        </Route>
        <Route path="/portal" element={<ProtectedCustomerRoute><CustomerLayout /></ProtectedCustomerRoute>}>
          <Route index element={<CustomerOverview />} />
          <Route path="loans" element={<CustomerLoans />} />
          <Route path="loans/:id" element={<CustomerLoanDetail />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>
        <Route path="/offer/:applicationId" element={<Offer />} />
        <Route path="/calculator" element={<Calculator />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsAndConditions />} />
        <Route path="/make-payment" element={<MakePayment />} />
        <Route path="/payment-confirmation" element={<PaymentConfirmation />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/admin" element={<AdminLogin />} />
  <Route path="/financier-login" element={<FinancierLogin />} />
        <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
          <Route
            path="dashboard"
            element={
              <RequireRoles allowedRoles={['admin', 'sales', 'support', 'credit_officer']}>
                <Dashboard />
              </RequireRoles>
            }
          />
          <Route
            path="applications"
            element={
              <RequireRoles allowedRoles={['admin', 'sales', 'support', 'credit_officer']}>
                <Applications />
              </RequireRoles>
            }
          />
          <Route
            path="applications/:id"
            element={
              <RequireRoles allowedRoles={['admin', 'sales', 'support', 'credit_officer']}>
                <ApplicationDetail />
              </RequireRoles>
            }
          />
          <Route
            path="applications/:id/informed-decision"
            element={
              <RequireRoles allowedRoles={['admin', 'credit_officer']}>
                <InformedDecision />
              </RequireRoles>
            }
          />
          <Route
            path="loans"
            element={
              <RequireRoles allowedRoles={['admin', 'sales', 'support', 'credit_officer']}>
                <ActiveLoans />
              </RequireRoles>
            }
          />
          <Route
            path="loans/:id"
            element={
              <RequireRoles allowedRoles={['admin', 'sales', 'support', 'credit_officer']}>
                <LoanDetail />
              </RequireRoles>
            }
          />
          <Route
            path="repayments"
            element={
              <RequireRoles allowedRoles={['admin', 'support', 'credit_officer']}>
                <Repayments />
              </RequireRoles>
            }
          />
          <Route
            path="wallets"
            element={
              <RequireRoles allowedRoles={['admin']}>
                <OrganizationWallets />
              </RequireRoles>
            }
          />
          <Route
            path="referral-codes"
            element={
              <RequireRoles allowedRoles={['admin']}>
                <ReferralCodes />
              </RequireRoles>
            }
          />
          <Route
            path="rules"
            element={
              <RequireRoles allowedRoles={['admin']}>
                <RulesConfig />
              </RequireRoles>
            }
          />
          <Route
            path="audit"
            element={
              <RequireRoles allowedRoles={['admin']}>
                <AuditLog />
              </RequireRoles>
            }
          />
          <Route
            path="users"
            element={
              <RequireRoles allowedRoles={['admin']}>
                <UserManagement />
              </RequireRoles>
            }
          />
          <Route
            path="providers"
            element={
              <RequireRoles allowedRoles={['admin', 'sales', 'support']}>
                <ProviderManagement />
              </RequireRoles>
            }
          />
          <Route
            path="consultations"
            element={
              <RequireRoles allowedRoles={['admin', 'sales', 'support']}>
                <ConsultationManagement />
              </RequireRoles>
            }
          />
          <Route
            path="recovery"
            element={
              <RequireRoles allowedRoles={['admin', 'support', 'sales']}>
                <RecoveryWorkbench />
              </RequireRoles>
            }
          />
          <Route
            path="notifications"
            element={
              <RequireRoles allowedRoles={['admin', 'sales', 'support', 'credit_officer']}>
                <Notifications />
              </RequireRoles>
            }
          />
          <Route
            path="disbursements"
            element={
              <RequireRoles allowedRoles={['admin', 'credit_officer']}>
                <DisbursementQueue />
              </RequireRoles>
            }
          />
          <Route
            path="disbursements/:id"
            element={
              <RequireRoles allowedRoles={['admin', 'credit_officer']}>
                <DisbursementCaseFile />
              </RequireRoles>
            }
          />
          <Route
            path="analytics"
            element={
              <RequireRoles allowedRoles={['admin', 'support']}>
                <Analytics />
              </RequireRoles>
            }
          />
          <Route
            path="customers"
            element={
              <RequireRoles allowedRoles={['admin', 'credit_officer', 'support']}>
                <Customers />
              </RequireRoles>
            }
          />
          <Route
            path="customers/:customerId"
            element={
              <RequireRoles allowedRoles={['admin', 'credit_officer', 'support']}>
                <CustomerDetail />
              </RequireRoles>
            }
          />
          <Route
            path="financing"
            element={
              <RequireRoles allowedRoles={['financier']}>
                <FinancingQueue />
              </RequireRoles>
            }
          />
          <Route
            path="financing/:id"
            element={
              <RequireRoles allowedRoles={['financier']}>
                <FinancierApplicationDetail />
              </RequireRoles>
            }
          />
        </Route>
        {/* Credit Officer Portal */}
        <Route path="/credit" element={<ProtectedCreditRoute><CreditLayout /></ProtectedCreditRoute>}>
          <Route path="dashboard" element={<CreditDashboard />} />
          <Route path="loans" element={<ActiveLoans />} />
          <Route path="loans/:id" element={<LoanDetail />} />
          <Route path="repayments" element={<Repayments />} />
          <Route path="disbursements" element={<DisbursementQueue />} />
          <Route path="disbursements/:id" element={<DisbursementCaseFile />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>
      </Routes>
      </NotificationProvider>
    </BrowserRouter>
  )
}

export default App
