import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import ProgressIndicator from '../components/ProgressIndicator'
import StepNavigation from '../components/StepNavigation'
import { loanService } from '../services/loanService'
import { applicationService } from '../services/applicationService'
import { validateStep } from '../utils/validation'
import ConsentCheckbox from '../components/ConsentCheckbox'
import { NIGERIAN_STATES, PREFERRED_CONTACT_OPTIONS, STATE_CITIES, STATE_LGAS } from '../data/locationData'
import { trackingService } from '../services/trackingService'
import MoneyInput from '../components/MoneyInput'
import { useAffordabilityCheck } from '../hooks/useAffordabilityCheck'
import { uploadFileToCloudinary } from '../services/cloudinaryService'
import LoanCalculator from '../components/LoanCalculator'
import ApplicationStages from '../components/ApplicationStages'
import { trackGoogleAnalyticsEvent } from '../services/googleAnalytics'
import { referralService } from '../services/referralService'
import { checkSocialMedia } from '../utils/socialMediaCheck'

const TOTAL_STEPS = 5

function ReferralCodeDisplay({ loanId, phone }) {
  const [code, setCode] = useState(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    referralService.getMyReferralCode(phone).then((data) => {
      if (data?.code) setCode(data.code)
    })
  }, [loanId, phone])
  if (!code) return null
  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })
  }
  return (
    <div style={{ background: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: 10, padding: '14px 18px', margin: '16px 0', textAlign: 'center' }}>
      <p style={{ margin: '0 0 6px', fontWeight: 700, color: '#1e40af', fontSize: '0.9rem' }}>Your Referral Code</p>
      <p style={{ margin: '0 0 10px', color: '#3b82f6', fontSize: '0.8rem' }}>Share this code with friends. You earn a commission when their application is approved.</p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <span style={{ fontWeight: 900, fontSize: '1.4rem', letterSpacing: '0.12em', color: '#1e3a8a' }}>{code}</span>
        <button type="button" onClick={handleCopy} style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, padding: '5px 12px', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
    </div>
  )
}

const TREATMENT_CATEGORIES = [
  { value: '', label: 'Select treatment category' },
  { value: 'Surgery', label: 'Surgery' },
  { value: 'Maternity', label: 'Maternity' },
  { value: 'Dental', label: 'Dental' },
  { value: 'Optical', label: 'Optical' },
  { value: 'Emergency', label: 'Emergency' },
  { value: 'Chronic care', label: 'Chronic care' },
  { value: 'Lab/Diagnostics', label: 'Lab/Diagnostics' },
  { value: 'IVF & Fertility', label: 'IVF & Fertility' },
  { value: 'Wellness & Screening', label: 'Wellness & Screening' },
  { value: 'Cosmetic & Corrective', label: 'Cosmetic & Corrective' },
]

const URGENCY_OPTIONS = [
  { value: '', label: 'Select urgency' },
  { value: 'emergency', label: 'Emergency' },
  { value: 'this_week', label: 'This week' },
  { value: 'this_month', label: 'This month' },
  { value: 'not_urgent', label: 'Not urgent' },
]

const EMPLOYMENT_SECTOR_OPTIONS = [
  { value: '', label: 'Select sector' },
  { value: 'government', label: 'Government' },
  { value: 'private', label: 'Private' },
  { value: 'self-employed', label: 'Self-employed' },
]

const GENDER_OPTIONS = [
  { value: '', label: 'Select gender' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
]

const EMPLOYMENT_DURATION_OPTIONS = [
  { value: '', label: 'Select duration' },
  { value: 'less_than_1_year', label: 'Less than 1 year' },
  { value: '1_2_years', label: '1 – 2 years' },
  { value: '3_5_years', label: '3 – 5 years' },
  { value: '6_10_years', label: '6 – 10 years' },
  { value: 'over_10_years', label: 'Over 10 years' },
]

const SALARY_FREQUENCY_OPTIONS = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'weekly', label: 'Weekly' },
]

const TENOR_OPTIONS = [
  { value: '', label: 'Select tenor' },
  { value: '1', label: '1 month' },
  { value: '2', label: '2 months' },
  { value: '3-4', label: '3–4 months' },
  { value: '6', label: '6 months' },
  { value: '12', label: '12 months' },
]

const REPAYMENT_METHOD_OPTIONS = [
  { value: '', label: 'Select method' },
  { value: 'salary_deduction', label: 'Salary deduction' },
  { value: 'bank_debit', label: 'Bank debit' },
  { value: 'card_debit', label: 'Card debit' },
  { value: 'bank_transfer', label: 'Bank transfer' },
]

const LENDER_TYPE_OPTIONS = [
  { value: '', label: 'Select type' },
  { value: 'bank', label: 'Bank' },
  { value: 'fintech', label: 'Fintech' },
  { value: 'other', label: 'Other' },
]

const STATE_OPTIONS = [
  { value: '', label: 'Select state' },
  ...NIGERIAN_STATES.map((s, i) => ({ value: s, label: s, key: `state-${i}` })),
]

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
const MONTH_OPTIONS = [{ value: '', label: 'Month' }, ...MONTHS.map((m, i) => ({ value: String(i + 1).padStart(2, '0'), label: m }))]
const DAY_OPTIONS = [{ value: '', label: 'Day' }, ...Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1).padStart(2, '0'), label: String(i + 1) }))]
const currentYear = new Date().getFullYear()
const YEAR_OPTIONS = [{ value: '', label: 'Year' }, ...Array.from({ length: 83 }, (_, i) => { const y = currentYear - 18 - i; return { value: String(y), label: String(y) } })]

export default function Apply() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const draftId = searchParams.get('draftId')
  const providerIdParam = searchParams.get('providerId')
  const reapplyLoanId = searchParams.get('reapply')

  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [uploadingIdDocument, setUploadingIdDocument] = useState(false)
  const [uploadingApplicantPhoto, setUploadingApplicantPhoto] = useState(false)
  const [uploadingTreatmentEstimate, setUploadingTreatmentEstimate] = useState(false)
  const [uploadingPayslip, setUploadingPayslip] = useState(false)
  const [uploadingGuarantorDocument, setUploadingGuarantorDocument] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [loanId, setLoanId] = useState(null)
  const [applicationCode, setApplicationCode] = useState(null)
  const [existingApplications, setExistingApplications] = useState([])
  const [termsScrolled, setTermsScrolled] = useState(false)
  const [errors, setErrors] = useState({})
  const [draftIdState, setDraftIdState] = useState(null)
  const [resumableDraft, setResumableDraft] = useState(null)
  const [dobDay, setDobDay] = useState('')
  const [dobMonth, setDobMonth] = useState('')
  const [dobYear, setDobYear] = useState('')

  const handleDobChange = (part, value) => {
    const d = part === 'day' ? value : dobDay
    const m = part === 'month' ? value : dobMonth
    const y = part === 'year' ? value : dobYear
    if (part === 'day') setDobDay(value)
    if (part === 'month') setDobMonth(value)
    if (part === 'year') setDobYear(value)
    if (d && m && y) handleChange('dateOfBirth', `${y}-${m}-${d}`)
  }

  // Provider / hospital picker
  const [providerList, setProviderList] = useState([])
  const [providerListLoading, setProviderListLoading] = useState(true)
  const [hospitalMode, setHospitalMode] = useState('select') // 'select' | 'custom'
  const [hospitalSearch, setHospitalSearch] = useState('')
  const [showHospitalDropdown, setShowHospitalDropdown] = useState(false)
  const [referralCodeInput, setReferralCodeInput] = useState('')
  const [referralValidation, setReferralValidation] = useState(null) // { valid, ownerName }

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    state: '',
    lga: '',
    city: '',
    homeAddress: '',
    landmark: '',
    gpsLat: '',
    gpsLng: '',
    preferredContact: '',
    referredBy: '',

    // Social media profiles
    socialLinkedin: '',
    socialInstagram: '',
    socialFacebook: '',
    socialTwitter: '',
    socialMediaScore: null,
    socialMediaFlags: [],

    // Hospital Triangulation MVP
    hospitalName: '',
    hospitalAddress: '',
    hospitalPhone: '',
    hospitalEmail: '',
    isPartnerSuggested: false,
    suggestedHospitalId: '',

    treatmentCategory: '',
    procedureOrService: '',
    healthDescription: '',
    urgency: '',

    // Financial & Employment
    employmentSector: '',
    employerName: '',
    jobTitle: '',
    employmentDuration: '',
    salaryFrequency: 'monthly',
    monthlyIncome: '',
    monthlyExpenses: '',
    requestedAmount: '',
    preferredTenor: '',
    preferredDuration: 6,
    repaymentMethod: '',
    repaymentBankName: '',
    repaymentAccountNumber: '',
    hasActiveLoans: false,
    activeLoansMonthlyRepayment: '',
    lenderType: '',

    // Guarantor (required by financier)
    guarantorName: '',
    guarantorPhone: '',
    guarantorEmail: '',
    guarantorBvn: '',
    guarantorRelationship: '',
    guarantorEmploymentSector: '',
    guarantorEmployerName: '',
    guarantorMonthlyIncome: '',
    guarantorIdDocument: null,

    // Co-borrowers (separate from guarantor)
    coBorrowers: [],

    // Personal
    dateOfBirth: '',
    gender: '',

    // Identity & media
    bvn: '',
    nin: '',
    applicantPhoto: null,
    documents: {},

    consentDataProcessing: false,
    consentTerms: false,
    consentMarketing: false,
  })

  // Hook for affordability & risk
  const { riskLevel, riskReasons, disposableIncome, estimatedInstallment, affordabilityRatio } = useAffordabilityCheck(
    formData.requestedAmount,
    formData.monthlyIncome,
    formData.monthlyExpenses,
    formData.preferredDuration
  );

  // Fetch active providers for hospital picker
  useEffect(() => {
    const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
    if (!apiBase) { setProviderListLoading(false); return }
    fetch(`${apiBase}/api/provider/public/providers?limit=100`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.providers ?? []
        setProviderList(list)
      })
      .catch((err) => {
        console.error('[CareCova] Failed to load provider list:', err.message)
      })
      .finally(() => setProviderListLoading(false))
  }, [])

  useEffect(() => {
    const loadDraft = async () => {
      if (reapplyLoanId) {
        // Pre-fill from a previous approved-to-reapply application
        const prefill = await applicationService.loadForReapplication(reapplyLoanId).catch(() => null)
        if (prefill) {
          setFormData((prev) => ({ ...prev, ...prefill }))
          if (prefill.dateOfBirth) {
            const [y, m, d] = (prefill.dateOfBirth || '').split('-')
            if (y) { setDobYear(y); setDobMonth(m || ''); setDobDay(d || '') }
          }
        }
        return
      }
      if (draftId) {
        try {
          const draft = await applicationService.getDraft(draftId)
          if (draft && draft.data) {
            setFormData((prev) => ({ ...prev, ...draft.data }))
            setCurrentStep(draft.step)
            setDraftIdState(draft.id)
          }
        } catch (error) {
          console.error('Error loading draft:', error)
        }
      } else {
        // Check for a resumable draft from a previous session
        const last = await applicationService.getLastDraft().catch(() => null)
        if (last && last.data && (last.data.fullName || last.data.phone)) {
          setResumableDraft(last)
        }
      }
    }
    loadDraft()

    const phoneParam = searchParams.get('phone')
    const emailParam = searchParams.get('email')
    if (phoneParam || emailParam) {
      loanService.getAllApplications().then((loans) => {
        const prev = loans.find(
          (l) => (phoneParam && l.phone === phoneParam) || (emailParam && l.email === emailParam)
        )
        if (prev) {
          setFormData((prevForm) => ({
            ...prevForm,
            fullName: prev.fullName || prev.patientName || prevForm.fullName,
            phone: prev.phone || prevForm.phone,
            email: prev.email || prevForm.email,
          }))
        }
      }).catch(() => { })
    }
  }, [draftId, reapplyLoanId, searchParams])

  useEffect(() => {
    // Auto-save draft on step change
    const userId = formData.phone || formData.email
    if (userId && currentStep > 0) {
      applicationService.autoSaveDraft(formData, currentStep, userId)
    }
  }, [currentStep, formData])

  // Custom risk payload insertion for submissions
  const buildPayload = () => {
    const preferredContact = formData.preferredContact || 'call'
    const hospitalPreference = formData.hospitalName ? 'have_hospital' : 'any_near_me'
    const employmentType = formData.employmentType || formData.employmentSector
    const addGuarantor = true
    const homeAddress = (formData.homeAddress || '').trim() || (formData.city ? `${formData.city} area` : '') || formData.lga || ''
    return {
      ...formData,
      preferredContact,
      hospitalPreference,
      employmentType,
      addGuarantor,
      homeAddress,
      guarantorName: formData.guarantorName,
      guarantorPhone: formData.guarantorPhone,
      guarantorEmail: formData.guarantorEmail,
      guarantorBvn: formData.guarantorBvn,
      guarantorRelationship: formData.guarantorRelationship,
      guarantorAddress: formData.guarantorAddress,
      guarantorEmploymentType: formData.guarantorEmploymentSector,
      guarantorIdDocument: formData.guarantorIdDocument || null,
      // Guarantor object matching the financier (P2Vest) payload shape
      guarantor: {
        fullName: formData.guarantorName,
        phone: formData.guarantorPhone,
        email: formData.guarantorEmail,
        bvn: formData.guarantorBvn,
        idDocument: formData.guarantorIdDocument || null,
      },
      // Co-borrowers (separate from guarantor)
      coBorrowers: formData.coBorrowers || [],
      // Grouping payload structure as requested
      location: {
        state: formData.state,
        city: formData.city,
        lga: formData.lga,
        address: formData.homeAddress,
        gps: { lat: formData.gpsLat, lng: formData.gpsLng }
      },
      hospital: {
        name: formData.hospitalName,
        address: formData.hospitalAddress,
        phone: formData.hospitalPhone || undefined,
        email: formData.hospitalEmail || undefined,
        isPartnerSuggested: formData.isPartnerSuggested,
        suggestedHospitalId: formData.suggestedHospitalId
      },
      coBorrower: formData.addCoBorrower === true || formData.addCoBorrower === 'yes' ? {
        name: formData.coBorrowerName,
        phone: formData.coBorrowerPhone,
        email: formData.coBorrowerEmail,
        bvn: formData.coBorrowerBvn,
        relationship: formData.coBorrowerRelationship,
        employmentSector: formData.coBorrowerEmploymentSector,
        employerName: formData.coBorrowerEmployerName,
        monthlyIncome: formData.coBorrowerMonthlyIncome,
      } : null,
      internalRiskMetrics: {
        riskLevel,
        riskReasons,
        disposableIncome,
        estimatedInstallment,
        affordabilityRatio
      },
      ...(providerIdParam ? { providerId: providerIdParam } : {}),
    };
  }

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const validateCurrentStep = () => {
    // In actual implementation, modify validation.js for new fields (CoBorrower, hospital)
    // Here we use existing validation with added dynamic checks
    const stepErrors = validateStep(currentStep, formData)

    // Add custom dynamic required checks
    if (currentStep === 1) {
      if (!formData.hospitalName) stepErrors.hospitalName = "Hospital name is required";
      // Custom (non-partner) hospitals require a contact number so we can reach out
      if (!formData.isPartnerSuggested && !formData.hospitalPhone?.trim()) {
        stepErrors.hospitalPhone = "Hospital contact number is required";
      }
      if (!formData.documents?.id_document) stepErrors.id_document = "Government-issued ID is required";
    }
    if (currentStep === 3) {
      if (formData.employmentSector === 'government' || formData.employmentSector === 'private') {
        if (!formData.employerName) stepErrors.employerName = "Employer name is required";
      }
      if (!formData.monthlyIncome) stepErrors.monthlyIncome = "Monthly income is required";
      if (!formData.monthlyExpenses) stepErrors.monthlyExpenses = "Monthly expenses is required";
      if (!formData.requestedAmount) stepErrors.requestedAmount = "Requested amount is required";
    }

    setErrors(stepErrors)
    return Object.keys(stepErrors).length === 0
  }

  const handleNext = async () => {
    if (validateCurrentStep()) {
      if (currentStep === 1) {
        // Block progression if this phone already has an active application
        if (formData.phone) {
          const existing = await loanService.checkExistingApplications(formData.phone)
          if (existing.length > 0) {
            setExistingApplications(existing)
            return // hard block — do not advance
          }
        }
        const { score, flags } = checkSocialMedia({
          linkedin: formData.socialLinkedin,
          instagram: formData.socialInstagram,
          facebook: formData.socialFacebook,
          twitter: formData.socialTwitter,
        })
        handleChange('socialMediaScore', score)
        handleChange('socialMediaFlags', flags)
      }
      if (currentStep < TOTAL_STEPS) {
        setCurrentStep(currentStep + 1)
      }
    }
  }

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleSaveDraft = async () => {
    const userId = formData.phone || formData.email
    if (!userId) {
      alert('Please enter your phone or email to save your progress')
      return
    }

    try {
      const draft = await applicationService.saveDraft({
        id: draftIdState,
        userId,
        step: currentStep,
        data: formData,
      })
      alert('Your application has been saved. You can resume later.')
      navigate('/')
    } catch (error) {
      alert('Failed to save draft. Please try again.')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateCurrentStep()) {
      return
    }
    setLoading(true)

    try {
      const payload = buildPayload()
      const result = await loanService.submitApplication(payload)
      trackGoogleAnalyticsEvent('application_submitted')
      if (draftIdState) await applicationService.deleteDraft(draftIdState)
      applicationService.clearLastDraft()
      setLoanId(result.id)
      setApplicationCode(result.applicationCode || null)
      // Notify co-borrowers by email (fire-and-forget — doesn't block submission)
      if (payload.coBorrowers?.length > 0) {
        loanService.notifyCoBorrowers(result.id, payload.coBorrowers).catch(() => {})
      }
      setSubmitted(true)
    } catch (error) {
      setErrors({ submit: error.message })
    } finally {
      setLoading(false)
    }
  }

  const checkExistingApplications = async (phone) => {
    if (!phone || phone.length < 7) return
    const existing = await loanService.checkExistingApplications(phone)
    setExistingApplications(existing)
  }

  const validateReferralCode = async (code) => {
    if (!code || code.length < 4) { setReferralValidation(null); return }
    const result = await referralService.validateCode(code)
    if (result?.valid) {
      setReferralValidation({ valid: true, ownerName: result.ownerName })
      handleChange('referredBy', code.trim().toUpperCase())
    } else {
      setReferralValidation({ valid: false })
      handleChange('referredBy', '')
    }
  }

  const captureLocation = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handleChange('gpsLat', pos.coords.latitude)
        handleChange('gpsLng', pos.coords.longitude)
        // Mock geolocation -> LGA filling
        handleChange('city', 'Ikeja')
        handleChange('lga', 'Ikeja')
        handleChange('state', 'Lagos')
      },
      () => { }
    )
  }

  const renderStep = () => {
    switch (currentStep) {
      case 1: {
        return (
          <div className="step-content">
            <h2>Applicant &amp; Treatment Location</h2>
            <p className="step-description">Identify yourself and where you will be receiving treatment.</p>
            <div className="form-grid">
              <Input label="Full name" type="text" placeholder="e.g. Adekunle Johnson" value={formData.fullName} onChange={(e) => handleChange('fullName', e.target.value)} onBlur={() => setErrors((prev) => ({ ...prev, ...validateStep(1, formData) }))} error={errors.fullName} required />
              <Input label="Phone number" type="tel" placeholder="0801 234 5678" value={formData.phone} onChange={(e) => handleChange('phone', e.target.value)} onBlur={() => { setErrors((prev) => ({ ...prev, ...validateStep(1, formData) })); checkExistingApplications(formData.phone) }} error={errors.phone} required />
              <Input label="Email" type="email" placeholder="name@example.com" value={formData.email} onChange={(e) => handleChange('email', e.target.value)} onBlur={() => setErrors((prev) => ({ ...prev, ...validateStep(1, formData) }))} error={errors.email} required />
              <div>
                <label className="input-label">Referral code <span style={{ color: '#6b7280', fontWeight: 400 }}>(optional)</span></label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. AB3X7K2P"
                  value={referralCodeInput}
                  onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
                  onBlur={() => validateReferralCode(referralCodeInput)}
                  maxLength={12}
                  style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}
                />
                {referralValidation?.valid && (
                  <p style={{ color: '#10b981', fontSize: '0.78rem', marginTop: 4, fontWeight: 600 }}>Valid code — referred by {referralValidation.ownerName}</p>
                )}
                {referralValidation?.valid === false && referralCodeInput.length > 3 && (
                  <p style={{ color: '#ef4444', fontSize: '0.78rem', marginTop: 4 }}>Referral code not recognised</p>
                )}
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: 6, fontSize: '0.9rem' }}>
                  Date of birth <span style={{ color: 'red' }}>*</span>
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Select options={DAY_OPTIONS} value={dobDay} onChange={(e) => handleDobChange('day', e.target.value)} style={{ flex: 1 }} />
                  <Select options={MONTH_OPTIONS} value={dobMonth} onChange={(e) => handleDobChange('month', e.target.value)} style={{ flex: 2 }} />
                  <Select options={YEAR_OPTIONS} value={dobYear} onChange={(e) => handleDobChange('year', e.target.value)} style={{ flex: 1.5 }} />
                </div>
                {errors.dateOfBirth && <p style={{ color: 'red', fontSize: '0.8rem', marginTop: 4 }}>{errors.dateOfBirth}</p>}
              </div>
              <Select label="Gender" options={GENDER_OPTIONS} value={formData.gender} onChange={(e) => handleChange('gender', e.target.value)} error={errors.gender} required />


              <div className="form-section-label" style={{ gridColumn: '1 / -1', marginTop: '1rem', borderTop: '1px solid #ddd', paddingTop: '1rem' }}>
                <h3>Your Location</h3>
                <Button type="button" variant="ghost" onClick={captureLocation}>Use my location</Button>
                {(formData.gpsLat && formData.gpsLng) && <span className="caption" style={{ marginLeft: '10px' }}>Location captured</span>}
              </div>

              <Select label="State" options={STATE_OPTIONS} value={formData.state} onChange={(e) => { handleChange('state', e.target.value); handleChange('city', ''); handleChange('lga', '') }} onBlur={() => setErrors((prev) => ({ ...prev, ...validateStep(1, formData) }))} error={errors.state} required />
              <Select label="City / Town" options={[{ value: '', label: formData.state ? 'Select city' : 'Select state first' }, ...(STATE_CITIES[formData.state] || []).map((c) => ({ value: c, label: c }))]} value={formData.city} onChange={(e) => handleChange('city', e.target.value)} onBlur={() => setErrors((prev) => ({ ...prev, ...validateStep(1, formData) }))} error={errors.city} required />
              <Select label="LGA (Local Government Area)" options={[{ value: '', label: formData.state ? 'Select LGA' : 'Select state first' }, ...(STATE_LGAS[formData.state] || []).map((l) => ({ value: l, label: l }))]} value={formData.lga} onChange={(e) => handleChange('lga', e.target.value)} onBlur={() => setErrors((prev) => ({ ...prev, ...validateStep(1, formData) }))} error={errors.lga} required />
              <Input label="Home address (optional)" type="text" placeholder="Street, area" value={formData.homeAddress} onChange={(e) => handleChange('homeAddress', e.target.value)} onBlur={() => setErrors((prev) => ({ ...prev, ...validateStep(1, formData) }))} error={errors.homeAddress} />

              <div style={{ gridColumn: '1 / -1', marginTop: '1rem', borderTop: '1px solid #ddd', paddingTop: '1rem' }}>
                <details>
                  <summary style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1e293b', cursor: 'pointer', listStyle: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span>Social Media Profiles</span>
                    <span style={{ fontSize: '0.78rem', color: '#6b7280', fontWeight: 400 }}>(optional — helps with verification)</span>
                  </summary>
                  <div className="form-grid" style={{ marginTop: '1rem' }}>
                    <Input label="LinkedIn URL" type="url" placeholder="https://linkedin.com/in/yourname" value={formData.socialLinkedin} onChange={(e) => handleChange('socialLinkedin', e.target.value)} />
                    <Input label="Instagram handle" type="text" placeholder="@yourhandle" value={formData.socialInstagram} onChange={(e) => handleChange('socialInstagram', e.target.value)} />
                    <Input label="Facebook profile URL" type="url" placeholder="https://facebook.com/yourname" value={formData.socialFacebook} onChange={(e) => handleChange('socialFacebook', e.target.value)} />
                    <Input label="X (Twitter) handle" type="text" placeholder="@yourhandle" value={formData.socialTwitter} onChange={(e) => handleChange('socialTwitter', e.target.value)} />
                  </div>
                </details>
              </div>

              <div className="form-section-label" style={{ gridColumn: '1 / -1', marginTop: '1rem', borderTop: '1px solid #ddd', paddingTop: '1rem' }}>
                <h3>Hospital / Clinic Details</h3>
                <p className="caption" style={{ marginTop: '0.25rem' }}>Select the facility where you will receive treatment, or enter your own.</p>
              </div>

              {/* Hospital Picker */}
              <div style={{ gridColumn: '1 / -1' }}>
                {/* Mode toggle */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                  <button
                    type="button"
                    onClick={() => { setHospitalMode('select'); setHospitalSearch(''); setShowHospitalDropdown(false) }}
                    style={{
                      padding: '7px 16px', borderRadius: '8px', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer', border: '1.5px solid',
                      borderColor: hospitalMode === 'select' ? '#2563eb' : '#e2e8f0',
                      background: hospitalMode === 'select' ? '#eff6ff' : '#fff',
                      color: hospitalMode === 'select' ? '#2563eb' : '#6b7280',
                    }}
                  >
                    Select from our network
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHospitalMode('custom')
                      handleChange('suggestedHospitalId', '')
                      handleChange('isPartnerSuggested', false)
                      handleChange('hospitalName', '')
                      handleChange('hospitalAddress', '')
                    }}
                    style={{
                      padding: '7px 16px', borderRadius: '8px', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer', border: '1.5px solid',
                      borderColor: hospitalMode === 'custom' ? '#2563eb' : '#e2e8f0',
                      background: hospitalMode === 'custom' ? '#eff6ff' : '#fff',
                      color: hospitalMode === 'custom' ? '#2563eb' : '#6b7280',
                    }}
                  >
                    Enter my own hospital
                  </button>
                </div>

                {hospitalMode === 'select' ? (
                  <div>
                    {/* Search / combobox */}
                    <div style={{ position: 'relative' }}>
                      <label className="input-label">
                        Hospital / Clinic name <span className="required-asterisk">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Search by name…"
                        value={hospitalSearch || formData.hospitalName}
                        onFocus={() => { setHospitalSearch(formData.hospitalName || ''); setShowHospitalDropdown(true) }}
                        onChange={(e) => {
                          setHospitalSearch(e.target.value)
                          setShowHospitalDropdown(true)
                          if (!e.target.value) {
                            handleChange('hospitalName', '')
                            handleChange('hospitalAddress', '')
                            handleChange('suggestedHospitalId', '')
                            handleChange('isPartnerSuggested', false)
                          }
                        }}
                        onBlur={() => setTimeout(() => setShowHospitalDropdown(false), 180)}
                        style={{
                          width: '100%', padding: '10px 14px', borderRadius: '8px',
                          border: errors.hospitalName ? '1.5px solid #ef4444' : '1.5px solid #e2e8f0',
                          fontSize: '0.9375rem', outline: 'none', boxSizing: 'border-box',
                          background: '#fff',
                        }}
                      />
                      {showHospitalDropdown && (
                        <div style={{
                          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 50,
                          background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px',
                          boxShadow: '0 8px 24px rgba(0,0,0,0.1)', maxHeight: '260px', overflowY: 'auto',
                        }}>
                          {(() => {
                            if (providerListLoading) {
                              return <div style={{ padding: '14px 16px', color: '#9ca3af', fontSize: '0.875rem' }}>Loading facilities…</div>
                            }
                            const term = (hospitalSearch || '').toLowerCase()
                            const filtered = providerList.filter(
                              (p) => !term || (p.name || '').toLowerCase().includes(term)
                            )
                            if (filtered.length === 0) {
                              return (
                                <div style={{ padding: '14px 16px', color: '#9ca3af', fontSize: '0.875rem' }}>
                                  No matching facilities found.{' '}
                                  <button type="button" onClick={() => { setHospitalMode('custom'); handleChange('hospitalName', hospitalSearch); setShowHospitalDropdown(false) }}
                                    style={{ color: '#2563eb', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: '0.875rem' }}>
                                    Enter "{hospitalSearch}" manually
                                  </button>
                                </div>
                              )
                            }
                            return filtered.map((p) => {
                              const pid = p.id || p._id
                              const selected = formData.suggestedHospitalId === pid
                              return (
                                <div
                                  key={pid}
                                  onMouseDown={() => {
                                    handleChange('hospitalName', p.name)
                                    handleChange('hospitalAddress', p.address || '')
                                    handleChange('suggestedHospitalId', pid)
                                    handleChange('isPartnerSuggested', true)
                                    setHospitalSearch('')
                                    setShowHospitalDropdown(false)
                                    setErrors((prev) => ({ ...prev, hospitalName: '' }))
                                  }}
                                  style={{
                                    padding: '11px 16px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                    background: selected ? '#eff6ff' : 'transparent',
                                    borderBottom: '1px solid #f3f4f6',
                                  }}
                                >
                                  <div>
                                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#111827' }}>{p.name}</div>
                                    {(p.address || p.type) && (
                                      <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '2px' }}>
                                        {[p.type, p.address].filter(Boolean).join(' · ')}
                                      </div>
                                    )}
                                  </div>
                                  {selected && <span style={{ fontSize: '0.75rem', background: '#dbeafe', color: '#2563eb', padding: '2px 8px', borderRadius: '10px', fontWeight: 600 }}>Selected</span>}
                                </div>
                              )
                            })
                          })()}
                        </div>
                      )}
                    </div>
                    {/* Show selected facility */}
                    {formData.hospitalName && !showHospitalDropdown && (
                      <div style={{
                        marginTop: '10px', padding: '10px 14px', borderRadius: '8px',
                        background: '#f0fdf4', border: '1px solid #bbf7d0',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#166534' }}>{formData.hospitalName}</div>
                          {formData.hospitalAddress && <div style={{ fontSize: '0.8rem', color: '#4ade80' }}>{formData.hospitalAddress}</div>}
                          {formData.isPartnerSuggested && <span style={{ fontSize: '0.75rem', background: '#bbf7d0', color: '#166534', padding: '1px 7px', borderRadius: '8px', fontWeight: 600 }}>CareCova Network</span>}
                        </div>
                        <button type="button" onClick={() => { handleChange('hospitalName', ''); handleChange('hospitalAddress', ''); handleChange('suggestedHospitalId', ''); handleChange('isPartnerSuggested', false); setHospitalSearch('') }}
                          style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500 }}>
                          Change
                        </button>
                      </div>
                    )}
                    {errors.hospitalName && <p style={{ margin: '6px 0 0', fontSize: '0.8125rem', color: '#ef4444' }}>{errors.hospitalName}</p>}
                  </div>
                ) : (
                  /* Custom entry mode */
                  <div>
                    <div style={{
                      marginBottom: '12px', padding: '10px 14px', borderRadius: '8px',
                      background: '#fefce8', border: '1px solid #fde68a', fontSize: '0.8125rem', color: '#92400e',
                    }}>
                      Your hospital isn't on our partner list yet — that's okay. Fill in the details below and we'll reach out to establish a partnership so you can get financed there.
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                      <Input
                        label="Hospital / Clinic name"
                        type="text"
                        placeholder="e.g. City Medical Centre"
                        value={formData.hospitalName}
                        onChange={(e) => { handleChange('hospitalName', e.target.value); handleChange('isPartnerSuggested', false) }}
                        onBlur={() => setErrors((prev) => ({ ...prev, ...validateStep(1, formData) }))}
                        error={errors.hospitalName}
                        required
                      />
                      <Input
                        label="Hospital contact number"
                        type="tel"
                        placeholder="e.g. 08012345678"
                        value={formData.hospitalPhone}
                        onChange={(e) => handleChange('hospitalPhone', e.target.value.replace(/[^\d+\s\-()]/g, ''))}
                        error={errors.hospitalPhone}
                        required
                      />
                      <Input
                        label="Hospital area / address (optional)"
                        type="text"
                        placeholder="Street, area or city"
                        value={formData.hospitalAddress}
                        onChange={(e) => { handleChange('hospitalAddress', e.target.value); handleChange('isPartnerSuggested', false) }}
                      />
                      <Input
                        label="Hospital email (optional)"
                        type="email"
                        placeholder="hospital@example.com"
                        value={formData.hospitalEmail}
                        onChange={(e) => handleChange('hospitalEmail', e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="form-section-label" style={{ gridColumn: '1 / -1', marginTop: '1rem', borderTop: '1px solid #ddd', paddingTop: '1rem' }}>
                <h3>Identity verification</h3>
                <p className="caption" style={{ marginTop: '0.25rem' }}>Upload any government-issued ID (e.g. NIN slip, National ID, Voter&apos;s card, International passport, Driver&apos;s license).</p>
              </div>

              <Input
                label="BVN"
                type="text"
                placeholder="11-digit BVN"
                value={formData.bvn}
                onChange={(e) => handleChange('bvn', e.target.value.replace(/\D/g, ''))}
                maxLength={11}
                error={errors.bvn}
                required
              />
              <Input
                label="NIN"
                type="text"
                placeholder="11-digit NIN"
                value={formData.nin}
                onChange={(e) => handleChange('nin', e.target.value.replace(/\D/g, ''))}
                maxLength={11}
                error={errors.nin}
                required
              />
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="input-label">Government-issued ID <span className="required-asterisk">*</span></label>
                {(formData.documents && formData.documents.id_document) ? (
                  <div className="document-upload-file" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <span className="document-file-name">{formData.documents.id_document.fileName}</span>
                    <span className="document-file-size" style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                      ({formData.documents.id_document.fileSize < 1024 ? `${formData.documents.id_document.fileSize} B` : formData.documents.id_document.fileSize < 1024 * 1024 ? `${(formData.documents.id_document.fileSize / 1024).toFixed(1)} KB` : `${(formData.documents.id_document.fileSize / (1024 * 1024)).toFixed(1)} MB`})
                    </span>
                    <button type="button" className="document-remove" style={{ marginLeft: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.875rem' }} onClick={() => setFormData((prev) => ({ ...prev, documents: { ...prev.documents, id_document: null } }))}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="document-upload-input"
                    style={{ marginTop: '0.5rem', display: 'block' }}
                    disabled={uploadingIdDocument}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return

                      setUploadingIdDocument(true)
                      try {
                        const uploaded = await uploadFileToCloudinary(file, {
                          folder: 'carecova/id-documents',
                        })
                        setFormData((prev) => ({
                          ...prev,
                          documents: {
                            ...prev.documents,
                            id_document: {
                              fileName: uploaded.fileName,
                              fileSize: uploaded.fileSize,
                              mimeType: uploaded.mimeType,
                              url: uploaded.url,
                              storageKey: uploaded.storageKey,
                            },
                          },
                        }))
                        setErrors((prev) => ({ ...prev, id_document: '' }))
                      } catch (error) {
                        setErrors((prev) => ({
                          ...prev,
                          id_document: error.message || 'Failed to upload ID document',
                        }))
                      } finally {
                        setUploadingIdDocument(false)
                        e.target.value = ''
                      }
                    }}
                  />
                )}
                {uploadingIdDocument && (
                  <span className="caption" style={{ display: 'block', marginTop: '0.4rem' }}>
                    Uploading ID document...
                  </span>
                )}
                {errors.id_document && <span className="input-error">{errors.id_document}</span>}
              </div>

              <div style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
                <label className="input-label">Applicant photo (selfie)</label>
                <p className="caption" style={{ marginTop: '0.25rem' }}>
                  A clear photo of the applicant&apos;s face. This is used for identity verification and will show in the admin case file.
                </p>
                {formData.applicantPhoto?.dataUrl || formData.applicantPhoto?.url ? (
                  <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <img
                      src={formData.applicantPhoto.dataUrl || formData.applicantPhoto.url}
                      alt="Applicant"
                      style={{ width: 72, height: 72, borderRadius: '999px', objectFit: 'cover', border: '2px solid var(--color-primary-subtle)' }}
                    />
                    <div>
                      <div className="text-sm font-medium">{formData.applicantPhoto.fileName}</div>
                      <button
                        type="button"
                        className="button button--ghost text-xs mt-1"
                        onClick={() => setFormData(prev => ({ ...prev, applicantPhoto: null }))}
                      >
                        Remove photo
                      </button>
                    </div>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept="image/*"
                    className="document-upload-input"
                    style={{ marginTop: '0.5rem', display: 'block' }}
                    disabled={uploadingApplicantPhoto}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      setUploadingApplicantPhoto(true)
                      try {
                        const uploaded = await uploadFileToCloudinary(file, {
                          folder: 'carecova/applicant-photos',
                        })
                        setFormData(prev => ({
                          ...prev,
                          applicantPhoto: {
                            fileName: uploaded.fileName,
                            fileSize: uploaded.fileSize,
                            mimeType: uploaded.mimeType,
                            url: uploaded.url,
                            storageKey: uploaded.storageKey,
                          },
                        }))
                      } catch (error) {
                        setErrors(prev => ({
                          ...prev,
                          applicantPhoto: error.message || 'Failed to upload applicant photo',
                        }))
                      } finally {
                        setUploadingApplicantPhoto(false)
                        e.target.value = ''
                      }
                    }}
                  />
                )}
                {uploadingApplicantPhoto && (
                  <span className="caption" style={{ display: 'block', marginTop: '0.4rem' }}>
                    Uploading applicant photo...
                  </span>
                )}
                {errors.applicantPhoto && <span className="input-error">{errors.applicantPhoto}</span>}
              </div>
            </div>
          </div>
        )
      }

      case 2:
        return (
          <div className="step-content">
            <h2>Treatment Info</h2>
            <p className="step-description">What treatment do you need and how urgent is it?</p>
            <div className="form-grid">
              <Select label="Treatment category" options={TREATMENT_CATEGORIES} value={formData.treatmentCategory} onChange={(e) => handleChange('treatmentCategory', e.target.value)} onBlur={() => setErrors((prev) => ({ ...prev, ...validateStep(2, formData) }))} error={errors.treatmentCategory} required />
              <Input label="Procedure / Service (optional)" type="text" placeholder="e.g. Dental implant" value={formData.procedureOrService} onChange={(e) => handleChange('procedureOrService', e.target.value)} />
              <div className="input-group">
                <label className="input-label">Brief description of health challenge *</label>
                <textarea className="input" rows={3} placeholder="Describe your condition or treatment need" value={formData.healthDescription} onChange={(e) => handleChange('healthDescription', e.target.value)} onBlur={() => setErrors((prev) => ({ ...prev, ...validateStep(2, formData) }))} />
                {errors.healthDescription && <span className="input-error">{errors.healthDescription}</span>}
              </div>
              <Select label="Urgency" options={URGENCY_OPTIONS} value={formData.urgency} onChange={(e) => handleChange('urgency', e.target.value)} onBlur={() => setErrors((prev) => ({ ...prev, ...validateStep(2, formData) }))} error={errors.urgency} required />

              <div style={{ gridColumn: '1 / -1', marginTop: '1rem', borderTop: '1px solid #ddd', paddingTop: '1rem' }}>
                <label className="input-label">Hospital treatment estimate / quote <span style={{ color: '#6b7280', fontWeight: 400 }}>(optional but recommended)</span></label>
                <p className="caption" style={{ marginTop: '0.25rem' }}>Upload the cost estimate or quote from your hospital or clinic. PDF, JPG, or PNG.</p>
                {formData.documents?.treatment_estimate ? (
                  <div className="document-upload-file" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <span className="document-file-name">{formData.documents.treatment_estimate.fileName}</span>
                    <span className="document-file-size" style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                      ({formData.documents.treatment_estimate.fileSize < 1024 * 1024
                        ? `${(formData.documents.treatment_estimate.fileSize / 1024).toFixed(1)} KB`
                        : `${(formData.documents.treatment_estimate.fileSize / (1024 * 1024)).toFixed(1)} MB`})
                    </span>
                    <button type="button" className="document-remove" style={{ marginLeft: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.875rem' }}
                      onClick={() => setFormData((prev) => ({ ...prev, documents: { ...prev.documents, treatment_estimate: null } }))}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="document-upload-input"
                    style={{ marginTop: '0.5rem', display: 'block' }}
                    disabled={uploadingTreatmentEstimate}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      setUploadingTreatmentEstimate(true)
                      try {
                        const uploaded = await uploadFileToCloudinary(file, { folder: 'carecova/treatment-estimates' })
                        setFormData((prev) => ({
                          ...prev,
                          documents: {
                            ...prev.documents,
                            treatment_estimate: {
                              fileName: uploaded.fileName,
                              fileSize: uploaded.fileSize,
                              mimeType: uploaded.mimeType,
                              url: uploaded.url,
                              storageKey: uploaded.storageKey,
                            },
                          },
                        }))
                      } catch (error) {
                        setErrors((prev) => ({ ...prev, treatment_estimate: error.message || 'Failed to upload estimate' }))
                      } finally {
                        setUploadingTreatmentEstimate(false)
                        e.target.value = ''
                      }
                    }}
                  />
                )}
                {uploadingTreatmentEstimate && <span className="caption" style={{ display: 'block', marginTop: '0.4rem' }}>Uploading estimate...</span>}
                {errors.treatment_estimate && <span className="input-error">{errors.treatment_estimate}</span>}
              </div>
            </div>
          </div>
        )

      case 3: {
        const isGov = formData.employmentSector === 'government';
        const isPrivate = formData.employmentSector === 'private';

        let availableRepaymentMethods = [];
        if (isGov) {
          availableRepaymentMethods = [
            { value: 'salary_deduction', label: 'Salary deduction' },
            { value: 'bank_debit', label: 'Bank debit' },
            { value: 'card_debit', label: 'Card debit' }
          ];
        } else if (isPrivate) {
          availableRepaymentMethods = [
            { value: 'bank_debit', label: 'Bank debit' },
            { value: 'card_debit', label: 'Card debit' }
          ];
        } else {
          availableRepaymentMethods = REPAYMENT_METHOD_OPTIONS.filter(o => o.value !== 'salary_deduction');
        }

        return (
          <div className="step-content">
            <h2>Financial Info &amp; Employment</h2>
            <p className="step-description">Detail your earning clarity and repayment preferences.</p>
            <div className="form-grid">

              <Select label="Employment sector" options={EMPLOYMENT_SECTOR_OPTIONS} value={formData.employmentSector} onChange={(e) => handleChange('employmentSector', e.target.value)} error={errors.employmentSector} required />

              {(isGov || isPrivate) && (
                <>
                  <Input label="Employer name" type="text" placeholder="e.g. Federal Ministry of Health" value={formData.employerName} onChange={(e) => handleChange('employerName', e.target.value)} error={errors.employerName} required />
                  <Input label="Job title (optional)" type="text" placeholder="e.g. Senior Accountant" value={formData.jobTitle} onChange={(e) => handleChange('jobTitle', e.target.value)} />
                  <Select label="How long have you worked there?" options={EMPLOYMENT_DURATION_OPTIONS} value={formData.employmentDuration} onChange={(e) => handleChange('employmentDuration', e.target.value)} error={errors.employmentDuration} required />
                </>
              )}

              {formData.employmentSector === 'self-employed' && (
                <Select label="How long have you been self-employed?" options={EMPLOYMENT_DURATION_OPTIONS} value={formData.employmentDuration} onChange={(e) => handleChange('employmentDuration', e.target.value)} error={errors.employmentDuration} required />
              )}

              <Select label="Salary frequency" options={SALARY_FREQUENCY_OPTIONS} value={formData.salaryFrequency} onChange={(e) => handleChange('salaryFrequency', e.target.value)} />

              <MoneyInput label="Monthly income" placeholder="₦ 0.00" value={formData.monthlyIncome} onChange={(v) => handleChange('monthlyIncome', v)} error={errors.monthlyIncome} required />
              <MoneyInput label="Monthly expenses" placeholder="₦ 0.00" value={formData.monthlyExpenses} onChange={(v) => handleChange('monthlyExpenses', v)} error={errors.monthlyExpenses} required />

              <div style={{ gridColumn: '1 / -1' }}>
                <label className="input-label">Pay slip <span style={{ color: '#6b7280', fontWeight: 400 }}>(optional)</span></label>
                <p className="caption" style={{ marginTop: '0.25rem' }}>Most recent pay slip for income verification. PDF, JPG, or PNG.</p>
                {formData.documents?.payslip ? (
                  <div className="document-upload-file" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <span className="document-file-name">{formData.documents.payslip.fileName}</span>
                    <span className="document-file-size" style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                      ({formData.documents.payslip.fileSize < 1024 * 1024
                        ? `${(formData.documents.payslip.fileSize / 1024).toFixed(1)} KB`
                        : `${(formData.documents.payslip.fileSize / (1024 * 1024)).toFixed(1)} MB`})
                    </span>
                    <button type="button" className="document-remove" style={{ marginLeft: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.875rem' }}
                      onClick={() => setFormData((prev) => ({ ...prev, documents: { ...prev.documents, payslip: null } }))}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="document-upload-input"
                    style={{ marginTop: '0.5rem', display: 'block' }}
                    disabled={uploadingPayslip}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      setUploadingPayslip(true)
                      try {
                        const uploaded = await uploadFileToCloudinary(file, { folder: 'carecova/payslips' })
                        setFormData((prev) => ({
                          ...prev,
                          documents: {
                            ...prev.documents,
                            payslip: {
                              fileName: uploaded.fileName,
                              fileSize: uploaded.fileSize,
                              mimeType: uploaded.mimeType,
                              url: uploaded.url,
                              storageKey: uploaded.storageKey,
                            },
                          },
                        }))
                      } catch (error) {
                        setErrors((prev) => ({ ...prev, payslip: error.message || 'Failed to upload pay slip' }))
                      } finally {
                        setUploadingPayslip(false)
                        e.target.value = ''
                      }
                    }}
                  />
                )}
                {uploadingPayslip && <span className="caption" style={{ display: 'block', marginTop: '0.4rem' }}>Uploading pay slip...</span>}
                {errors.payslip && <span className="input-error">{errors.payslip}</span>}
              </div>

              <div className="form-section-label" style={{ gridColumn: '1 / -1', marginTop: '1rem', borderTop: '1px solid #ddd', paddingTop: '1rem' }}>
                <h3>Credit Request</h3>
              </div>

              <MoneyInput label="Requested credit amount" placeholder="₦ 0.00" value={formData.requestedAmount} onChange={(v) => handleChange('requestedAmount', v)} error={errors.requestedAmount} required />
              <Select label="Preferred repayment tenor" options={TENOR_OPTIONS} value={formData.preferredTenor} onChange={(e) => { handleChange('preferredTenor', e.target.value); const m = { '1': 1, '2': 2, '3-4': 4, '6': 6, '12': 12 }[e.target.value]; if (m) handleChange('preferredDuration', m) }} onBlur={() => setErrors((prev) => ({ ...prev, ...validateStep(3, formData) }))} error={errors.preferredTenor} required />

              {formData.requestedAmount >= 100000 && formData.preferredDuration >= 1 && (
                <div style={{ gridColumn: '1 / -1', marginTop: '0.5rem' }}>
                  <LoanCalculator compact initialAmount={formData.requestedAmount} initialTenure={formData.preferredDuration} />
                </div>
              )}

              <div className="form-section-label" style={{ gridColumn: '1 / -1', marginTop: '1rem', borderTop: '1px solid #ddd', paddingTop: '1rem' }}>
                <h3>Repayment Preferences</h3>
                <p className="caption" style={{ marginTop: '0' }}>Preference helps us set up repayment, but final route follows policy.</p>
                {isGov && <p className="caption" style={{ color: '#10b981', fontWeight: 'bold' }}>Policy: Salary deduction → Bank debit → Card fallback</p>}
                {isPrivate && <p className="caption" style={{ color: '#10b981', fontWeight: 'bold' }}>Policy: Bank debit → Card fallback (Guarantor recommended)</p>}
              </div>

              <Select label="Preferred repayment method" options={[{ value: '', label: 'Select method' }, ...availableRepaymentMethods]} value={formData.repaymentMethod} onChange={(e) => handleChange('repaymentMethod', e.target.value)} error={errors.repaymentMethod} required />
              <Input label="Repayment Bank Name" type="text" placeholder="e.g. Access Bank" value={formData.repaymentBankName} onChange={(e) => handleChange('repaymentBankName', e.target.value)} error={errors.repaymentBankName} required />
              <Input label="Repayment Account Number" type="text" inputMode="numeric" placeholder="10 digits" value={formData.repaymentAccountNumber} onChange={(e) => handleChange('repaymentAccountNumber', e.target.value.replace(/\D/g, '').slice(0, 10))} error={errors.repaymentAccountNumber} required />

              <div className="form-section-label" style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
                <label>Do you currently have any active credits?</label>
                <div className="tenure">
                  <button type="button" className={`chip ${formData.hasActiveLoans === true || formData.hasActiveLoans === 'yes' ? 'active' : ''}`} onClick={() => handleChange('hasActiveLoans', true)}>Yes</button>
                  <button type="button" className={`chip ${!formData.hasActiveLoans ? 'active' : ''}`} onClick={() => handleChange('hasActiveLoans', false)}>No</button>
                </div>
              </div>
              {(formData.hasActiveLoans === true || formData.hasActiveLoans === 'yes') && (
                <>
                  <MoneyInput label="Total monthly repayment" placeholder="₦ 0.00" value={formData.activeLoansMonthlyRepayment} onChange={(v) => handleChange('activeLoansMonthlyRepayment', v)} error={errors.activeLoansMonthlyRepayment} required />
                  <Select label="Lender type" options={LENDER_TYPE_OPTIONS} value={formData.lenderType} onChange={(e) => handleChange('lenderType', e.target.value)} error={errors.lenderType} required />
                </>
              )}
            </div>
          </div>
        )
      }

      case 4: {
        const coBorrowerCount = formData.coBorrowers?.length ?? 0

        const handleCoBorrowerCountChange = (count) => {
          const current = formData.coBorrowers || []
          const newList = Array.from({ length: count }, (_, i) => current[i] || { name: '', phone: '', email: '', bvn: '', relationship: '' })
          handleChange('coBorrowers', newList)
        }

        const handleCoBorrowerField = (index, field, value) => {
          const updated = (formData.coBorrowers || []).map((cb, i) => i === index ? { ...cb, [field]: value } : cb)
          handleChange('coBorrowers', updated)
        }

        return (
          <div className="step-content">
            <h2>Guarantor (Required)</h2>
            <p className="step-description">A guarantor is required by our financing partner. Their details are shared with the financier for credit review.</p>
            <div className="form-grid">
              <Input label="Full name" type="text" placeholder="Full name" value={formData.guarantorName} onChange={(e) => handleChange('guarantorName', e.target.value)} error={errors.guarantorName} required />
              <Input label="Phone" type="tel" placeholder="0801 234 5678" value={formData.guarantorPhone} onChange={(e) => handleChange('guarantorPhone', e.target.value)} error={errors.guarantorPhone} required />
              <Input label="Email" type="email" placeholder="name@example.com" value={formData.guarantorEmail} onChange={(e) => handleChange('guarantorEmail', e.target.value)} error={errors.guarantorEmail} required />
              <Input label="BVN" type="text" inputMode="numeric" maxLength={11} placeholder="11 digits" value={formData.guarantorBvn} onChange={(e) => handleChange('guarantorBvn', e.target.value.replace(/\D/g, '').slice(0, 11))} error={errors.guarantorBvn} required />
              <Input label="Relationship to applicant" type="text" placeholder="e.g. Spouse, Sibling" value={formData.guarantorRelationship} onChange={(e) => handleChange('guarantorRelationship', e.target.value)} error={errors.guarantorRelationship} required />
              <Select label="Employment sector (optional)" options={EMPLOYMENT_SECTOR_OPTIONS} value={formData.guarantorEmploymentSector} onChange={(e) => handleChange('guarantorEmploymentSector', e.target.value)} />
              <Input label="Employer name (optional)" type="text" value={formData.guarantorEmployerName} onChange={(e) => handleChange('guarantorEmployerName', e.target.value)} />
              <MoneyInput label="Monthly income (optional)" placeholder="₦ 0.00" value={formData.guarantorMonthlyIncome} onChange={(v) => handleChange('guarantorMonthlyIncome', v)} />

              <div style={{ gridColumn: '1 / -1' }}>
                <label className="input-label">Guarantor government-issued ID <span style={{ color: '#6b7280', fontWeight: 400 }}>(optional)</span></label>
                <p className="caption" style={{ marginTop: '0.25rem' }}>NIN slip, driver's licence, or international passport. PDF, JPG, or PNG.</p>
                {formData.guarantorIdDocument ? (
                  <div className="document-upload-file" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <span className="document-file-name">{formData.guarantorIdDocument.fileName}</span>
                    <span className="document-file-size" style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                      ({formData.guarantorIdDocument.fileSize < 1024 * 1024
                        ? `${(formData.guarantorIdDocument.fileSize / 1024).toFixed(1)} KB`
                        : `${(formData.guarantorIdDocument.fileSize / (1024 * 1024)).toFixed(1)} MB`})
                    </span>
                    <button type="button" className="document-remove" style={{ marginLeft: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.875rem' }}
                      onClick={() => handleChange('guarantorIdDocument', null)}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="document-upload-input"
                    style={{ marginTop: '0.5rem', display: 'block' }}
                    disabled={uploadingGuarantorDocument}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      setUploadingGuarantorDocument(true)
                      try {
                        const uploaded = await uploadFileToCloudinary(file, { folder: 'carecova/guarantor-ids' })
                        handleChange('guarantorIdDocument', {
                          fileName: uploaded.fileName,
                          fileSize: uploaded.fileSize,
                          mimeType: uploaded.mimeType,
                          url: uploaded.url,
                          storageKey: uploaded.storageKey,
                        })
                      } catch (error) {
                        setErrors((prev) => ({ ...prev, guarantorIdDocument: error.message || 'Failed to upload document' }))
                      } finally {
                        setUploadingGuarantorDocument(false)
                        e.target.value = ''
                      }
                    }}
                  />
                )}
                {uploadingGuarantorDocument && <span className="caption" style={{ display: 'block', marginTop: '0.4rem' }}>Uploading...</span>}
                {errors.guarantorIdDocument && <span className="input-error">{errors.guarantorIdDocument}</span>}
              </div>
            </div>

            <div className="form-section-label" style={{ gridColumn: '1 / -1', marginTop: '2rem', borderTop: '1px solid #ddd', paddingTop: '1.5rem' }}>
              <h2 style={{ marginBottom: '0.25rem' }}>Co-Borrowers (Optional)</h2>
              <p className="step-description" style={{ marginBottom: '1rem' }}>Co-borrowers share responsibility for this loan. Each will receive an email notification and a Mono account link request.</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                <label className="input-label" style={{ margin: 0 }}>Number of co-borrowers</label>
                <select
                  className="input"
                  style={{ width: '120px' }}
                  value={coBorrowerCount}
                  onChange={(e) => handleCoBorrowerCountChange(Number(e.target.value))}
                >
                  {[0, 1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>

              {(formData.coBorrowers || []).map((cb, index) => (
                <div key={index} style={{ background: '#f8faff', border: '1.5px solid #e0e7ff', borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem' }}>
                  <p style={{ fontWeight: 700, fontSize: '0.875rem', color: '#1e3a5f', marginBottom: '1rem' }}>Co-Borrower {index + 1}</p>
                  <div className="form-grid">
                    <Input label="Full name" type="text" placeholder="Full name" value={cb.name} onChange={(e) => handleCoBorrowerField(index, 'name', e.target.value)} error={errors[`coBorrower_${index}_name`]} required />
                    <Input label="Phone" type="tel" placeholder="0801 234 5678" value={cb.phone} onChange={(e) => handleCoBorrowerField(index, 'phone', e.target.value)} error={errors[`coBorrower_${index}_phone`]} required />
                    <Input label="Email" type="email" placeholder="name@example.com" value={cb.email} onChange={(e) => handleCoBorrowerField(index, 'email', e.target.value)} error={errors[`coBorrower_${index}_email`]} required />
                    <Input label="BVN" type="text" inputMode="numeric" maxLength={11} placeholder="11 digits" value={cb.bvn} onChange={(e) => handleCoBorrowerField(index, 'bvn', e.target.value.replace(/\D/g, '').slice(0, 11))} error={errors[`coBorrower_${index}_bvn`]} required />
                    <Input label="Relationship to applicant" type="text" placeholder="e.g. Spouse, Business partner" value={cb.relationship} onChange={(e) => handleCoBorrowerField(index, 'relationship', e.target.value)} error={errors[`coBorrower_${index}_relationship`]} required />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      }

      case 5: {
        const principal = parseFloat(formData.requestedAmount) || 0;
        const service_fee = principal * 0.05; // MOCK 5% service fee
        const total_repayable = principal + service_fee;

        return (
          <div className="step-content">
            <h2>Review &amp; Submit</h2>
            <p className="step-description">Confirm your details and submit.</p>

            <div className="review-section">
              <div className="review-card">
                <h3>Applicant &amp; Treatment</h3>
                <div className="review-item"><strong>Name:</strong> {formData.fullName || '—'}</div>
                <div className="review-item"><strong>Location:</strong> {[formData.state, formData.city].filter(Boolean).join(', ') || '—'}</div>
                <div className="review-item"><strong>Hospital:</strong> {formData.hospitalName} {formData.isPartnerSuggested ? '(Partner)' : '(Not yet a partner)'}</div>
                {!formData.isPartnerSuggested && formData.hospitalPhone && (
                  <div className="review-item"><strong>Hospital Contact:</strong> {formData.hospitalPhone}{formData.hospitalEmail ? ` · ${formData.hospitalEmail}` : ''}</div>
                )}
                <div className="review-item"><strong>Treatment:</strong> {formData.treatmentCategory || '—'}</div>
                <div className="review-item"><strong>Urgency:</strong> {formData.urgency || '—'}</div>
                {formData.documents?.id_document && <div className="review-item"><strong>Govt. ID:</strong> {formData.documents.id_document.fileName}</div>}
                {formData.bvn && <div className="review-item"><strong>BVN:</strong> {formData.bvn}</div>}
                {formData.nin && <div className="review-item"><strong>NIN:</strong> {formData.nin}</div>}
              </div>
              <div className="review-card">
                <h3>Financial Info</h3>
                <div className="review-item"><strong>Employment:</strong> {formData.employmentSector ? formData.employmentSector.toUpperCase() : '—'}</div>
                {formData.employerName && <div className="review-item"><strong>Employer:</strong> {formData.employerName}</div>}
                <div className="review-item"><strong>Monthly income:</strong> ₦{(formData.monthlyIncome)?.toLocaleString() || '0'}</div>
                <div className="review-item"><strong>Monthly expenses:</strong> ₦{(formData.monthlyExpenses)?.toLocaleString() || '0'}</div>
                <div className="review-item"><strong>Repayment method:</strong> {formData.repaymentMethod || '—'}</div>
              </div>
              <div className="review-card">
                <h3>Offer Breakdown</h3>
                <div className="review-item"><strong>Principal (Requested):</strong> ₦{principal.toLocaleString()}</div>
                <div className="review-item"><strong>Service Fee (Est.):</strong> ₦{service_fee.toLocaleString()}</div>
                <div className="review-item"><strong>Total Repayable:</strong> ₦{total_repayable.toLocaleString()}</div>
                <div className="review-item"><strong>Tenor:</strong> {formData.preferredDuration} months</div>
                {estimatedInstallment > 0 && (
                  <div className="review-item"><strong>Est. monthly repayment:</strong> ₦{Math.round(total_repayable / formData.preferredDuration).toLocaleString()}</div>
                )}
              </div>
              <div className="review-card">
                <h3>Guarantor</h3>
                <div className="review-item"><strong>Name:</strong> {formData.guarantorName || '—'}</div>
                <div className="review-item"><strong>Phone:</strong> {formData.guarantorPhone || '—'}</div>
                <div className="review-item"><strong>Email:</strong> {formData.guarantorEmail || '—'}</div>
                <div className="review-item"><strong>BVN:</strong> {formData.guarantorBvn || '—'}</div>
                <div className="review-item"><strong>Relationship:</strong> {formData.guarantorRelationship || '—'}</div>
                {formData.guarantorIdDocument && <div className="review-item"><strong>Guarantor ID:</strong> {formData.guarantorIdDocument.fileName}</div>}
              </div>
              {(formData.coBorrowers || []).length > 0 && (
                <div className="review-card">
                  <h3>Co-Borrowers ({formData.coBorrowers.length})</h3>
                  {formData.coBorrowers.map((cb, i) => (
                    <div key={i} style={{ marginBottom: i < formData.coBorrowers.length - 1 ? '0.75rem' : 0, paddingBottom: i < formData.coBorrowers.length - 1 ? '0.75rem' : 0, borderBottom: i < formData.coBorrowers.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
                      <p style={{ fontWeight: 700, fontSize: '0.8rem', color: '#6b7280', marginBottom: '0.25rem' }}>Co-Borrower {i + 1}</p>
                      <div className="review-item"><strong>Name:</strong> {cb.name}</div>
                      <div className="review-item"><strong>Phone:</strong> {cb.phone}</div>
                      <div className="review-item"><strong>Email:</strong> {cb.email}</div>
                      <div className="review-item"><strong>BVN:</strong> {cb.bvn}</div>
                      <div className="review-item"><strong>Relationship:</strong> {cb.relationship}</div>
                    </div>
                  ))}
                </div>
              )}
              <div className="review-card consent-section">
                <h3>Consent</h3>
                <ConsentCheckbox id="consentDataProcessing" label="I consent to CareCova processing my personal and financial data." required checked={formData.consentDataProcessing} onChange={(e) => { handleChange('consentDataProcessing', e.target.checked); if (e.target.checked) handleChange('consentDataProcessingAt', new Date().toISOString()); }} error={errors.consentDataProcessing} />

                <div style={{ marginTop: '1rem' }}>
                  <p style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 6 }}>Terms &amp; Conditions <span style={{ color: 'red' }}>*</span></p>
                  <div
                    onScroll={(e) => {
                      const el = e.currentTarget
                      if (!termsScrolled && el.scrollTop + el.clientHeight >= el.scrollHeight - 50) {
                        setTermsScrolled(true)
                      }
                    }}
                    style={{ height: 300, overflowY: 'scroll', border: '1.5px solid #e2e8f0', borderRadius: 8, padding: '14px 16px', fontSize: '0.8375rem', lineHeight: 1.7, color: '#374151', background: '#f8fafc' }}
                  >
                    <p style={{ fontWeight: 800, fontSize: '0.95rem', marginBottom: 2, textAlign: 'center' }}>CARE COVA USER AGREEMENT</p>
                    <p style={{ marginBottom: 12, color: '#64748b', fontSize: '0.78rem', textAlign: 'center' }}>Operated by SOSO CARE</p>

                    <p style={{ marginBottom: 10 }}>This User Agreement ("Agreement") is entered into between Care Cova, operated by SOSO CARE, and the individual using Care Cova services ("User") as of the date the User accepts these terms. By using Care Cova, User agrees to the terms set out below.</p>

                    <p><strong>1. Scope of Services</strong></p>
                    <p>1.1 Care Cova provides financing for elective medical services at partner clinics ("Financed Services").</p>
                    <p>1.2 User may request financing for eligible services. Approval is at Care Cova's discretion.</p>
                    <p>1.3 Care Cova does not guarantee medical outcomes or quality of care; the partner clinic is responsible for treatment.</p>

                    <p style={{ marginTop: 10 }}><strong>2. User Responsibilities</strong></p>
                    <p>2.1 User must provide accurate personal, financial, and health information.</p>
                    <p>2.2 User agrees to repay any financing provided by Care Cova under the terms agreed.</p>
                    <p>2.3 User must authorise a direct debit mandate for repayment. Failure to maintain sufficient funds may result in suspension of services and reporting to collection channels.</p>

                    <p style={{ marginTop: 10 }}><strong>3. Credit Approval &amp; Financing</strong></p>
                    <p>3.1 All financing requests are subject to Care Cova credit approval.</p>
                    <p>3.2 Care Cova reserves the right to approve or reject any request it deems not credible.</p>
                    <p>3.3 Once approved, the partner clinic will receive upfront payment for the service.</p>
                    <p>3.4 User agrees not to seek treatment at a partner clinic without prior Care Cova approval and financing.</p>

                    <p style={{ marginTop: 10 }}><strong>4. Direct Debit Mandate</strong></p>
                    <p>4.1 User authorises Care Cova to debit their bank account according to the repayment schedule.</p>
                    <p>4.2 Any failed payment may incur penalties, interest, or collection actions.</p>
                    <p>4.3 User agrees that Care Cova may report defaults to credit bureaus or collection agencies.</p>

                    <p style={{ marginTop: 10 }}><strong>5. Defaults &amp; Service Suspension</strong></p>
                    <p>5.1 Failure to repay financing may result in:</p>
                    <ul style={{ margin: '4px 0 6px 18px', padding: 0 }}>
                      <li>Suspension of ongoing treatments</li>
                      <li>Restriction from further Care Cova financing</li>
                      <li>Collection actions</li>
                    </ul>
                    <p>5.2 Partner clinics are authorised to suspend or withhold care if Care Cova notifies them of User default.</p>

                    <p style={{ marginTop: 10 }}><strong>6. Data Protection &amp; Privacy</strong></p>
                    <p>6.1 Care Cova collects personal, financial, and health information to provide services.</p>
                    <p>6.2 User consents to the use of this data for financing, treatment facilitation, reporting, and compliance purposes.</p>
                    <p>6.3 Care Cova will store User data securely and will not share it with third parties except:</p>
                    <ul style={{ margin: '4px 0 6px 18px', padding: 0 }}>
                      <li>Partner clinics for treatment purposes</li>
                      <li>Regulatory authorities as required by law</li>
                      <li>Debt collection agencies in case of defaults</li>
                    </ul>
                    <p>6.4 User has the right to request access, correction, or deletion of personal data, subject to applicable law.</p>

                    <p style={{ marginTop: 10 }}><strong>7. Liability &amp; Indemnity</strong></p>
                    <p>7.1 Care Cova is not responsible for the quality or outcome of medical services provided by partner clinics.</p>
                    <p>7.2 User agrees to indemnify Care Cova against any claims arising from misuse of the platform or inaccurate information.</p>
                    <p>7.3 Clinics and Care Cova disclaim liability for any services rendered outside approved financing.</p>
                    <p>7.4 Care Cova shall not be liable for any fraud, unauthorised access, or exposure affecting the User's bank account that is unrelated to Care Cova services.</p>
                    <p>7.5 User acknowledges that direct debit and repayment transactions are authorised by them and that Care Cova's responsibility is limited to the processing of approved payments under this Agreement.</p>

                    <p style={{ marginTop: 10 }}><strong>8. Termination</strong></p>
                    <p>8.1 Care Cova may terminate User access at any time for breaches of this Agreement.</p>
                    <p>8.2 Termination does not relieve User of repayment obligations.</p>

                    <p style={{ marginTop: 10 }}><strong>9. Governing Law &amp; Dispute Resolution</strong></p>
                    <p>9.1 This Agreement is governed by the laws of the Federal Republic of Nigeria.</p>
                    <p>9.2 Disputes shall be resolved through negotiation and, if unresolved, arbitration under Nigerian arbitration rules.</p>

                    <p style={{ marginTop: 14, fontWeight: 700 }}>DATA SHARING AND THIRD-PARTY CONSENT</p>
                    <p>By using CareCova's services and applying for healthcare financing, I acknowledge and consent to CareCova collecting, processing and sharing my relevant personal, financial, health-related and transaction information with its authorised partners and third-party service providers, where necessary to facilitate and manage my application and financing.</p>
                    <p style={{ marginTop: 8 }}>These partners may include, but are not limited to:</p>
                    <ul style={{ margin: '4px 0 8px 18px', padding: 0 }}>
                      <li>Funding partners and financial institutions providing or facilitating credit.</li>
                      <li>Credit assessment and credit bureau agencies.</li>
                      <li>Healthcare providers, hospitals, clinics, pharmacies and diagnostic centres.</li>
                      <li>Payment processors and financial technology service providers.</li>
                      <li>Verification, fraud prevention, risk management and debt recovery service providers.</li>
                      <li>Other authorised partners whose involvement is reasonably necessary to deliver, administer and manage CareCova's healthcare financing services.</li>
                    </ul>
                    <p>I understand that this information may be used for identity verification, creditworthiness assessment, affordability checks, risk evaluation, loan processing, disbursement, repayment monitoring, fraud prevention and responsible credit management.</p>
                    <p style={{ marginTop: 8 }}>I acknowledge that such data sharing is intended to promote responsible, disciplined and sustainable lending while protecting the interests of both users and financing partners.</p>
                    <p style={{ marginTop: 8 }}>CareCova will ensure that personal data is handled in accordance with applicable data protection laws and its Privacy Policy, and that third parties receiving such information are subject to appropriate confidentiality and data protection obligations.</p>

                    <p style={{ marginTop: 14, fontWeight: 700 }}>Acknowledgment</p>
                    <p>By accepting these terms, User confirms that they have read, understood, and agreed to the provisions of this Agreement, including repayment obligations, direct debit mandate, default policies, liability limitations, and data sharing consent.</p>
                  </div>
                  {!termsScrolled && (
                    <p style={{ fontSize: '0.78rem', color: '#f59e0b', margin: '5px 0 0', fontWeight: 600 }}>Scroll to the bottom to accept</p>
                  )}
                </div>

                <div style={{ marginTop: 10, opacity: termsScrolled ? 1 : 0.4, pointerEvents: termsScrolled ? 'auto' : 'none' }}>
                  <ConsentCheckbox id="consentTerms" label={<>I have read and accept the <Link to="/terms" target="_blank" rel="noopener noreferrer">Terms and Conditions</Link>.</>} required checked={formData.consentTerms} onChange={(e) => { if (!termsScrolled) return; handleChange('consentTerms', e.target.checked); if (e.target.checked) handleChange('consentTermsAt', new Date().toISOString()); }} error={errors.consentTerms} />
                </div>
              </div>
            </div>
          </div>
        )
      }

      default:
        return null
    }
  }

  if (submitted) {
    return (
      <>
        <Header />
        <main>
          <section className="section section-welcome">
            <div className="container">
              <div className="customer-welcome-card">
                <div className="customer-welcome-icon" aria-hidden="true">✓</div>
                <h1 className="customer-welcome-title">Welcome to Carecova</h1>
                <p className="customer-welcome-lead">Your healthcare financing application has been submitted. We’re here to support you through the process.</p>
                <div className="customer-welcome-id-box">
                  <span className="customer-welcome-id-label">Your tracking number</span>
                  <strong className="customer-welcome-id-value" style={{ fontSize: applicationCode ? "1.5rem" : undefined, letterSpacing: applicationCode ? "0.08em" : undefined }}>
                    {applicationCode ?? loanId ?? "—"}
                  </strong>
                  <p className="customer-welcome-id-hint">Save this reference to track your application. A confirmation has been sent to your email.</p>
                </div>
                <ReferralCodeDisplay loanId={loanId} phone={formData.phone} />
                <div className="customer-welcome-next">
                  <h3>Your application journey</h3>
                  <ApplicationStages status="pending" submittedAt={new Date().toISOString()} />
                  <p style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: 4 }}>
                    Our team reviews applications within 24-48 hours and will contact you if additional documents are needed.
                  </p>
                </div>
                <div className="success-actions customer-welcome-actions">
                  <Button variant="primary" onClick={() => navigate(`/track?loanId=${loanId || ''}`)} disabled={!loanId}>Track your application</Button>
                  <Button variant="ghost" onClick={() => navigate('/login')}>Sign in to my account</Button>
                  <Button variant="ghost" onClick={() => navigate('/')}>Return home</Button>
                </div>
                <p className="customer-welcome-portal-hint">Use the same phone number from this application to sign in and see all your credits in one place.</p>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </>
    )
  }

  const canProceed = Object.keys(validateStep(currentStep, formData)).length === 0

  return (
    <>
      <Header />
      <main>
        <section className="page-hero mesh-bg-hero">
          <div className="container">
            <h1>Apply for Healthcare Financing</h1>
            <p>Quick and easy healthcare credit for your peace of mind.</p>
          </div>
        </section>

        <section className="section">
          <div className="container">
            {existingApplications.length > 0 ? (
              <div style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center', padding: '2.5rem 1.5rem' }}>
                <div style={{ width: 72, height: 72, borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', fontSize: '2rem' }}>🔒</div>
                <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.4rem', color: '#1e293b' }}>You already have an active application</h2>
                <p style={{ color: '#64748b', fontSize: '0.9375rem', margin: '0 0 1.5rem', lineHeight: 1.6 }}>
                  You cannot submit a new application while you have one currently in progress or an active loan. Please wait for your current application to be fully resolved.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: '1.5rem' }}>
                  {existingApplications.map((app) => (
                    <div key={app.id} style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, textAlign: 'left' }}>
                      <div>
                        <p style={{ margin: 0, fontWeight: 700, fontSize: '0.9rem', color: '#1e293b' }}>{app.applicationCode || app.id}</p>
                        <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#64748b', textTransform: 'capitalize' }}>Status: {(app.status || '').replace(/_/g, ' ')}</p>
                      </div>
                      <a href={`/track?ref=${app.applicationCode || app.id}`} style={{ background: '#2563eb', color: '#fff', borderRadius: 7, padding: '7px 14px', fontSize: '0.8125rem', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>Track</a>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>If you believe this is an error, contact <a href="mailto:support@carecova.com" style={{ color: '#2563eb' }}>support@carecova.com</a>.</p>
              </div>
            ) : null}
            {existingApplications.length === 0 && resumableDraft && (
              <div style={{ background: '#fffbeb', border: '1.5px solid #f59e0b', borderRadius: '10px', padding: '14px 18px', marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                <div>
                  <p style={{ margin: 0, fontWeight: 700, color: '#92400e', fontSize: '0.9375rem' }}>You have an unfinished application</p>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#b45309' }}>
                    Saved {new Date(resumableDraft.savedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} — Step {resumableDraft.step} of {TOTAL_STEPS}
                    {resumableDraft.data?.fullName ? ` · ${resumableDraft.data.fullName}` : ''}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                  <button
                    type="button"
                    style={{ background: '#f59e0b', color: '#fff', border: 'none', borderRadius: '7px', padding: '8px 18px', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, ...resumableDraft.data }))
                      setCurrentStep(resumableDraft.step || 1)
                      setDraftIdState(resumableDraft.id)
                      const dob = resumableDraft.data?.dateOfBirth || ''
                      if (dob) {
                        const [y, m, d] = dob.split('-')
                        if (y) setDobYear(y)
                        if (m) setDobMonth(m)
                        if (d) setDobDay(d)
                      }
                      setResumableDraft(null)
                    }}
                  >
                    Continue
                  </button>
                  <button
                    type="button"
                    style={{ background: 'transparent', color: '#92400e', border: '1.5px solid #f59e0b', borderRadius: '7px', padding: '8px 14px', cursor: 'pointer', fontSize: '0.875rem' }}
                    onClick={() => { applicationService.clearLastDraft(); setResumableDraft(null) }}
                  >
                    Start fresh
                  </button>
                </div>
              </div>
            )}
            {existingApplications.length === 0 && (
              <>
                <ProgressIndicator currentStep={currentStep} totalSteps={TOTAL_STEPS} />

                <form className="apply-form-wizard glass-card" style={{ padding: '2rem', marginTop: '1rem' }} onSubmit={handleSubmit}>
                  {renderStep()}

                  {errors.submit && (
                    <div className="error-message">{errors.submit}</div>
                  )}

                  <StepNavigation
                    currentStep={currentStep}
                    totalSteps={TOTAL_STEPS}
                    onPrevious={handlePrevious}
                    onNext={handleNext}
                    onSave={handleSaveDraft}
                    canProceed={canProceed}
                    isLoading={loading}
                  />
                </form>
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
