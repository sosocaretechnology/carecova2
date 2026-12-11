const DRAFT_STORAGE_KEY = 'carecova_drafts'
const LAST_DRAFT_KEY = 'carecova_last_draft_id'
const DRAFT_EXPIRY_DAYS = 30

const generateDraftId = () => {
  return `DRAFT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

const getDrafts = () => {
  try {
    const stored = localStorage.getItem(DRAFT_STORAGE_KEY)
    return stored ? JSON.parse(stored) : []
  } catch (error) {
    console.error('Error reading drafts from localStorage:', error)
    return []
  }
}

const saveDrafts = (drafts) => {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(drafts))
  } catch (error) {
    console.error('Error saving drafts to localStorage:', error)
  }
}

const isDraftExpired = (draft) => {
  if (!draft.expiresAt) return false
  return new Date(draft.expiresAt) < new Date()
}

export const applicationService = {
  /**
   * Save a draft application
   * @param {Object} draftData - The draft application data
   * @param {string} draftData.userId - User identifier (phone or email)
   * @param {number} draftData.step - Current step number
   * @param {Object} draftData.data - Form data
   * @returns {Promise<Object>} Saved draft object
   */
  saveDraft: async (draftData) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const drafts = getDrafts()
        const expiresAt = new Date()
        expiresAt.setDate(expiresAt.getDate() + DRAFT_EXPIRY_DAYS)

        const draft = {
          id: draftData.id || generateDraftId(),
          userId: draftData.userId,
          step: draftData.step,
          data: draftData.data,
          savedAt: new Date().toISOString(),
          expiresAt: expiresAt.toISOString(),
        }

        // Remove existing draft with same ID or same userId and step
        const filteredDrafts = drafts.filter(
          (d) => d.id !== draft.id && !(d.userId === draft.userId && d.step === draft.step)
        )

        filteredDrafts.push(draft)
        saveDrafts(filteredDrafts)
        try { localStorage.setItem(LAST_DRAFT_KEY, draft.id) } catch {}

        resolve(draft)
      }, 100)
    })
  },

  /**
   * Get all drafts for a user
   * @param {string} userId - User identifier (phone or email)
   * @returns {Promise<Array>} Array of draft objects
   */
  getDrafts: async (userId) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const drafts = getDrafts()
        const userDrafts = drafts
          .filter((d) => d.userId === userId && !isDraftExpired(d))
          .sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt))

        resolve(userDrafts)
      }, 100)
    })
  },

  /**
   * Get a specific draft by ID
   * @param {string} draftId - Draft ID
   * @returns {Promise<Object|null>} Draft object or null if not found
   */
  getDraft: async (draftId) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const drafts = getDrafts()
        const draft = drafts.find((d) => d.id === draftId && !isDraftExpired(d))
        resolve(draft || null)
      }, 100)
    })
  },

  /**
   * Delete a draft
   * @param {string} draftId - Draft ID
   * @returns {Promise<void>}
   */
  deleteDraft: async (draftId) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const drafts = getDrafts()
        const filteredDrafts = drafts.filter((d) => d.id !== draftId)
        saveDrafts(filteredDrafts)
        resolve()
      }, 100)
    })
  },

  /**
   * Auto-save draft on step change
   * @param {Object} formData - Current form data
   * @param {number} currentStep - Current step number
   * @param {string} userId - User identifier
   * @returns {Promise<void>}
   */
  getLastDraft: async () => {
    return new Promise((resolve) => {
      setTimeout(() => {
        try {
          const lastId = localStorage.getItem(LAST_DRAFT_KEY)
          if (!lastId) return resolve(null)
          const drafts = getDrafts()
          const draft = drafts.find((d) => d.id === lastId && !isDraftExpired(d))
          resolve(draft || null)
        } catch {
          resolve(null)
        }
      }, 50)
    })
  },

  clearLastDraft: () => {
    try { localStorage.removeItem(LAST_DRAFT_KEY) } catch {}
  },

  loadForReapplication: async (loanId) => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
    const API_ROOT = API_BASE_URL ? `${API_BASE_URL}/api` : ''
    const USE_BACKEND = !!API_BASE_URL
    if (!USE_BACKEND || !loanId) return null
    try {
      const session = JSON.parse(localStorage.getItem('carecova_customer_session') || '{}')
      const token = session?.accessToken
      const headers = {}
      if (token) headers['Authorization'] = `Bearer ${token}`
      const res = await fetch(`${API_ROOT}/loan-applications/${loanId}`, { headers })
      if (!res.ok) return null
      const loan = await res.json()
      // Map loan fields back to Apply.jsx formData shape; exclude status/decisions/documents
      return {
        fullName: loan.fullName || loan.patientName || '',
        phone: loan.phone || loan.applicantPhone || '',
        email: loan.email || loan.applicantEmail || '',
        state: loan.state || '',
        lga: loan.lga || '',
        city: loan.city || '',
        homeAddress: loan.homeAddress || '',
        landmark: loan.landmark || '',
        gpsLat: loan.gpsLat || '',
        gpsLng: loan.gpsLng || '',
        dateOfBirth: loan.dateOfBirth || '',
        gender: loan.gender || '',
        bvn: loan.bvn || loan.applicantBvn || '',
        nin: loan.nin || '',
        hospitalName: loan.hospitalName || '',
        hospitalAddress: loan.hospitalAddress || '',
        hospitalPhone: loan.hospitalPhone || '',
        hospitalEmail: loan.hospitalEmail || '',
        treatmentCategory: loan.treatmentCategory || '',
        procedureOrService: loan.procedureOrService || '',
        healthDescription: loan.healthDescription || '',
        urgency: loan.urgency || '',
        employmentSector: loan.employmentSector || loan.employmentType || '',
        employerName: loan.employerName || '',
        jobTitle: loan.jobTitle || '',
        employmentDuration: loan.employmentDuration || '',
        monthlyIncome: loan.monthlyIncome || '',
        monthlyExpenses: loan.monthlyExpenses || '',
        requestedAmount: loan.requestedAmount || loan.estimatedCost || '',
        preferredTenor: loan.preferredTenor || loan.preferredDuration || '',
        preferredDuration: loan.preferredDuration || loan.preferredTenor || '',
        repaymentMethod: loan.repaymentMethod || '',
        hasActiveLoans: loan.hasActiveLoans || false,
        activeLoansMonthlyRepayment: loan.activeLoansMonthlyRepayment || '',
        guarantorName: loan.guarantorName || '',
        guarantorPhone: loan.guarantorPhone || '',
        guarantorEmail: loan.guarantorEmail || '',
        guarantorBvn: loan.guarantorBvn || '',
        guarantorRelationship: loan.guarantorRelationship || '',
        guarantorEmploymentSector: loan.guarantorEmploymentSector || '',
        guarantorEmployerName: loan.guarantorEmployerName || '',
        guarantorMonthlyIncome: loan.guarantorMonthlyIncome || '',
        coBorrowers: Array.isArray(loan.coBorrowers) ? loan.coBorrowers : [],
        // Carry social media if present
        socialLinkedin: loan.socialLinkedin || '',
        socialInstagram: loan.socialInstagram || '',
        socialFacebook: loan.socialFacebook || '',
        socialTwitter: loan.socialTwitter || '',
        // Link to original
        previousApplicationId: loanId,
      }
    } catch {
      return null
    }
  },

  autoSaveDraft: async (formData, currentStep, userId) => {
    if (!userId) return

    try {
      await applicationService.saveDraft({
        userId,
        step: currentStep,
        data: formData,
      })
    } catch (error) {
      console.error('Auto-save failed:', error)
    }
  },
}
