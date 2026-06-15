import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import ReactMarkdown from 'react-markdown'
import { useTranslation } from 'react-i18next'
import { matchContractToSinistreType, normalizeTypeCode, getDeclarationRoute, getSinistreDisplayLabel, normalizeSinistreTypes } from '../utils/sinistreTypeMeta'
import assurgoLogo from '../assets/assurgo-logo_Version2.svg'
import './DeclarationSinistrePage.css'

/** En dev, requêtes via le proxy Vite (`/api` → 8080) : même origine, multipart fiable */
const API_BASE = import.meta.env.DEV ? '' : 'http://localhost:8080'
const DEFAULT_VISION_MODEL = 'LLAMA_3_2_11B_VISION'

const HERO_IMAGE_URL = 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?auto=format&fit=crop&w=1600&q=80'

const DEFAULT_TYPE_OPTIONS = [
  { code: 'AUTO', label: 'Accident automobile', labelEn: 'Car accident' },
  { code: 'HABITATION', label: 'Sinistre habitation', labelEn: 'Home claim' },
  { code: 'VOYAGE', label: 'Sinistre voyage', labelEn: 'Travel claim' },
  { code: 'PREVOYANCE', label: 'Sinistre prevoyance', labelEn: 'Life claim' }
]

const DEFAULT_TYPE_CODES = DEFAULT_TYPE_OPTIONS.map((item) => item.code)

const createInitialForm = (typeSinistre = 'AUTO') => ({
  typeSinistre,
  dateIncident: '',
  lieuIncident: '',
  description: '',
  numeroContrat: ''
})

const getTodayString = () => new Date().toISOString().split('T')[0]

const getTypeLabel = (code, typeOptions, language = 'fr') => {
  const foundType = (typeOptions || []).find((item) => item.code === code)
  return foundType ? getSinistreDisplayLabel(foundType, language) : code
}

// ── Helpers to parse AI JSON response ────────────────────────────
const parseDecision = (decision) => {
  const map = {
    AUTO_APPROVED: { label: 'Approuvé automatiquement', color: '#22c55e' },
    AUTO_REJECTED: { label: 'Rejeté automatiquement', color: '#ef4444' },
    MANUAL_REVIEW: { label: 'En révision manuelle', color: '#f59e0b' }
  }
  return map[decision] || { label: decision || 'En cours d\'analyse', color: '#6366f1' }
}

const parseFraudRisk = (risk) => {
  const map = { NONE: '✅ Aucun', LOW: '🟡 Faible', MEDIUM: '🟠 Moyen', HIGH: '🔴 Élevé' }
  return map[risk] || risk || 'N/A'
}

/** Extrait le premier objet JSON valide de la réponse IA (markdown, texte autour, etc.) */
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

const formatGlobalConfidence = (parsed) => {
  // Chercher globalConfidenceScore à la racine ou dans claimStatus
  const v = parsed?.globalConfidenceScore ?? parsed?.claimStatus?.globalConfidenceScore ?? parsed?.confidenceScore ?? parsed?.claimStatus?.confidenceScore
  if (v === undefined || v === null || Number.isNaN(Number(v))) return 'Non communiquée'
  const n = Number(v)
  if (n <= 0 && parsed?.finalDecision === 'MANUAL_REVIEW') return 'En attente d\'analyse complète'
  const pct = n <= 1 ? Math.round(n * 100) : Math.round(n)
  return `${pct}%`
}

const formatCoverage = (parsed) => {
  const v = parsed?.coveragePercentageApplied
  if (v === undefined || v === null || Number.isNaN(Number(v))) {
    return parsed?.finalDecision === 'MANUAL_REVIEW' ? 'À préciser après examen' : null
  }
  const n = Number(v)
  if (n <= 0) return parsed?.finalDecision === 'MANUAL_REVIEW' ? 'À préciser après examen' : '0%'
  return `${n <= 1 ? Math.round(n * 100) : Math.round(n)}%`
}

const formatConfidencePercent = (parsed) => {
  const v = parsed?.globalConfidenceScore ?? parsed?.claimStatus?.globalConfidenceScore ?? parsed?.confidenceScore ?? parsed?.claimStatus?.confidenceScore
  if (v === undefined || v === null || v === '') return null
  const n = Number(v)
  if (Number.isNaN(n)) return null
  return n <= 1 ? Math.round(n * 100) : Math.round(n)
}

/** Carte pour afficher la réponse brute des endpoints analyze-claim / analyze-image */
function PreAnalysisCard({ title, subtitle, response }) {
  if (!response || response.content == null || response.content === '') return null
  const parsed = extractAiJson(response.content)
  const ok = response.success !== false
  /** Réponse « image » : souvent markdown + JSON en fin — on privilégie le rendu markdown */
  const looksLikeImageMarkdown = /\*\*[^*]+\*\*/.test(response.content)
  const showJsonOnly = parsed && !looksLikeImageMarkdown

  return (
    <div className="pre-analysis-card">
      <div className="pre-analysis-card-head">
        <h4>{title}</h4>
        <div>
          {response.modelUsed && (
            <span className="pre-analysis-chip" title={response.modelUsed} style={{ marginRight: '5px' }}>
              {response.modelUsed}
            </span>
          )}
          <span className={ok ? 'pre-analysis-chip pre-analysis-chip-ok' : 'pre-analysis-chip pre-analysis-chip-err'}>
            {ok ? 'Succès' : 'Échec'}
          </span>
        </div>
      </div>
      {subtitle && (
        <p className="text-muted" style={{ margin: '0 0 0.75rem', fontSize: '0.88rem' }}>{subtitle}</p>
      )}
      {showJsonOnly ? (
        <pre className="pre-analysis-json-preview" style={{ fontSize: '0.8rem', whiteSpace: 'pre-wrap', background: 'rgba(0,0,0,0.03)', padding: '0.5rem', borderRadius: '8px' }}>
          {JSON.stringify(parsed, null, 2)}
        </pre>
      ) : (
        <div className="pre-analysis-md" style={{ fontSize: '0.9rem', lineHeight: '1.5' }}>
          <ReactMarkdown>{response.content}</ReactMarkdown>
        </div>
      )}
    </div>
  )
}

export default function DeclarationSinistrePage() {
  const { i18n } = useTranslation()
  const language = String(i18n.resolvedLanguage || i18n.language || 'fr').toLowerCase().startsWith('en') ? 'en' : 'fr'
  const isEn = language === 'en'
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const selectedTypeFromUrl = useMemo(() => {
    const type = (searchParams.get('type') || '').toUpperCase()
    return DEFAULT_TYPE_CODES.includes(type) ? type : 'AUTO'
  }, [searchParams])

  const [typeOptions, setTypeOptions] = useState(DEFAULT_TYPE_OPTIONS)
  const allowedTypeCodes = useMemo(() => typeOptions.map((item) => item.code), [typeOptions])

  const [form, setForm] = useState(() => createInitialForm(selectedTypeFromUrl))
  const [photos, setPhotos] = useState([])
  const [documents, setDocuments] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState('') // message shown during loading
  const [aiResult, setAiResult] = useState(null)     // parsed AI response
  const [savedSinistre, setSavedSinistre] = useState(null) // DB save result
  const [error, setError] = useState('')
  const [userProfile, setUserProfile] = useState(null)
  const [isHeroImageBroken, setIsHeroImageBroken] = useState(false)
  // Feature flag: set to false to hide pre-analysis cards (preClaim / preImage)
  const SHOW_PRE_ANALYSES = false
  const ownedTypeCodes = useMemo(() => {
    const contracts = Array.isArray(userProfile?.contrats) ? userProfile.contrats : []
    const owned = new Set()
    typeOptions.forEach((typeItem) => {
      const ok = contracts.some((contract) => matchContractToSinistreType(contract?.typeContrat, typeItem))
      if (ok) owned.add(normalizeTypeCode(typeItem.code))
    })
    return [...owned]
  }, [userProfile, typeOptions])

  const photoInputRef = useRef(null)
  const docInputRef = useRef(null)

  const availableContractsForType = useMemo(() => {
    const contracts = Array.isArray(userProfile?.contrats) ? userProfile.contrats : []
    const typeItem = typeOptions.find(t => normalizeTypeCode(t.code) === normalizeTypeCode(form.typeSinistre)) || { code: form.typeSinistre }
    return contracts.filter(c => {
      const isTypeMatch = matchContractToSinistreType(c?.typeContrat, typeItem)
      const isActive = String(c?.statut || '').toUpperCase() === 'ACTIF'
      return isTypeMatch && isActive
    })
  }, [userProfile, typeOptions, form.typeSinistre])

  useEffect(() => {
    if (!form.numeroContrat && availableContractsForType.length === 1) {
      const c = availableContractsForType[0]
      const val = c?.numeroContrat || c?.codeContrat || c?.id || ''
      setForm(prev => ({ ...prev, numeroContrat: val }))
    }
  }, [availableContractsForType])

  useEffect(() => {
    const fetchTypes = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/sinistre-types`)
        const normalizedTypes = normalizeSinistreTypes(res.data)

        if (normalizedTypes.length > 0) {
          setTypeOptions(normalizedTypes)
        }
      } catch (err) {
        console.warn('Impossible de charger les types de sinistre dynamiques, fallback utilise.', err)
      }
    }

    fetchTypes()
  }, [])

  // ── Load user profile on mount ──────────────────────────────────────
  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem('token')
      if (!token) { navigate('/se-connecter'); return }
      try {
        const res = await axios.get(`${API_BASE}/api/utilisateurs/me`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        setUserProfile(res.data)
        const contracts = Array.isArray(res.data?.contrats) ? res.data.contrats : []
        const ownedFromProfile = typeOptions
          .filter((typeItem) => contracts.some((contract) => matchContractToSinistreType(contract?.typeContrat, typeItem)))
          .map((typeItem) => normalizeTypeCode(typeItem.code))

        const requested = normalizeTypeCode(selectedTypeFromUrl)
        const selectedType = ownedFromProfile.includes(requested)
          ? requested
          : (ownedFromProfile[0] || requested || 'AUTO')

        setForm(prev => ({
          ...prev,
          typeSinistre: selectedType
        }))
      } catch (err) {
        console.error('Erreur profile:', err)
        setError('Impossible de charger votre profil. Veuillez vous reconnecter.')
      }
    }
    fetchProfile()
  }, [selectedTypeFromUrl, allowedTypeCodes, navigate, typeOptions])

  useEffect(() => {
    if (!userProfile) return
    const requested = normalizeTypeCode(selectedTypeFromUrl)
    if (ownedTypeCodes.length > 0 && !ownedTypeCodes.includes(requested)) {
      navigate(getDeclarationRoute(ownedTypeCodes[0]), { replace: true })
    }
  }, [userProfile, selectedTypeFromUrl, ownedTypeCodes, navigate])

  useEffect(() => {
    setForm((prev) => {
      if (allowedTypeCodes.includes(prev.typeSinistre)) {
        return prev
      }

      return {
        ...prev,
        typeSinistre: allowedTypeCodes[0] || 'AUTO'
      }
    })
  }, [allowedTypeCodes])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const openPhotoPicker = () => {
    photoInputRef.current?.click()
  }

  const openDocPicker = () => {
    docInputRef.current?.click()
  }

  const handlePhotoSelect = (e) => {
    const newFiles = Array.from(e.target.files || [])
    setPhotos(prev => [...prev, ...newFiles])
    // Clear input value to allow re-selecting same files
    if (photoInputRef.current) photoInputRef.current.value = ''
  }

  const handleDocumentSelect = (e) => {
    const newFiles = Array.from(e.target.files || [])
    setDocuments(prev => [...prev, ...newFiles])
    // Clear input value to allow re-selecting same files
    if (docInputRef.current) docInputRef.current.value = ''
  }

  const removePhoto = (index) => {
    setPhotos(photos.filter((_, i) => i !== index))
  }

  const removeDocument = (index) => {
    setDocuments(documents.filter((_, i) => i !== index))
  }

  const analyzeSelectedPhoto = async (file, token, index, total) => {
    setLoadingStep(isEn
      ? `🖼️ Analyzing damage photo ${index + 1}/${total}...`
      : `🖼️ Analyse de la photo du sinistre ${index + 1}/${total}...`)

    const imageForm = new FormData()
    imageForm.append('image', file, file.name || `photo-${index + 1}.jpg`)
    imageForm.append('model', DEFAULT_VISION_MODEL)
    imageForm.append('prompt', `Analyse photo sinistre ${form.typeSinistre}. Retourne un JSON structuré et factuel.`)
    const imageRes = await axios.post(`${API_BASE}/api/assistant/v1/analyze-image`, imageForm, {
      headers: { Authorization: `Bearer ${token}` }
    })
    return imageRes?.data ?? null
  }

  // ── Submit handler: DB save → AI analysis ─────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setAiResult(null)
    setSavedSinistre(null)

    if (form.dateIncident > getTodayString()) {
      setError(isEn ? "Incident date cannot be in the future." : "La date de l'incident ne peut pas être une date future.")
      setIsLoading(false)
      return
    }

    const token = localStorage.getItem('token')
    if (!token || !userProfile) {
      setError(isEn ? 'Session expired. Please log in again.' : 'Session expirée. Veuillez vous reconnecter.')
      setIsLoading(false)
      return
    }

    if (ownedTypeCodes.length > 0 && !ownedTypeCodes.includes(normalizeTypeCode(form.typeSinistre))) {
      setError(isEn ? 'You cannot declare this claim type with your current contract.' : 'Vous ne pouvez pas déclarer ce type de sinistre avec votre contrat actuel.')
      setIsLoading(false)
      return
    }

    try {
      let preImageContent = null
      let preClaimContent = null
      let preImageResponse = null
      let preClaimResponse = null
      const selectedPhotos = photos.filter((file) => file && file.size > 0)
      const primaryPhoto = selectedPhotos.length > 0 ? selectedPhotos[0] : null
      const imageAnalysisBlocks = []

      // ── STEP 1: Analyze all images (endpoint dédié) ─────────────────────
      if (selectedPhotos.length > 0) {
        for (let index = 0; index < selectedPhotos.length; index += 1) {
          const file = selectedPhotos[index]
          const imageResponse = await analyzeSelectedPhoto(file, token, index, selectedPhotos.length)
          const content = imageResponse?.content || ''
          const blockTitle = `${index + 1}. ${file.name || `photo-${index + 1}`}`
          imageAnalysisBlocks.push(`=== IMAGE ${blockTitle} ===\n${content || '(aucune analyse renvoyée)'}`)
          if (index === 0) {
            preImageResponse = imageResponse
            preImageContent = content
          }
        }
      }

      const combinedImageAnalysis = imageAnalysisBlocks.join('\n\n')

      // ── STEP 2: Analyze claim (pipeline dédié — contenuContrat récupéré en base via numeroContrat) ─
      setLoadingStep(isEn ? '🧠 Pre-analyzing claim with contract...' : '🧠 Pré-analyse du dossier avec contrat...')
      const claimDescriptionForPre = [
        `Type: ${form.typeSinistre}`,
        `Lieu: ${form.lieuIncident}`,
        `Date: ${form.dateIncident}`,
        `Description: ${form.description}`
      ].join('\n')
      const postAnalyzeClaim = () => {
        const claimForm = new FormData()
        claimForm.append('claimDescription', claimDescriptionForPre)
        claimForm.append('claimType', form.typeSinistre)
        claimForm.append('numeroContrat', form.numeroContrat || '')
        claimForm.append('insuredId', userProfile.cin || 'unknown')
        if (primaryPhoto) claimForm.append('damageImage', primaryPhoto, primaryPhoto.name || 'photo.jpg')
        return axios.post(`${API_BASE}/api/assistant/v1/analyze-claim`, claimForm, {
          headers: { Authorization: `Bearer ${token}` }
        })
      }
      try {
        const claimRes = await postAnalyzeClaim()
        preClaimResponse = claimRes?.data ?? null
        preClaimContent = preClaimResponse?.content || null
      } catch (claimErr) {
        console.warn('Pré-analyse sinistre — nouvel essai…', claimErr)
        await new Promise((r) => setTimeout(r, 500))
        const claimRes2 = await postAnalyzeClaim()
        preClaimResponse = claimRes2?.data ?? null
        preClaimContent = preClaimResponse?.content || null
      }

      // ── STEP 3: Save sinistre in DB + orchestration ─────────────────
      setLoadingStep(isEn ? '💾 Saving claim...' : '💾 Enregistrement du sinistre...')
      const formData = new FormData()
      formData.append('cin', userProfile.cin)
      formData.append('typeSinistre', form.typeSinistre)
      formData.append('description', form.description)
      formData.append('preClaimAnalysis', preClaimContent ?? '')
      formData.append('preImageAnalysis', combinedImageAnalysis || preImageContent || '')
      formData.append('lieu', form.lieuIncident)
      formData.append('date', `${form.dateIncident}T00:00:00`)
      formData.append('numeroContrat', form.numeroContrat || '')

      // Send only the first photo as 'image' field (used by backend as primaryImage)
      if (photos.length > 0 && photos[0]?.size > 0) {
        formData.append('image', photos[0], photos[0].name || 'photo.jpg')
      }
      // Send all photos as 'images' field for individual analysis
      // Skip the first photo because it is already sent as the 'image' primary field
      photos.slice(1).forEach((file, idx) => {
        if (file && file.size > 0) {
          // idx here starts at 0 for the sliced array; adjust name to reflect original index
          formData.append('images', file, file.name || `photo-${idx + 2}.jpg`)
        }
      })
      documents.forEach((file) => {
        if (file && file.size > 0) {
          formData.append('documents', file, file.name || 'document.pdf')
        }
      })

      const saveRes = await axios.post(`${API_BASE}/api/sinistres/declarer`, formData, {
        headers: { Authorization: `Bearer ${token}` },
        transformRequest: [(data, headers) => {
          if (headers) {
            delete headers['Content-Type']
            delete headers['content-type']
          }
          return data
        }],
        maxBodyLength: Infinity,
        maxContentLength: Infinity
      })
      const sinistreData = saveRes.data
      setSavedSinistre(sinistreData)

      setLoadingStep(isEn ? '🤖 Reading AI analysis...' : '🤖 Lecture de l\'analyse IA...')

      let parsedContent = null
      if (sinistreData.aiAnalysis) {
        parsedContent = extractAiJson(sinistreData.aiAnalysis)
        if (!parsedContent) console.warn('Échec du parsing JSON de l\'analyse IA')
      }

      setAiResult({
        raw: { content: sinistreData.aiAnalysis },
        parsed: parsedContent,
        preClaim: preClaimResponse,
        preImage: preImageResponse
      })

      setForm(createInitialForm(form.typeSinistre))
      setPhotos([])
      setDocuments([])
      if (photoInputRef.current) photoInputRef.current.value = ''
      if (docInputRef.current) docInputRef.current.value = ''

    } catch (err) {
      console.error('Erreur déclaration:', err)
      const msg = err.response?.data?.message || err.response?.data || (isEn ? "An error occurred while declaring." : "Une erreur est survenue lors de la déclaration.")
      setError(msg)
    } finally {
      setIsLoading(false)
      setLoadingStep('')
    }
  }

  // ── Render ────────────────────────────────────────────────────────────
  const decisionInfo = aiResult?.parsed?.finalDecision
    ? parseDecision(aiResult.parsed.finalDecision)
    : null
  const confidencePercent = formatConfidencePercent(aiResult?.parsed)
  const shouldWaitForVerification = confidencePercent !== null && confidencePercent < 70

  return (
    <main className="sinistre-page-v2">
      {/* ── Hero ── */}
      <section className="sinistre-hero-section">
        <div className="container">
          <div className="sinistre-hero-card">
            <div className="sinistre-hero-copy">
              <p className="sinistre-kicker">{isEn ? 'File a Claim' : 'Déclaration sinistre'}</p>
              <h1>{isEn ? 'Declare your claim online' : 'Déclarez votre dossier en ligne'}</h1>
              <p className="sinistre-hero-subtitle">
                {isEn 
                  ? 'Upload your supporting documents and photos. Our AI instantly analyzes your file to speed up processing.'
                  : 'Chargez vos justificatifs et photos. Notre IA analyse votre dossier instantanément pour accélérer le traitement.'}
              </p>

              <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <a href="#formulaire" className="agences-btn agences-btn-primary">
                  {isEn ? 'Start declaring' : 'Commencer la déclaration'}
                </a>
                <Link to="/contact" className="agences-btn agences-btn-secondary">
                  {isEn ? 'Need help?' : 'Besoin d\'aide ?'}
                </Link>
              </div>
            </div>

            <div className="sinistre-hero-media">
              {!isHeroImageBroken ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Declaration"
                  onError={() => setIsHeroImageBroken(true)}
                  loading="lazy"
                />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'grid', placeContent: 'center', textAlign: 'center', padding: '1rem' }}>
                  <img src={assurgoLogo} alt="AssurGo" style={{ width: '86px', height: '86px', objectFit: 'contain', marginInline: 'auto' }} />
                  <h3 style={{ margin: 0, color: '#123f78', fontSize: '1rem' }}>{isEn ? 'Claims' : 'Sinistres'}</h3>
                  <p style={{ margin: 0, color: '#5876a0', fontSize: '0.88rem' }}>Image indisponible</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Form card ── */}
      <section id="formulaire" className="section container">
        <div className="sinistre-form-card">
          <h2>{isEn ? 'Claim Form — ' : 'Formulaire de déclaration — '} {getTypeLabel(form.typeSinistre, typeOptions, language)}</h2>

          <form className="sinistre-form-body" onSubmit={handleSubmit}>
            <h3 className="sinistre-form-section-title">{isEn ? 'Information' : 'Informations'}</h3>
            {/* Type */}
            <label className="sinistre-label">
              <span>{isEn ? 'Type of claim' : 'Type de sinistre'}</span>
              <select className="sinistre-select" name="typeSinistre" value={form.typeSinistre} onChange={handleChange}>
                {typeOptions.map((typeItem) => {
                  const code = normalizeTypeCode(typeItem.code)
                  const disabled = ownedTypeCodes.length > 0 && !ownedTypeCodes.includes(code)
                  return (
                    <option key={typeItem.code} value={code} disabled={disabled}>
                      {getTypeLabel(code, typeOptions, language)}
                    </option>
                  )
                })}
              </select>
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.2rem' }}>
              {/* Date */}
              <label className="sinistre-label">
                <span>{isEn ? 'Incident date' : 'Date de l\'incident'}</span>
                <input
                  className="sinistre-input"
                  type="date"
                  name="dateIncident"
                  value={form.dateIncident}
                  onChange={handleChange}
                  max={getTodayString()}
                  required
                />
              </label>

              {/* Lieu */}
              <label className="sinistre-label">
                <span>{isEn ? 'Location' : 'Lieu de l\'incident'}</span>
                <input
                  className="sinistre-input"
                  name="lieuIncident"
                  value={form.lieuIncident}
                  onChange={handleChange}
                  placeholder={isEn ? "City, address..." : "Ville, adresse..."}
                  required
                />
              </label>

              {/* Numéro de contrat */}
              <label className="sinistre-label">
                <span>{isEn ? 'Contract number' : 'Numéro de contrat'}</span>
                {availableContractsForType && availableContractsForType.length > 0 ? (
                  <select className="sinistre-select" name="numeroContrat" value={form.numeroContrat} onChange={handleChange}>
                    <option value="">{isEn ? 'Choose a contract' : 'Choisir un contrat'}</option>
                    {availableContractsForType.map((c) => {
                      const val = c?.numeroContrat || c?.codeContrat || c?.id || ''
                      return <option key={c?.id || val} value={val}>{val}</option>
                    })}
                  </select>
                ) : (
                  <input
                    className="sinistre-input"
                    name="numeroContrat"
                    value={form.numeroContrat}
                    onChange={handleChange}
                    placeholder={isEn ? 'e.g. ABC-12345' : 'ex. ABC-12345'}
                  />
                )}
              </label>

            </div>

            {/* Description */}
            <label className="sinistre-label">
              <span>{isEn ? 'Description of the incident' : 'Description du sinistre'}</span>
              <textarea
                className="sinistre-textarea"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder={isEn ? "Explain what happened with as much detail as possible..." : "Expliquez ce qui s'est passé avec le plus de détails possible..."}
                required
              />
            </label>

            <h3 className="sinistre-form-section-title" style={{ marginTop: '1rem' }}>{isEn ? 'Attachments' : 'Pièces jointes'}</h3>
            {/* Uploads */}
            <div className="sinistre-upload-grid">
              <div className="sinistre-upload-label">
                <span>📷 {isEn ? 'Damage photos' : 'Photos du dommage'}</span>
                <button type="button" className="sinistre-upload-button" onClick={openPhotoPicker}>
                  <span className="sinistre-upload-plus">+</span>
                  <span>{isEn ? 'Add one or more photos' : 'Ajouter une ou plusieurs photos'}</span>
                </button>
                <input
                  className="sinistre-file-input sinistre-file-input-hidden"
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoSelect}
                />
                <span style={{ color: photos.length > 0 ? '#16a34a' : 'inherit', fontSize: '0.8rem', fontWeight: 600 }}>
                  {photos.length > 0
                    ? `${photos.length} ${isEn ? 'photo(s) selected and analyzed one by one' : 'photo(s) sélectionnée(s) et analysée(s) une par une'}`
                    : (isEn ? 'No photo selected' : 'Aucune photo sélectionnée')}
                </span>
                {photos.length > 0 && (
                  <div className="sinistre-file-list">
                    {photos.map((file, idx) => (
                      <div key={file.name + file.size} className="sinistre-file-chip">
                        <span>{file.name}</span>
                        <button type="button" className="sinistre-file-chip-remove" onClick={() => removePhoto(idx)} title={isEn ? 'Remove' : 'Supprimer'}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="sinistre-upload-label">
                <span>📄 {isEn ? 'Supporting documents' : 'Pièces complémentaires'}</span>
                <button type="button" className="sinistre-upload-button" onClick={openDocPicker}>
                  <span className="sinistre-upload-plus">+</span>
                  <span>{isEn ? 'Add one or more documents' : 'Ajouter une ou plusieurs pièces'}</span>
                </button>
                <input
                  className="sinistre-file-input sinistre-file-input-hidden"
                  ref={docInputRef}
                  type="file"
                  multiple
                  onChange={handleDocumentSelect}
                />
                <span style={{ color: documents.length > 0 ? '#16a34a' : 'inherit', fontSize: '0.8rem', fontWeight: 600 }}>
                  {documents.length > 0
                    ? `${documents.length} ${isEn ? 'document(s) selected' : 'document(s) sélectionnée(s)'}`
                    : (isEn ? 'No document selected' : 'Aucun document sélectionné')}
                </span>
                {documents.length > 0 && (
                  <div className="sinistre-file-list">
                    {documents.map((file, idx) => (
                      <div key={file.name + file.size} className="sinistre-file-chip">
                        <span>{file.name}</span>
                        <button type="button" className="sinistre-file-chip-remove" onClick={() => removeDocument(idx)} title={isEn ? 'Remove' : 'Supprimer'}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button type="submit" className="agences-btn agences-btn-primary sinistre-submit-btn" disabled={isLoading}>
                {isLoading 
                ? (loadingStep || (isEn ? 'Analyzing...' : 'Analyse en cours...')) 
                : (isEn ? '🚀 Submit & Analyze with AI' : '🚀 Envoyer et analyser')}
            </button>
          </form>

          {/* Error */}
          {error && <p className="sinistre-feedback-error" style={{ marginTop: '1rem' }}>{error}</p>}

          {/* DB save confirmation (shown while AI is running) */}
          {savedSinistre && !aiResult && isLoading && (
            <div style={{ marginTop: '1.5rem', padding: '1rem', borderRadius: '12px', background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)' }}>
              <p style={{ margin: 0, color: '#4f46e5', fontWeight: 700 }}>
                ✅ {isEn ? 'Claim saved' : 'Sinistre enregistré'} (ref: {savedSinistre.id?.slice(-8) || 'N/A'}) — {isEn ? 'AI analysis in progress...' : 'Analyse IA en cours...'}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ── AI Result: pré-analyses + synthèse finale ── */}
      {aiResult && (
        <section className="section container ai-result-section">
          {SHOW_PRE_ANALYSES && (aiResult.preClaim || aiResult.preImage) && (
            <div className="pre-analysis-section-wide">
              <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>🔬 {isEn ? 'AI Pre-analyses' : 'Pré-analyses IA'}</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.95rem' }}>
                {isEn ? 'Claim + contract and image analysis results.' : 'Résultats pré-analyse sinistre + contrat et analyse image.'}
              </p>
              <div className="pre-analysis-grid-split">
                <PreAnalysisCard
                  title={isEn ? '📋 Claim + Contract analysis' : '📋 Analyse sinistre + contrat'}
                  subtitle={isEn ? 'Contract loaded from database' : 'Contrat chargé depuis la base'}
                  response={aiResult.preClaim}
                />
                <PreAnalysisCard
                  title={isEn ? '🖼️ Image analysis' : '🖼️ Analyse image'}
                  subtitle='POST /api/assistant/v1/analyze-image'
                  response={aiResult.preImage}
                />
              </div>
            </div>
          )}

          <div className="ai-result-card-v2">
            <h3 className="ai-result-title">⚡ {isEn ? 'Final Synthesis — claim registered' : 'Synthèse finale — déclaration enregistrée'}</h3>

            {/* Quick save confirmation */}
            {savedSinistre && (
              <p style={{ color: '#16a34a', marginBottom: '1.2rem', fontWeight: 600 }}>
                ✅ {isEn ? 'Claim registered with status' : 'Dossier enregistré avec le statut'} <strong>{savedSinistre.statut}</strong>
                {savedSinistre.typeSinistre && ` · ${savedSinistre.typeSinistre}`}
              </p>
            )}

            {savedSinistre?.processingNotes && (
              <div style={{ marginBottom: '1.2rem', padding: '0.95rem 1rem', borderRadius: '12px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.22)', color: '#3730a3', lineHeight: 1.6 }}>
                <strong style={{ display: 'block', marginBottom: '0.35rem' }}>{isEn ? 'Processing note' : 'Note de traitement'}</strong>
                <span>{savedSinistre.processingNotes}</span>
              </div>
            )}

            {confidencePercent !== null && shouldWaitForVerification && (
              <div style={{ marginBottom: '1.2rem', padding: '0.95rem 1rem', borderRadius: '12px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)', color: '#b45309', fontWeight: 700 }}>
                {isEn ? `Confidence score: ${confidencePercent}%. Waiting for human verification of your claim.` : `Score de confiance : ${confidencePercent}%. En attente de vérification humaine de votre sinistre.`}
              </div>
            )}

            {shouldWaitForVerification && (
              <div style={{ marginBottom: '1.2rem', padding: '1rem 1.1rem', borderRadius: '14px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', color: '#92400e', lineHeight: 1.6 }}>
                {isEn
                  ? ' It will remain under review until an agent verifies the file.'
                  : 'Votre sinistre est enregistré,  Il restera en attente jusqu’à vérification par un agent.'}
              </div>
            )}

            {aiResult.parsed && !shouldWaitForVerification ? (
              <div>
                {(aiResult.parsed.executiveSummary || (Array.isArray(aiResult.parsed.synthesisBullets) && aiResult.parsed.synthesisBullets.length)) && (
                  <div style={{ marginBottom: '1.5rem', background: 'rgba(0,0,0,0.02)', padding: '1.2rem', borderRadius: '12px' }}>
                    {aiResult.parsed.executiveSummary && (
                      <>
                        <p style={{ margin: '0 0 0.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>{isEn ? 'Synthesis' : 'Synthèse'}</p>
                        <div style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{aiResult.parsed.executiveSummary}</div>
                      </>
                    )}
                    {Array.isArray(aiResult.parsed.synthesisBullets) && aiResult.parsed.synthesisBullets.length > 0 && (
                      <ul style={{ margin: '0.8rem 0 0', paddingLeft: '1.5rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                        {aiResult.parsed.synthesisBullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {(aiResult.parsed.liabilityConclusion || aiResult.parsed.insuredAtFault !== undefined) && (
                  <div style={{ display: 'inline-block', marginBottom: '1.2rem', padding: '0.5rem 1rem', borderRadius: '8px', background: 'rgba(245,158,11,0.12)', color: '#b45309', fontWeight: 600 }}>
                    {isEn ? 'Liability' : 'Responsabilité'} : <strong>{aiResult.parsed.liabilityConclusion || (aiResult.parsed.insuredAtFault ? (isEn ? 'Insured at fault' : 'Assuré en tort') : (isEn ? 'Insured not at fault' : 'Assuré non en tort'))}</strong>
                  </div>
                )}
                
                <br/>

                {/* Decision badge */}
                {decisionInfo && (
                  <div style={{
                    display: 'inline-block',
                    background: decisionInfo.color,
                    color: '#fff',
                    padding: '8px 20px',
                    borderRadius: '999px',
                    fontWeight: 800,
                    marginBottom: '1.5rem',
                    fontSize: '1rem'
                  }}>
                    {decisionInfo.label}
                  </div>
                )}

                {/* Key metrics grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)' }}>
                    <p style={{ margin: '0 0 0.3rem', fontSize: '0.85rem', color: '#1d4ed8', fontWeight: 700 }}>{isEn ? 'Global Confidence' : 'Confiance globale'}</p>
                    <strong style={{ fontSize: '1.2rem', color: '#1e3a8a' }}>{formatGlobalConfidence(aiResult.parsed)}</strong>
                  </div>
                  
                  {aiResult.parsed.fraudRiskLevel && (
                    <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                      <p style={{ margin: '0 0 0.3rem', fontSize: '0.85rem', color: '#b91c1c', fontWeight: 700 }}>{isEn ? 'Fraud Risk' : 'Risque fraude'}</p>
                      <strong style={{ fontSize: '1.1rem', color: '#7f1d1d' }}>{parseFraudRisk(aiResult.parsed.fraudRiskLevel)}</strong>
                    </div>
                  )}

                  {aiResult.parsed.finalIndemnificationAmount != null && (
                    <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)' }}>
                      <p style={{ margin: '0 0 0.3rem', fontSize: '0.85rem', color: '#15803d', fontWeight: 700 }}>{isEn ? 'Est. Indemnification' : 'Indemnisation estimée'}</p>
                      <strong style={{ fontSize: '1.2rem', color: '#14532d' }}>{aiResult.parsed.finalIndemnificationAmount.toLocaleString()} {aiResult.parsed.currency || 'TND'}</strong>
                    </div>
                  )}

                  {formatCoverage(aiResult.parsed) && (
                    <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
                      <p style={{ margin: '0 0 0.3rem', fontSize: '0.85rem', color: '#4338ca', fontWeight: 700 }}>{isEn ? 'Applied Coverage' : 'Couverture appliquée'}</p>
                      <strong style={{ fontSize: '1.1rem', color: '#312e81' }}>{formatCoverage(aiResult.parsed)}</strong>
                    </div>
                  )}
                </div>

                {/* Message to insured */}
                {aiResult.parsed.insuredNotification?.body && (
                  <div style={{
                    background: 'rgba(99,102,241,0.06)',
                    border: '1px solid rgba(99,102,241,0.2)',
                    borderRadius: '14px',
                    padding: '1.2rem',
                    marginBottom: '1rem'
                  }}>
                    <p style={{ margin: '0 0 0.6rem', fontWeight: 800, color: '#3730a3' }}>
                      📨 {aiResult.parsed.insuredNotification.subject}
                    </p>
                    <div style={{ color: '#312e81', lineHeight: 1.6, fontSize: '0.95rem' }}>{aiResult.parsed.insuredNotification.body}</div>
                  </div>
                )}

                {/* Internal audit note — shown only if manual review */}
                {aiResult.parsed.finalDecision === 'MANUAL_REVIEW' && aiResult.parsed.internalAuditNote && (
                  <div style={{
                    background: 'rgba(245,158,11,0.08)',
                    border: '1px solid rgba(245,158,11,0.3)',
                    borderRadius: '14px',
                    padding: '1.2rem'
                  }}>
                    <p style={{ margin: '0 0 0.6rem', fontWeight: 800, color: '#b45309' }}>📋 {isEn ? 'Audit Note' : 'Note de révision interne'}</p>
                    <p style={{ margin: 0, color: '#92400e', lineHeight: 1.6, fontSize: '0.95rem' }}>{aiResult.parsed.internalAuditNote}</p>
                  </div>
                )}
              </div>
            ) : (
              aiResult?.raw?.content ? (
                <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.85rem', background: 'rgba(0,0,0,0.03)', padding: '1rem', borderRadius: '8px' }}>
                  {aiResult.raw.content || JSON.stringify(aiResult.raw, null, 2)}
                </div>
              ) : null
            )}

            <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                {isEn ? 'A human agent will review this information shortly.' : 'Un agent humain validera ces informations prochainement.'}
                <br/>
                {isEn ? 'Claim Reference' : 'Référence dossier'} : <strong>{savedSinistre?.id?.slice(-8) || 'N/A'}</strong>
              </p>
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
