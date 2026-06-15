import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { validatePhoneNumberOrEmpty } from '../utils/phoneNumberValidator'
import './ProfilePage.css'

const createProfileForm = (profile) => ({
  nom: profile?.nom || '',
  email: profile?.email || '',
  currentPassword: '',
  newPassword: '',
  confirmNewPassword: '',
  telephone: profile?.telephone || '',
  cin: profile?.cin || ''
})

const formatDate = (value) => {
  if (!value) {
    return '-'
  }

  const parsedDate = new Date(value)
  if (Number.isNaN(parsedDate.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('fr-FR').format(parsedDate)
}

const formatDateTime = (value) => {
  if (!value) {
    return '-'
  }

  const parsedDate = new Date(value)
  if (Number.isNaN(parsedDate.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(parsedDate)
}

const formatRelativeTime = (value) => {
  if (!value) {
    return '-'
  }

  const parsedDate = new Date(value)
  if (Number.isNaN(parsedDate.getTime())) {
    return '-'
  }

  const diffInMinutes = Math.max(1, Math.floor((Date.now() - parsedDate.getTime()) / 60000))

  if (diffInMinutes < 60) {
    return `${diffInMinutes} min`
  }

  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) {
    return `${diffInHours} h`
  }

  const diffInDays = Math.floor(diffInHours / 24)
  return `${diffInDays} j`
}

const getAvatarLabel = (nom, email) => {
  const source = (nom || email || 'U').trim()

  if (!source) {
    return 'U'
  }

  const words = source
    .replace(/@.*/, '')
    .split(/\s+/)
    .filter(Boolean)

  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase()
  }

  return source.slice(0, 2).toUpperCase()
}

const getAvatarColor = (seed) => {
  const colors = ['#f28b82', '#fbbc04', '#34a853', '#4a90e2', '#9c88ff', '#ff7f50', '#00b8bd']
  const normalizedSeed = String(seed || 'default')

  let hash = 0
  for (let index = 0; index < normalizedSeed.length; index += 1) {
    hash = normalizedSeed.charCodeAt(index) + ((hash << 5) - hash)
  }

  return colors[Math.abs(hash) % colors.length]
}

const getContractStatusClass = (status) => (status === 'ACTIF' ? 'history-status-open' : 'history-status-closed')

const getClaimReference = (sinistre, index) => {
  const rawId = String(sinistre?.id || '').trim()
  if (rawId) {
    const cleaned = rawId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
    const suffix = cleaned.slice(-8) || String(index + 1).padStart(4, '0')
    return `SIN-${suffix}`
  }

  const rawContract = String(sinistre?.numeroContrat || '').trim()
  if (rawContract) {
    const cleaned = rawContract.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
    return `SIN-${cleaned}`
  }

  return `SIN-${String(index + 1).padStart(4, '0')}`
}

const getClaimStatusMeta = (status, t) => {
  const normalized = String(status || '').trim().toUpperCase()
  const closedStatuses = ['APPROVED', 'REJECTED', 'CLOTURE', 'CLOTURÉ', 'CLOSED']

  if (closedStatuses.includes(normalized)) {
    return {
      className: 'history-status-closed',
      label: t('profile.claims.closed')
    }
  }

  return {
    className: 'history-status-open',
    label: t('profile.claims.ongoing')
  }
}

export default function ProfilePage() {
  const { t } = useTranslation()
  const [profile, setProfile] = useState(null)
  const [sinistresHistory, setSinistresHistory] = useState([])
  const [selectedClaim, setSelectedClaim] = useState(null)
  const [profileForm, setProfileForm] = useState(createProfileForm())
  const [isLoading, setIsLoading] = useState(true)
  const [isSinistresLoading, setIsSinistresLoading] = useState(false)
  const [error, setError] = useState('')
  const [accountError, setAccountError] = useState('')
  const [accountSuccess, setAccountSuccess] = useState('')
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isSavingProfile, setIsSavingProfile] = useState(false)

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    }
  }

  const applyProfileData = (data) => {
    setProfile(data)
    setProfileForm(createProfileForm(data))

    if (data?.nom) {
      localStorage.setItem('userDisplayName', data.nom)
    }

    if (data?.email) {
      localStorage.setItem('userEmail', data.email)
    }
  }

  const loadProfile = async () => {
    const response = await fetch('/api/utilisateurs/me', {
      headers: getAuthHeaders()
    })

    if (!response.ok) {
      throw new Error(t('profile.feedback.error'))
    }

    const data = await response.json()
    applyProfileData(data)
    return data
  }

  const loadSinistresHistory = async () => {
    setIsSinistresLoading(true)
    try {
      const response = await fetch('/api/sinistres/me', {
        headers: getAuthHeaders()
      })

      if (!response.ok) {
        throw new Error('Impossible de charger l historique des sinistres.')
      }

      const data = await response.json()
      setSinistresHistory(Array.isArray(data) ? data : [])
    } catch (historyError) {
      console.error('Erreur chargement historique sinistres:', historyError)
      setSinistresHistory([])
    } finally {
      setIsSinistresLoading(false)
    }
  }

  useEffect(() => {
    const token = localStorage.getItem('token')

    if (!token) {
      setError(t('auth.login.subtitle'))
      setIsLoading(false)
      return
    }

    const initializePage = async () => {
      try {
        await loadProfile()
        await loadSinistresHistory()
      } catch (fetchError) {
        setError(fetchError.message)
      } finally {
        setIsLoading(false)
      }
    }

    initializePage()
  }, [])

  const handleProfileChange = (event) => {
    const { name, value } = event.target
    setProfileForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleOpenEditModal = () => {
    setProfileForm(createProfileForm(profile))
    setAccountError('')
    setAccountSuccess('')
    setIsEditModalOpen(true)
  }

  const handleSubmitProfile = async (event) => {
    event.preventDefault()
    setAccountError('')
    setAccountSuccess('')


    if (!profileForm.nom.trim() || !profileForm.email.trim()) {
      setAccountError('Nom et email sont obligatoires.')
      return
    }

    const currentTelephone = String(profile?.telephone ?? '').trim()
    const requestedTelephone = String(profileForm.telephone ?? '').trim()
    const isTelephoneChanged = requestedTelephone !== currentTelephone

    let nextTelephoneValue = profile?.telephone ?? null
    if (isTelephoneChanged) {
      const phoneCheck = validatePhoneNumberOrEmpty(profileForm.telephone)
      if (!phoneCheck.isValid) {
        setAccountError(phoneCheck.error)
        return
      }
      nextTelephoneValue = phoneCheck.value
    }

    // Correction: déclaration des variables de changement
    const isNomChanged = profileForm.nom.trim() !== String(profile?.nom || '').trim()
    const isEmailChanged = profileForm.email.trim().toLowerCase() !== String(profile?.email || '').trim().toLowerCase()

    const hasNewPassword = profileForm.newPassword.trim().length > 0
    const hasConfirmNewPassword = profileForm.confirmNewPassword.trim().length > 0
    const hasPasswordChange = hasNewPassword || hasConfirmNewPassword

    if (hasPasswordChange) {
      if (!hasNewPassword) {
        setAccountError(t('profile.feedback.newPasswordRequired'))
        return
      }

      if (!hasConfirmNewPassword) {
        setAccountError(t('profile.feedback.confirmPasswordRequired'))
        return
      }

      if (profileForm.newPassword !== profileForm.confirmNewPassword) {
        setAccountError(t('profile.feedback.passwordMismatch'))
        return
      }
    }

    const isCinChanged = profileForm.cin.trim() !== String(profile?.cin || '').trim()
    const hasProfileChanges = isNomChanged || isEmailChanged || isTelephoneChanged || isCinChanged

    if (!hasProfileChanges && !hasPasswordChange) {
      setAccountError("Aucune modification détectée. Pour mettre à jour votre profil, changez au moins un champ (nom, email, téléphone, CIN ou mot de passe).")
      return
    }

    // Exiger le mot de passe uniquement si l'email ou le mot de passe change
    if ((isEmailChanged || hasPasswordChange) && !profileForm.currentPassword.trim()) {
      setAccountError(t('profile.feedback.currentPasswordRequired'))
      return
    }

    setIsSavingProfile(true)

    try {
      const previousEmail = String(profile?.email || '').trim().toLowerCase()
      const payload = {
        nom: profileForm.nom,
        email: profileForm.email,
        telephone: nextTelephoneValue,
        cin: profileForm.cin,
        currentPassword: profileForm.currentPassword,
        newPassword: profileForm.newPassword,
        confirmNewPassword: profileForm.confirmNewPassword
      }
      const response = await fetch('/api/utilisateurs/me', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.message || 'Impossible de mettre a jour le profil.')
      }

      // Log pour debug
      console.log('Réponse modification profil:', data)

      applyProfileData(data)
      setIsEditModalOpen(false)

      const updatedEmail = String(data?.email || '').trim().toLowerCase()
      if (previousEmail && updatedEmail && previousEmail !== updatedEmail) {
        setAccountSuccess('Profil mis a jour. Reconnectez-vous avec votre nouvelle adresse email.')
        localStorage.removeItem('token')
        localStorage.removeItem('userEmail')
        localStorage.removeItem('userDisplayName')
        localStorage.removeItem('userRole')
        window.setTimeout(() => {
          window.location.href = '/se-connecter'
        }, 1400)
        return
      }

      setAccountSuccess(t('profile.feedback.success'))
      // Affiche un message même si aucune donnée n'a changé
      if (!data || Object.keys(data).length === 0) {
        setAccountSuccess('Modification envoyée. Si aucune donnée ne change, vérifiez la validité du CIN ou contactez le support.')
      }
    } catch (submitError) {
      setAccountError(submitError.message || t('profile.feedback.error'))
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleDownloadFichier = (fichier, numeroContrat) => {
    if (!fichier) return;
    try {
      const byteCharacters = atob(fichier);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `contrat_${numeroContrat || 'doc'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Erreur téléchargement', e);
      alert('Erreur lors du téléchargement du fichier.');
    }
  };

  // Download claim documents (pieceJointesDataUrls)
  const handleDownloadClaimDocument = (dataUrl, fileName, fileType = 'application/pdf') => {
    if (!dataUrl) return;
    try {
      const byteCharacters = atob(dataUrl.split(',')[1] || dataUrl);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: fileType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || 'document';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Erreur téléchargement document sinistre', e);
      alert('Erreur lors du téléchargement du document.');
    }
  };

  // Download claim images (imageJointesDataUrls)
  const handleDownloadClaimImage = (dataUrl, fileName) => {
    if (!dataUrl) return;
    try {
      const byteCharacters = atob(dataUrl.split(',')[1] || dataUrl);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'image/jpeg' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || 'image.jpg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Erreur téléchargement image sinistre', e);
      alert('Erreur lors du téléchargement de l\'image.');
    }
  };

  const contrats = profile?.contrats || []
  const nombreContrats = profile?.nombreContrats ?? contrats.length
  const isVerified = String(profile?.statutCompte || '').toUpperCase() === 'VERIFIE'
  const telephoneLabel = String(profile?.telephone || '').trim() || t('common.notProvided')
  const cinLabel = String(profile?.cin || '').trim() || t('common.notProvided')

  const memberSinceLabel = useMemo(() => {
    const source = profile?.createdAt || profile?.dateCreation || profile?.createdDate
    const date = source ? new Date(source) : new Date()
    if (Number.isNaN(date.getTime())) {
      return 'Non renseigne'
    }
    return new Intl.DateTimeFormat('fr-FR', { month: 'short', year: 'numeric' }).format(date)
  }, [profile?.createdAt, profile?.dateCreation, profile?.createdDate])

  const personalInfoItems = [
    { key: 'nom', label: t('auth.register.nom'), value: profile?.nom || '-' },
    { key: 'email', label: t('profile.email'), value: profile?.email || '-' },
    { key: 'telephone', label: t('profile.phone'), value: telephoneLabel },
    { key: 'cin', label: t('profile.cin'), value: cinLabel }
  ]

  // Helper: Format AI decision to user-readable label with color
  const formatDecision = (decision) => {
    if (!decision || decision === t('common.notProvided')) return null
    const map = {
      'AUTO_APPROVED': { label: 'Approuvé automatiquement', color: '#16a34a', bg: 'rgba(22, 163, 74, 0.1)' },
      'AUTO_REJECTED': { label: 'Rejeté automatiquement', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.1)' },
      'REJECTED': { label: 'Rejeté', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.1)' },
      'MANUAL_REVIEW': { label: 'En révision manuelle', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' },
      'PENDING': { label: 'En attente', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.1)' }
    }
    return map[decision] || { label: String(decision), color: '#6b7280', bg: 'rgba(107, 114, 128, 0.1)' }
  }

  // Helper: Extract IA JSON data from aiAnalysis string
  const extractAiJson = (raw) => {
    if (raw == null || typeof raw !== 'string') return null
    let cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim()
    const first = cleaned.indexOf('{')
    const last = cleaned.lastIndexOf('}')
    if (first >= 0 && last > first) cleaned = cleaned.slice(first, last + 1)
    try {
      return JSON.parse(cleaned)
    } catch {
      return null
    }
  }

  // Helper: Extract fields from JSON with fallback paths
  const getJsonField = (json, ...paths) => {
    if (!json) return null
    for (const path of paths) {
      const keys = path.split('.')
      let value = json
      for (const key of keys) {
        value = value?.[key]
        if (value === undefined || value === null) break
      }
      if (value !== undefined && value !== null) return value
    }
    return null
  }

  // Helper: Format confidence score
  const formatConfidenceScore = (json) => {
    if (!json) return null
    const v = getJsonField(json, 'globalConfidenceScore', 'claimStatus.globalConfidenceScore', 'confidenceScore', 'claimStatus.confidenceScore')
    if (v === null || v === undefined) return null
    const n = Number(v)
    if (Number.isNaN(n)) return null
    return n <= 1 ? Math.round(n * 100) : Math.round(n)
  }

  const claimHistoryItems = useMemo(() => {
    if (!Array.isArray(sinistresHistory)) {
      return []
    }

    return sinistresHistory.map((sinistre, index) => {
      const statusMeta = getClaimStatusMeta(sinistre?.statut, t)
      
      // Extract IA analysis JSON from aiAnalysis field
      const aiAnalysisJson = extractAiJson(sinistre?.aiAnalysis)
      const aiAnalysisText = String(sinistre?.aiAnalysis || '').trim() || t('common.notProvided')

      // SYNCHRONIZED: Use JSON fields with DB fallback
      const dbScoreConfiance = sinistre?.scoreConfiance || 0
      const confidencePercent = formatConfidenceScore(aiAnalysisJson) || (dbScoreConfiance > 0 ? dbScoreConfiance : null)
      const confidenceScore = confidencePercent !== null ? `${confidencePercent}%` : t('common.notProvided')
      
      const fraudRisk = getJsonField(aiAnalysisJson, 'fraudRiskLevel') 
        ? String(getJsonField(aiAnalysisJson, 'fraudRiskLevel'))
        : (sinistre?.fraudRiskLevel ? String(sinistre.fraudRiskLevel) : t('common.notProvided'))
      
      const indemnificationAmount = getJsonField(aiAnalysisJson, 'finalIndemnificationAmount') 
        || sinistre?.finalIndemnificationAmount
      const indemnificationCurrency = getJsonField(aiAnalysisJson, 'currency') 
        || sinistre?.currency 
        || 'TND'
      const indemnification = indemnificationAmount
        ? `${Math.round(indemnificationAmount).toLocaleString()} ${indemnificationCurrency}`
        : t('common.notProvided')
      
      const coverage = getJsonField(aiAnalysisJson, 'coveragePercentageApplied')
        || sinistre?.coveragePercentageApplied
      const coverageStr = coverage
        ? `${Math.round(coverage)}%`
        : t('common.notProvided')
      
      // SYNCHRONIZED: Use finalDecision from JSON as main source
      const finalDecision = getJsonField(aiAnalysisJson, 'finalDecision')
        ? String(getJsonField(aiAnalysisJson, 'finalDecision'))
        : (sinistre?.finalDecision ? String(sinistre.finalDecision) : t('common.notProvided'))
      
      const executiveSummary = getJsonField(aiAnalysisJson, 'executiveSummary')
        ? String(getJsonField(aiAnalysisJson, 'executiveSummary'))
        : (sinistre?.executiveSummary ? String(sinistre.executiveSummary) : t('common.notProvided'))
      
      const liability = getJsonField(aiAnalysisJson, 'liabilityConclusion')
        ? String(getJsonField(aiAnalysisJson, 'liabilityConclusion'))
        : t('common.notProvided')
      
      // Attachments
      const documents = Array.isArray(sinistre?.pieceJointesNoms) ? sinistre.pieceJointesNoms : []
      const documentDataUrls = Array.isArray(sinistre?.pieceJointesDataUrls) ? sinistre.pieceJointesDataUrls : []
      const images = Array.isArray(sinistre?.imageJointesNoms) ? sinistre.imageJointesNoms : []
      const imageDataUrls = Array.isArray(sinistre?.imageJointesDataUrls) ? sinistre.imageJointesDataUrls : []
      
      const attachmentsLabel = documents.length > 0 ? documents.join(', ') : t('common.notProvided')

      return {
        id: sinistre?.id || `${sinistre?.numeroContrat || 'sinistre'}-${index}`,
        reference: getClaimReference(sinistre, index),
        date: formatDate(sinistre?.dateIncident),
        type: String(sinistre?.typeSinistre || '').trim() || t('common.unknown'),
        statusLabel: statusMeta.label,
        statusClass: statusMeta.className,
        contractNumber: String(sinistre?.numeroContrat || '').trim() || t('common.notProvided'),
        location: String(sinistre?.lieuIncident || '').trim() || t('common.notProvided'),
        description: String(sinistre?.description || '').trim() || t('common.notProvided'),
        aiAnalysis: aiAnalysisText,
        aiAnalysisJson,
        confidenceScore,
        attachmentsLabel,
        // Synchronized IA fields from JSON (with DB fallback)
        globalConfidence: confidenceScore, // Affichage unique du score
        fraudRisk,
        indemnification,
        coverage: coverageStr,
        finalDecision,
        executiveSummary,
        liability,
        // Raw attachment data for download
        documents,
        documentDataUrls,
        images,
        imageDataUrls
      }
    })
  }, [sinistresHistory, t])

  return (
    <main className="profile-page">
      <section className="section container profile-modern-shell">
        {isLoading ? <p className="auth-switch">Chargement des informations...</p> : null}
        {error ? <p className="auth-switch">{error}</p> : null}

        {!isLoading && !error ? (
          <>
            <article className="profile-modern-hero">
              <div className="profile-modern-hero-bar" />
              <div className="profile-modern-hero-body">
                <div className="profile-modern-avatar-wrap">
                  <div
                    className="profile-modern-avatar"
                    style={{ backgroundColor: getAvatarColor(profile?.email || profile?.nom || 'profil') }}
                  >
                    <span>{getAvatarLabel(profile?.nom, profile?.email)}</span>
                    <span className="profile-modern-avatar-online" />
                  </div>
                </div>

                <div className="profile-modern-identity">
                  <h1>{profile?.nom || t('profile.title')}</h1>
                  <p>{profile?.email || '-'}</p>
                </div>

                <div className="profile-modern-actions">
                  <button type="button" className="nav-btn primary-btn" onClick={handleOpenEditModal}>{t('profile.edit')}</button>
                </div>
              </div>
            </article>

            {accountError ? <p className="profile-modern-feedback profile-modern-feedback-error">{accountError}</p> : null}
            {accountSuccess ? <p className="profile-modern-feedback profile-modern-feedback-success">{accountSuccess}</p> : null}

            <section className="profile-modern-stats">
              <article className="profile-modern-stat-card">
                <p className="profile-modern-stat-label">{t('profile.memberSince')}</p>
                <strong>{memberSinceLabel}</strong>
              </article>
              <article className="profile-modern-stat-card">
                <p className="profile-modern-stat-label">{t('profile.contracts.title')}</p>
                <strong>{nombreContrats}</strong>
              </article>
              <article className="profile-modern-stat-card">
                <p className="profile-modern-stat-label">{t('profile.status')}</p>
                <strong>{isVerified ? t('profile.verified') : t('profile.notVerified')}</strong>
              </article>
            </section>

            <section className="profile-modern-panels">
              <article className="profile-modern-panel profile-modern-panel-personal">
                <header className="profile-modern-panel-head">
                  <h2>{t('profile.personalInfo')}</h2>
                </header>

                <div className="profile-modern-rows profile-modern-rows-personal">
                  {personalInfoItems.map((item) => (
                    <article key={item.key} className="profile-modern-row profile-modern-row-personal">
                      <span className="profile-modern-row-label">{item.label}</span>
                      <strong>{item.value}</strong>
                    </article>
                  ))}
                </div>
              </article>

              <article className="profile-modern-panel">
                <header className="profile-modern-panel-head profile-modern-panel-head-split">
                  <h2>{t('profile.contracts.title')}</h2>
                  <span className="profile-modern-message-count">{nombreContrats}</span>
                </header>

                <div className="profile-contract-list profile-contract-list-compact">
                  {contrats.length === 0 ? <p className="auth-switch">{t('profile.contracts.none')}</p> : null}
                  {contrats.slice(0, 4).map((contrat, index) => (
                    <article
                      key={`${contrat.numeroContrat || 'contrat'}-${index}`}
                      className="profile-contract-item"
                    >
                      <p className="history-label">{t('profile.contracts.agency')}</p>
                      <p className="history-value">{contrat.nomAgence || '-'}</p>
                      <p className="history-label">{t('profile.contracts.number')}</p>
                      <p className="history-value">{contrat.numeroContrat || '-'}</p>
                      <p className="history-label">{t('profile.contracts.endDate')}</p>
                      <p className="history-value">{formatDate(contrat.dateFinContrat)}</p>
                      <p className="history-label">{t('profile.contracts.status')}</p>
                      <span className={`history-status ${getContractStatusClass(contrat.statut)}`}>
                        {contrat.statut || t('common.unknown')}
                      </span>
                      <p className="history-label">{t('profile.contracts.type')}</p>
                      <p className="history-value">{contrat.typeContrat || '-'}</p>
                      <p className="history-label">{t('profile.contracts.file')}</p>
                      <div className="history-value">
                        {contrat.fichier ? (
                          <button
                            type="button"
                            onClick={() => handleDownloadFichier(contrat.fichier, contrat.numeroContrat)}
                            className="nav-btn primary-btn"
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', marginTop: '0.2rem', display: 'inline-block' }}
                          >
                            {t('profile.contracts.download')}
                          </button>
                        ) : '-'}
                      </div>
                    </article>
                  ))}
                </div>
              </article>
            </section>

            <section className="profile-history-section profile-modern-history">
              <div className="profile-history-head">
                <h2>{t('profile.claims.title')}</h2>
              </div>

              <div className="profile-history-list">
                {isSinistresLoading ? <p className="auth-switch">{t('common.loading')}</p> : null}
                {!isSinistresLoading && claimHistoryItems.length === 0 ? (
                  <p className="auth-switch">{t('profile.claims.none')}</p>
                ) : null}

                {claimHistoryItems.map((sinistre) => (
                  <article key={sinistre.id} className="profile-history-item">
                    <div>
                      <p className="history-label">{t('profile.claims.reference')}</p>
                      <p className="history-value">{sinistre.reference}</p>
                    </div>
                    <div>
                      <p className="history-label">{t('profile.claims.date')}</p>
                      <p className="history-value">{sinistre.date}</p>
                    </div>
                    <div>
                      <p className="history-label">{t('profile.claims.type')}</p>
                      <p className="history-value">{sinistre.type}</p>
                    </div>
                    <div>
                      <p className="history-label">{t('profile.claims.status')}</p>
                      <span className={`history-status ${sinistre.statusClass}`}>{sinistre.statusLabel}</span>
                    </div>
                    <div className="profile-history-item-actions">
                      <button
                        type="button"
                        className="nav-btn secondary-btn profile-claim-detail-btn"
                        onClick={() => setSelectedClaim(sinistre)}
                      >
                        {t('profile.claims.details')}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              <p className="auth-switch">
                {t('profile.backHome')} <Link to="/">{t('nav.home')}</Link>
              </p>
            </section>
          </>
        ) : null}
      </section>

      {isEditModalOpen ? (
        <div className="admin-modal-overlay" onClick={() => setIsEditModalOpen(false)}>
          <div className="admin-modal-card admin-modal-card-violet profile-edit-modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3>{t('profile.modal.title')}</h3>
                <p>{t('profile.modal.subtitle')}</p>
              </div>
              <button type="button" className="admin-modal-close" onClick={() => setIsEditModalOpen(false)}>X</button>
            </div>

            <form className="admin-modal-body admin-modal-form-grid" onSubmit={handleSubmitProfile}>
              <label>
                {t('auth.register.nom')}
                <input name="nom" value={profileForm.nom} onChange={handleProfileChange} required />
              </label>
              <label>
                {t('auth.register.email')}
                <input name="email" type="email" value={profileForm.email} onChange={handleProfileChange} required />
              </label>
              <label>
                {t('profile.modal.currentPassword')}
                <input
                  name="currentPassword"
                  type="password"
                  value={profileForm.currentPassword}
                  onChange={handleProfileChange}
                  placeholder={t('profile.modal.currentPasswordHint')}
                />
              </label>
              <label>
                {t('profile.modal.newPassword')}
                <input
                  name="newPassword"
                  type="password"
                  value={profileForm.newPassword}
                  onChange={handleProfileChange}
                  placeholder={t('profile.modal.passwordHint')}
                />
              </label>
              <label>
                {t('profile.modal.confirmNewPassword')}
                <input
                  name="confirmNewPassword"
                  type="password"
                  value={profileForm.confirmNewPassword}
                  onChange={handleProfileChange}
                  placeholder={t('profile.modal.confirmPasswordHint')}
                />
              </label>
              <label>
                {t('profile.phone')}
                <input name="telephone" value={profileForm.telephone} onChange={handleProfileChange} inputMode="tel" />
              </label>
              <label>
                {t('profile.cin')}
                <input name="cin" value={profileForm.cin} onChange={handleProfileChange} />
              </label>

              {accountError ? <p className="profile-modern-feedback profile-modern-feedback-error profile-modal-feedback">{accountError}</p> : null}

              <div className="admin-modal-actions">
                <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setIsEditModalOpen(false)}>
                  {t('profile.modal.cancel')}
                </button>
                <button type="submit" className="admin-modal-btn admin-modal-btn-primary" disabled={isSavingProfile}>
                  {isSavingProfile ? t('profile.modal.saving') : t('profile.modal.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {selectedClaim ? (
        <div className="admin-modal-overlay" onClick={() => setSelectedClaim(null)}>
          <div className="admin-modal-card admin-modal-card-blue profile-claim-details-modal profile-claim-details-modal-extended" onClick={(event) => event.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3>{t('profile.claims.detailsTitle')}</h3>
                <p>{selectedClaim.reference}</p>
              </div>
              <button type="button" className="admin-modal-close" onClick={() => setSelectedClaim(null)}>X</button>
            </div>

            <div className="admin-modal-body profile-claim-details-body profile-claim-details-body-extended">
              {/* Top info bar with summary */}
              <div className="profile-claim-header-summary">
                <div className="profile-claim-summary-item">
                  <span className="profile-claim-summary-label">{t('profile.claims.date')}</span>
                  <strong>{selectedClaim.date}</strong>
                </div>
                <div className="profile-claim-summary-item">
                  <span className="profile-claim-summary-label">{t('profile.claims.type')}</span>
                  <strong>{selectedClaim.type}</strong>
                </div>
                <div className="profile-claim-summary-item">
                  <span className="profile-claim-summary-label">{t('profile.claims.status')}</span>
                  {/* Status synchronized with AI decision */}
                  <span className={`history-status ${selectedClaim.statusClass}`}>
                    {selectedClaim.finalDecision && selectedClaim.finalDecision !== t('common.notProvided') 
                      ? formatDecision(selectedClaim.finalDecision)?.label || selectedClaim.statusLabel
                      : selectedClaim.statusLabel
                    }
                  </span>
                </div>
              </div>

              {/* Decision Badge - Synchronized with AI decision */}
              {selectedClaim.finalDecision && selectedClaim.finalDecision !== t('common.notProvided') && formatDecision(selectedClaim.finalDecision) && (() => {
                const decisionMeta = formatDecision(selectedClaim.finalDecision)
                return (
                  <div className="profile-claim-decision-badge" style={{ borderLeft: `4px solid ${decisionMeta.color}`, background: decisionMeta.bg }}>
                    <strong style={{ color: decisionMeta.color }}>{decisionMeta.label}</strong>
                  </div>
                )
              })()}

              {/* AI Analysis Info */}
              {selectedClaim.finalDecision && selectedClaim.finalDecision !== t('common.notProvided') && (
                <div style={{ 
                  padding: '0.8rem 1rem', 
                  background: 'rgba(99, 102, 241, 0.08)', 
                  border: '1px solid rgba(99, 102, 241, 0.2)',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  color: '#3730a3'
                }}>
                  <strong>Décision IA:</strong> {selectedClaim.finalDecision}
                </div>
              )}

              {/* Executive Summary */}
              {selectedClaim.executiveSummary && selectedClaim.executiveSummary !== t('common.notProvided') && (
                <article className="profile-claim-section profile-claim-section-summary">
                  <h4>{t('profile.claims.summary') || 'Synthèse'}</h4>
                  <p>{selectedClaim.executiveSummary}</p>
                </article>
              )}

              {/* Key Metrics Grid (Agences-style cards) */}
              <div className="profile-claim-metrics-grid">
                <article className="profile-claim-metric-card">
                  <p className="profile-claim-metric-label">Confiance Globale</p>
                  <strong className="profile-claim-metric-value">{selectedClaim.globalConfidence}</strong>
                </article>
                <article className="profile-claim-metric-card">
                  <p className="profile-claim-metric-label">Risque Fraude</p>
                  <strong className="profile-claim-metric-value">{selectedClaim.fraudRisk}</strong>
                </article>
                <article className="profile-claim-metric-card">
                  <p className="profile-claim-metric-label">Couverture</p>
                  <strong className="profile-claim-metric-value">{selectedClaim.coverage}</strong>
                </article>
                <article className="profile-claim-metric-card">
                  <p className="profile-claim-metric-label">Indemnisation</p>
                  <strong className="profile-claim-metric-value">{selectedClaim.indemnification}</strong>
                </article>
              </div>

              {/* Details Grid */}
              <div className="profile-claim-details-grid profile-claim-details-grid-extended">
                <article className="profile-claim-detail-item">
                  <p className="profile-claim-detail-label">{t('profile.claims.contractNumber')}</p>
                  <p className="profile-claim-detail-value">{selectedClaim.contractNumber}</p>
                </article>
                <article className="profile-claim-detail-item">
                  <p className="profile-claim-detail-label">{t('profile.claims.location')}</p>
                  <p className="profile-claim-detail-value">{selectedClaim.location}</p>
                </article>
                {selectedClaim.liability && selectedClaim.liability !== t('common.notProvided') && (
                  <article className="profile-claim-detail-item">
                    <p className="profile-claim-detail-label">Responsabilité</p>
                    <p className="profile-claim-detail-value">{selectedClaim.liability}</p>
                  </article>
                )}
                <article className="profile-claim-detail-item profile-claim-detail-item-wide">
                  <p className="profile-claim-detail-label">{t('profile.claims.description')}</p>
                  <p className="profile-claim-detail-value profile-claim-detail-value-multiline">{selectedClaim.description}</p>
                </article>
                
                {/* Documents Section with Download Buttons */}
                {selectedClaim.documents && selectedClaim.documents.length > 0 && (
                  <article className="profile-claim-detail-item profile-claim-detail-item-wide">
                    <p className="profile-claim-detail-label">Documents Joints</p>
                    <div className="profile-claim-attachments-list">
                      {selectedClaim.documents.map((docName, idx) => (
                        <div key={`doc-${idx}`} className="profile-claim-attachment-item">
                          <span className="profile-claim-attachment-name">{docName}</span>
                          <button
                            type="button"
                            className="profile-claim-download-btn"
                            onClick={() => handleDownloadClaimDocument(selectedClaim.documentDataUrls[idx], docName, 'application/pdf')}
                            title={`Télécharger ${docName}`}
                          >
                            ⬇ Télécharger
                          </button>
                        </div>
                      ))}
                    </div>
                  </article>
                )}
                
                {/* Images Section with Download Buttons */}
                {selectedClaim.images && selectedClaim.images.length > 0 && (
                  <article className="profile-claim-detail-item profile-claim-detail-item-wide">
                    <p className="profile-claim-detail-label">Images Jointes</p>
                    <div className="profile-claim-attachments-list">
                      {selectedClaim.images.map((imgName, idx) => (
                        <div key={`img-${idx}`} className="profile-claim-attachment-item">
                          <span className="profile-claim-attachment-name">{imgName}</span>
                          <button
                            type="button"
                            className="profile-claim-download-btn profile-claim-download-btn-image"
                            onClick={() => handleDownloadClaimImage(selectedClaim.imageDataUrls[idx], imgName)}
                            title={`Télécharger ${imgName}`}
                          >
                            ⬇ Télécharger
                          </button>
                        </div>
                      ))}
                    </div>
                  </article>
                )}
                
                {selectedClaim.attachmentsLabel && selectedClaim.attachmentsLabel !== t('common.notProvided') && (
                  <article className="profile-claim-detail-item profile-claim-detail-item-wide">
                    <p className="profile-claim-detail-label">{t('profile.claims.attachments')}</p>
                    <p className="profile-claim-detail-value profile-claim-detail-value-multiline">{selectedClaim.attachmentsLabel}</p>
                  </article>
                )}
                {/* AI Analysis Section */}
                {selectedClaim.aiAnalysis && selectedClaim.aiAnalysis !== t('common.notProvided') && (
                  <article className="profile-claim-detail-item profile-claim-detail-item-wide profile-claim-ai-container">
                    <div className="profile-claim-ai-header">
                      <span className="profile-claim-ai-icon">✨</span>
                      <p className="profile-claim-detail-label profile-claim-ai-title">Analyse IA Détaillée</p>
                    </div>
                    
                    {selectedClaim.aiAnalysisJson ? (
                      <div className="profile-claim-ai-structured">
                        {/* Message à l'assuré (insuredNotification) */}
                        {selectedClaim.aiAnalysisJson.insuredNotification ? (
                          <div className="profile-claim-ai-section profile-claim-ai-section-message">
                            {selectedClaim.aiAnalysisJson.insuredNotification.subject && (
                              <h5 className="profile-claim-ai-section-title">
                                📬 {selectedClaim.aiAnalysisJson.insuredNotification.subject}
                              </h5>
                            )}
                            {selectedClaim.aiAnalysisJson.insuredNotification.body ? (
                              <div className="profile-claim-ai-section-text">
                                {selectedClaim.aiAnalysisJson.insuredNotification.body.split('\n').map((line, i) => (
                                  <span key={i}>
                                    {line}
                                    <br />
                                  </span>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        ) : (
                          /* Fallback vers les autres champs si insuredNotification n'existe pas */
                          <>
                            {/* Dommages / Observations */}
                            {(selectedClaim.aiAnalysisJson.damageAnalysis || selectedClaim.aiAnalysisJson.damages) && (
                              <div className="profile-claim-ai-section">
                                <h5 className="profile-claim-ai-section-title">🔍 Observations & Dommages</h5>
                                <p className="profile-claim-ai-section-text">
                                  {typeof selectedClaim.aiAnalysisJson.damageAnalysis === 'string' 
                                    ? selectedClaim.aiAnalysisJson.damageAnalysis 
                                    : typeof selectedClaim.aiAnalysisJson.damages === 'string'
                                      ? selectedClaim.aiAnalysisJson.damages
                                      : 'Des dommages ont été constatés et sont en cours d\'évaluation.'}
                                </p>
                              </div>
                            )}

                            {/* Anomalies / Risques */}
                            {(selectedClaim.aiAnalysisJson.anomaliesDetected || selectedClaim.aiAnalysisJson.fraudRiskIndicators || selectedClaim.aiAnalysisJson.redFlags) && (
                              <div className="profile-claim-ai-section profile-claim-ai-section-warning">
                                <h5 className="profile-claim-ai-section-title">⚠️ Indicateurs & Anomalies</h5>
                                {Array.isArray(selectedClaim.aiAnalysisJson.anomaliesDetected || selectedClaim.aiAnalysisJson.fraudRiskIndicators || selectedClaim.aiAnalysisJson.redFlags) ? (
                                  <ul className="profile-claim-ai-list">
                                    {(selectedClaim.aiAnalysisJson.anomaliesDetected || selectedClaim.aiAnalysisJson.fraudRiskIndicators || selectedClaim.aiAnalysisJson.redFlags).map((item, i) => (
                                      <li key={i}>{item}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="profile-claim-ai-section-text">
                                    {String(selectedClaim.aiAnalysisJson.anomaliesDetected || selectedClaim.aiAnalysisJson.fraudRiskIndicators || selectedClaim.aiAnalysisJson.redFlags)}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Recommandations / Actions */}
                            {(selectedClaim.aiAnalysisJson.recommendedActions || selectedClaim.aiAnalysisJson.nextSteps) && (
                              <div className="profile-claim-ai-section profile-claim-ai-section-success">
                                <h5 className="profile-claim-ai-section-title">✅ Recommandations</h5>
                                {Array.isArray(selectedClaim.aiAnalysisJson.recommendedActions || selectedClaim.aiAnalysisJson.nextSteps) ? (
                                  <ul className="profile-claim-ai-list">
                                    {(selectedClaim.aiAnalysisJson.recommendedActions || selectedClaim.aiAnalysisJson.nextSteps).map((item, i) => (
                                      <li key={i}>{item}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="profile-claim-ai-section-text">
                                    {String(selectedClaim.aiAnalysisJson.recommendedActions || selectedClaim.aiAnalysisJson.nextSteps)}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Fallback si aucune clé connue n'est présente */}
                            {!(selectedClaim.aiAnalysisJson.damageAnalysis || selectedClaim.aiAnalysisJson.damages || selectedClaim.aiAnalysisJson.anomaliesDetected || selectedClaim.aiAnalysisJson.fraudRiskIndicators || selectedClaim.aiAnalysisJson.redFlags || selectedClaim.aiAnalysisJson.recommendedActions || selectedClaim.aiAnalysisJson.nextSteps) && (
                              <div className="profile-claim-ai-fallback">
                                <p className="profile-claim-ai-section-text">
                                  Votre dossier est en cours d'analyse automatique. Les résultats détaillés vous seront communiqués prochainement.
                                </p>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="profile-claim-ai-fallback">
                        <p className="profile-claim-ai-section-text">
                          Votre dossier est en cours d'analyse automatique. Les résultats détaillés vous seront communiqués prochainement.
                        </p>
                      </div>
                    )}
                  </article>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  )
}
