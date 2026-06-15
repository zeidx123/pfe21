import { useEffect, useState, useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import ChatPage from './ChatPage'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { validatePhoneNumberOrEmpty } from '../utils/phoneNumberValidator'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts'
import { User, Mail, Lock, ShieldCheck, Save, AlertCircle, CheckCircle2 } from 'lucide-react'


const emptyContratForm = {
  nomAgence: '',
  cin: '',
  numeroContrat: '',
  typeContrat: '',
  dateDebutContrat: '',
  dateFinContrat: ''
}

const emptyPublicationForm = {
  titreFr: '',
  titreEn: '',
  categorieFr: '',
  categorieEn: '',
  imageUrl: '',
  descriptionFr: '',
  descriptionEn: '',
  datePublication: '',
  aLaUne: false
}

const emptyDocumentForm = {
  typeDocument: '',
  file: null
}

const emptyAgenceForm = {
  nomAgence: '',
  ville: '',
  adresse: '',
  telephone: '',
  horaires: '',
  sotadmin: '',
  emailSotadmin: '',
  password: '',
  roleSotadmin: 'AGENT'
}

const emptyAdminProfileForm = {
  email: '',
  currentPassword: '',
  newPassword: '',
  confirmNewPassword: ''
}

const defaultSinistreGuaranteesRaw = [
  '🛡️|Responsabilite civile|Protection essentielle pour couvrir les dommages causes a des tiers.',
  '🚘|Tous risques|Une couverture complete pour proteger votre contrat au quotidien.',
  '🛠️|Assistance 24/7|Une aide rapide partout en Tunisie en cas de panne ou d accident.'
].join('\n')

const defaultSinistreGuaranteesRawEn = [
  '🛡️|Third-party liability|Essential protection to cover damages caused to third parties.',
  '🚘|Comprehensive cover|Complete protection for your policy on a daily basis.',
  '🛠️|24/7 assistance|Fast support anywhere in Tunisia in case of breakdown or accident.'
].join('\n')

const defaultSinistreServicesRaw = [
  'Declaration rapide|Declarez votre sinistre en quelques minutes depuis votre espace client.|https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80',
  'Remorquage & assistance|Beneficiez d une assistance 24/7 en cas de panne, accident ou immobilisation.|https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
  'Suivi du dossier|Suivez chaque etape du traitement de votre dossier avec une visibilite claire.|https://images.unsplash.com/photo-1549924231-f129b911e442?auto=format&fit=crop&w=1200&q=80'
].join('\n')

const defaultSinistreServicesRawEn = [
  'Quick declaration|Report your claim in a few minutes from your customer area.|https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80',
  'Towing & roadside assistance|Get 24/7 support in case of breakdown, accident, or immobilization.|https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
  'Case tracking|Follow each processing step of your file with clear visibility.|https://images.unsplash.com/photo-1549924231-f129b911e442?auto=format&fit=crop&w=1200&q=80'
].join('\n')

const defaultSinistreStepsRaw = [
  '01|Declarer en ligne|Remplissez le formulaire sinistre et ajoutez les photos de l accident.',
  '02|Analyse du dossier|Le dossier est analyse automatiquement puis oriente vers validation si besoin.',
  '03|Decision & indemnisation|Vous suivez la decision et le montant directement depuis votre espace client.'
].join('\n')

const defaultSinistreStepsRawEn = [
  '01|Declare online|Fill in the claim form and attach accident photos.',
  '02|Case analysis|The file is analyzed automatically, then routed for validation if needed.',
  '03|Decision & compensation|Track the decision and compensation amount directly from your customer area.'
].join('\n')

const defaultSinistreStatsRaw = [
  '24/7|Assistance routiere',
  '48h|Prise en charge initiale',
  '160|Agences partenaires',
  '95%|Clients satisfaits'
].join('\n')

const defaultSinistreStatsRawEn = [
  '24/7|Roadside assistance',
  '48h|Initial handling',
  '160|Partner agencies',
  '95%|Satisfied clients'
].join('\n')

const createEmptySinistreTypeForm = () => ({
  code: '',
  label: '',
  labelEn: '',
  pageKicker: '',
  pageKickerEn: '',
  heroTitle: '',
  heroTitleEn: '',
  heroTag: '',
  heroTagEn: '',
  heroHeadline: '',
  heroHeadlineEn: '',
  heroDescription: '',
  heroDescriptionEn: '',
  heroImageUrl: '',
  guaranteesTitle: 'Nos garanties',
  guaranteesTitleEn: 'Our coverages',
  guaranteesRaw: defaultSinistreGuaranteesRaw,
  guaranteesRawEn: defaultSinistreGuaranteesRawEn,
  servicesKicker: '',
  servicesKickerEn: '',
  servicesTitle: 'Des services penses pour votre mobilite',
  servicesTitleEn: 'Services designed for your mobility',
  servicesRaw: defaultSinistreServicesRaw,
  servicesRawEn: defaultSinistreServicesRawEn,
  flowKicker: 'Parcours sinistre',
  flowKickerEn: 'Claim journey',
  flowTitle: '',
  flowTitleEn: '',
  stepsRaw: defaultSinistreStepsRaw,
  stepsRawEn: defaultSinistreStepsRawEn,
  statsTitle: '',
  statsTitleEn: '',
  statsDescription: '',
  statsDescriptionEn: '',
  statsRaw: defaultSinistreStatsRaw,
  statsRawEn: defaultSinistreStatsRawEn
})

const createSinistreTypeFormFromItem = (typeItem) => {
  const defaults = createEmptySinistreTypeForm()
  return {
    ...defaults,
    code: typeItem?.code || '',
    label: typeItem?.label || '',
    labelEn: typeItem?.labelEn || '',
    pageKicker: typeItem?.pageKicker || '',
    pageKickerEn: typeItem?.pageKickerEn || '',
    heroTitle: typeItem?.heroTitle || '',
    heroTitleEn: typeItem?.heroTitleEn || '',
    heroTag: typeItem?.heroTag || '',
    heroTagEn: typeItem?.heroTagEn || '',
    heroHeadline: typeItem?.heroHeadline || '',
    heroHeadlineEn: typeItem?.heroHeadlineEn || '',
    heroDescription: typeItem?.heroDescription || '',
    heroDescriptionEn: typeItem?.heroDescriptionEn || '',
    heroImageUrl: typeItem?.heroImageUrl || '',
    guaranteesTitle: typeItem?.guaranteesTitle || defaults.guaranteesTitle,
    guaranteesTitleEn: typeItem?.guaranteesTitleEn || defaults.guaranteesTitleEn,
    guaranteesRaw: typeItem?.guaranteesRaw || defaults.guaranteesRaw,
    guaranteesRawEn: typeItem?.guaranteesRawEn || defaults.guaranteesRawEn,
    servicesKicker: typeItem?.servicesKicker || '',
    servicesKickerEn: typeItem?.servicesKickerEn || '',
    servicesTitle: typeItem?.servicesTitle || defaults.servicesTitle,
    servicesTitleEn: typeItem?.servicesTitleEn || defaults.servicesTitleEn,
    servicesRaw: typeItem?.servicesRaw || defaults.servicesRaw,
    servicesRawEn: typeItem?.servicesRawEn || defaults.servicesRawEn,
    flowKicker: typeItem?.flowKicker || defaults.flowKicker,
    flowKickerEn: typeItem?.flowKickerEn || defaults.flowKickerEn,
    flowTitle: typeItem?.flowTitle || '',
    flowTitleEn: typeItem?.flowTitleEn || '',
    stepsRaw: typeItem?.stepsRaw || defaults.stepsRaw,
    stepsRawEn: typeItem?.stepsRawEn || defaults.stepsRawEn,
    statsTitle: typeItem?.statsTitle || '',
    statsTitleEn: typeItem?.statsTitleEn || '',
    statsDescription: typeItem?.statsDescription || '',
    statsDescriptionEn: typeItem?.statsDescriptionEn || '',
    statsRaw: typeItem?.statsRaw || defaults.statsRaw,
    statsRawEn: typeItem?.statsRawEn || defaults.statsRawEn
  }
}

const normalizeSinistreTypeCode = (value) => {
  return String(value || '')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^A-Za-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .toUpperCase()
}

const stripDiacritics = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const normalizeDocumentTypeCode = (value) => {
  const normalized = stripDiacritics(value)
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_')
    .replace(/[^A-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')

  const aliases = {
    VOITURE: 'AUTO',
    AUTOMOBILE: 'AUTO',
    AUTO: 'AUTO',
    HABITATION: 'HABITATION',
    VOYAGE: 'VOYAGE',
    PREVOYANCE: 'PREVOYANCE'
  }

  return aliases[normalized] || normalized
}

const getDocumentTypeLabel = (typeCode) => {
  const normalizedCode = normalizeDocumentTypeCode(typeCode)
  return normalizedCode || String(typeCode || '').trim() || '-'
}

// contractTypeOptions will be dynamic


const agencyNameOptions = [
  'ASSURGO'
]

const villeOptions = [
  'Ariana',
  'Béja',
  'Ben Arous',
  'Bizerte',
  'Gabès',
  'Gafsa',
  'Jendouba',
  'Kairouan',
  'Kasserine',
  'Kébili',
  'Le Kef',
  'Mahdia',
  'La Manouba',
  'Médenine',
  'Monastir',
  'Nabeul',
  'Sfax',
  'Sidi Bouzid',
  'Siliana',
  'Sousse',
  'Tataouine',
  'Tozeur',
  'Tunis',
  'Zaghouan'
]


const getStatusClass = (status) => (status === 'ACTIF' || status === 'VERIFIE' ? 'history-status-open' : 'history-status-closed')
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

export default function AdminPage({ theme, toggleTheme }) {
  const { t, i18n } = useTranslation()
  const resolvedLanguage = String(i18n.resolvedLanguage || i18n.language || 'fr').toLowerCase()
  const [activeAdminSection, setActiveAdminSection] = useState('dashboard')
  const [documents, setDocuments] = useState([])
  const [documentForm, setDocumentForm] = useState(emptyDocumentForm)
  const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false)
  const [documentToDelete, setDocumentToDelete] = useState(null)
  const [editingDocumentId, setEditingDocumentId] = useState(null)
  const [documentSearchTerm, setDocumentSearchTerm] = useState('')
  const [isHamburgerOpen, setIsHamburgerOpen] = useState(false)
  const [isSidebarHoverOpen, setIsSidebarHoverOpen] = useState(false)
  const [isContratModalOpen, setIsContratModalOpen] = useState(false)
  const [contratToDelete, setContratToDelete] = useState(null)

  const [isPublicationModalOpen, setIsPublicationModalOpen] = useState(false)
  const [publicationToDelete, setPublicationToDelete] = useState(null)
  const [isAgenceModalOpen, setIsAgenceModalOpen] = useState(false)
  const [agenceToDelete, setAgenceToDelete] = useState(null)
  const [contrats, setContrats] = useState([])
  const [utilisateurs, setUtilisateurs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [agenceError, setAgenceError] = useState('')
  const [agenceSuccess, setAgenceSuccess] = useState('')
  const [chatUnreadCount, setChatUnreadCount] = useState(0)
  const [isGestionOpen, setIsGestionOpen] = useState(false)
  const [isConsultationOpen, setIsConsultationOpen] = useState(false)
  const [adminProfile, setAdminProfile] = useState(null)
  // Email form states
  const [emailForm, setEmailForm] = useState({ email: '' })
  const [emailErrors, setEmailErrors] = useState({})
  const [emailTouched, setEmailTouched] = useState({})
  const [isEmailSaving, setIsEmailSaving] = useState(false)
  const [emailSuccess, setEmailSuccess] = useState('')
  const [emailError, setEmailError] = useState('')
  // Password form states
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmNewPassword: '' })
  const [passwordErrors, setPasswordErrors] = useState({})
  const [passwordTouched, setPasswordTouched] = useState({})
  const [isPasswordSaving, setIsPasswordSaving] = useState(false)
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [passwordError, setPasswordError] = useState('')


  const [sinistreTypes, setSinistreTypes] = useState([])
  const [sinistreTypeForm, setSinistreTypeForm] = useState(createEmptySinistreTypeForm)
  const [sinistreTypeFormLanguage, setSinistreTypeFormLanguage] = useState('fr')
  const [editingSinistreTypeId, setEditingSinistreTypeId] = useState(null)
  const [isSinistreTypeModalOpen, setIsSinistreTypeModalOpen] = useState(false)
  const [sinistreTypeToDelete, setSinistreTypeToDelete] = useState(null)
  const [sinistreTypeSearchTerm, setSinistreTypeSearchTerm] = useState('')

  const currentMessagesRef = useRef([])
  const currentUserId = localStorage.getItem('userId')
  const token = localStorage.getItem('token')



  const [contratForm, setContratForm] = useState(emptyContratForm)
  const [editingContratId, setEditingContratId] = useState(null)



  const [contratSearchTerm, setContratSearchTerm] = useState('')
  const [userCinSearchTerm, setUserCinSearchTerm] = useState('')
  const [userAgenceVilleFilter, setUserAgenceVilleFilter] = useState('')
  const [publicationSearchTerm, setPublicationSearchTerm] = useState('')
  const [agenceVilleFilter, setAgenceVilleFilter] = useState('')

  const [publications, setPublications] = useState([])
  const [publicationForm, setPublicationForm] = useState(emptyPublicationForm)
  const [publicationFormLanguage, setPublicationFormLanguage] = useState(() => (resolvedLanguage.startsWith('en') ? 'en' : 'fr'))
  const [editingPublicationId, setEditingPublicationId] = useState(null)
  const [publicationErrors, setPublicationErrors] = useState({})
  const [publicationTouched, setPublicationTouched] = useState({})


  const [agences, setAgences] = useState([])
  const [agenceForm, setAgenceForm] = useState(emptyAgenceForm)
  const [editingAgenceId, setEditingAgenceId] = useState(null)
  const [agenceErrors, setAgenceErrors] = useState({})
  const [agenceTouched, setAgenceTouched] = useState({})


  const [contactMessages, setContactMessages] = useState([])
  const [selectedContactMessageId, setSelectedContactMessageId] = useState(null)
  const [messageReplies, setMessageReplies] = useState([])
  const [replyText, setReplyText] = useState('')
  const [isReplySubmitting, setIsReplySubmitting] = useState(false)
  const [isThreadOpen, setIsThreadOpen] = useState(false)

  const documentTypeOptions = sinistreTypes
    .map((typeItem) => {
      const code = normalizeDocumentTypeCode(typeItem?.code)
      if (!code) {
        return null
      }

      return {
        code,
        label: code
      }
    })
    .filter(Boolean)
    .filter((item, index, array) => array.findIndex((other) => other.code === item.code) === index)

  const getAuthHeaders = () => {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    }
  }

  // ─── Server-side unread count ─────────────────────────────────────────────

  const loadUnread = useCallback(async () => {
    if (!currentUserId || !token) return
    try {
      const response = await fetch(`/api/chat/unread-count/${currentUserId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!response.ok) return
      const data = await response.json()
      setChatUnreadCount(data.unreadCount ?? 0)
    } catch (err) {
      console.error('Error loading unread count:', err)
      setChatUnreadCount(0)
    }
  }, [currentUserId, token])

  useEffect(() => {
    // Auto-clear transient alerts after a few seconds
    let successTimer = null
    let errorTimer = null
    if (success) successTimer = setTimeout(() => setSuccess(''), 5000)
    if (error) errorTimer = setTimeout(() => setError(''), 7000)
    return () => {
      if (successTimer) clearTimeout(successTimer)
      if (errorTimer) clearTimeout(errorTimer)
    }
  }, [success, error])

  useEffect(() => {
    // Auto-clear agence-scoped success after a short delay
    let agenceTimer = null
    if (agenceSuccess) agenceTimer = setTimeout(() => setAgenceSuccess(''), 5000)
    return () => { if (agenceTimer) clearTimeout(agenceTimer) }
  }, [agenceSuccess])

  useEffect(() => {
    // Auto-clear email form messages
    let emailSuccessTimer = null
    let emailErrorTimer = null
    if (emailSuccess) emailSuccessTimer = setTimeout(() => setEmailSuccess(''), 5000)
    if (emailError) emailErrorTimer = setTimeout(() => setEmailError(''), 7000)
    return () => {
      if (emailSuccessTimer) clearTimeout(emailSuccessTimer)
      if (emailErrorTimer) clearTimeout(emailErrorTimer)
    }
  }, [emailSuccess, emailError])

  useEffect(() => {
    // Auto-clear password form messages
    let passwordSuccessTimer = null
    let passwordErrorTimer = null
    if (passwordSuccess) passwordSuccessTimer = setTimeout(() => setPasswordSuccess(''), 5000)
    if (passwordError) passwordErrorTimer = setTimeout(() => setPasswordError(''), 7000)
    return () => {
      if (passwordSuccessTimer) clearTimeout(passwordSuccessTimer)
      if (passwordErrorTimer) clearTimeout(passwordErrorTimer)
    }
  }, [passwordSuccess, passwordError])

  useEffect(() => {
    if (!currentUserId || !token) {
      setChatUnreadCount(0)
      return undefined
    }

    loadUnread()
    window.refreshAdminUnread = () => loadUnread()
    const pollInterval = setInterval(loadUnread, 15000)

    let cancelled = false

    const client = new Client({
      webSocketFactory: () => new SockJS('/ws', null, { transports: ['websocket'] }),
      reconnectDelay: 5000,
      connectHeaders: { Authorization: `Bearer ${token}` },
      onConnect: () => {
        client.subscribe('/user/queue/messages', () => {
          // New message arrived — refresh the server-side unread count
          if (!cancelled) loadUnread()
        })
      }
    })

    client.activate()

    return () => {
      cancelled = true
      clearInterval(pollInterval)
      client.deactivate()
    }
  }, [currentUserId, token, loadUnread])

  const loadData = async () => {
    try {
      const [
        contratsResponse,
        utilisateursResponse,
        contactMessagesResponse,
        publicationsResponse,
        agencesResponse,
        documentsResponse,
        sinistreTypesResponse,
        adminProfileResponse
      ] = await Promise.all([
        fetch('/api/contrats', { headers: getAuthHeaders() }),
        fetch('/api/utilisateurs', { headers: getAuthHeaders() }),
        fetch('/api/contact-messages/admin', { headers: getAuthHeaders() }),
        fetch('/api/publications', { headers: getAuthHeaders() }),
        fetch('/api/agences', { headers: getAuthHeaders() }),
        fetch('/api/documents', { headers: getAuthHeaders() }),
        fetch('/api/sinistre-types', { headers: getAuthHeaders() }),
        fetch('/api/admin/profile', { headers: getAuthHeaders() })
      ])

      if (!contratsResponse.ok) {
        throw new Error('Impossible de charger les contrats.')
      }

      if (!utilisateursResponse.ok) {
        throw new Error('Impossible de charger les utilisateurs.')
      }

      if (!contactMessagesResponse.ok) {
        throw new Error('Impossible de charger les messages contact.')
      }

      if (!adminProfileResponse.ok) {
        throw new Error('Impossible de charger le profil admin.')
      }

      const contratsData = await contratsResponse.json()
      const utilisateursData = await utilisateursResponse.json()
      const contactMessagesData = await contactMessagesResponse.json()
      const publicationsData = publicationsResponse.ok ? await publicationsResponse.json() : []
      const agencesData = agencesResponse.ok ? await agencesResponse.json() : []
      const sinistreTypesData = sinistreTypesResponse.ok ? await sinistreTypesResponse.json() : []
      const adminProfileData = await adminProfileResponse.json()

      const normalizedContactMessages = Array.isArray(contactMessagesData) ? contactMessagesData : []

      setContrats(Array.isArray(contratsData) ? contratsData : [])
      setUtilisateurs(Array.isArray(utilisateursData) ? utilisateursData : [])
      setContactMessages(normalizedContactMessages)
      setPublications(Array.isArray(publicationsData) ? publicationsData : [])
      setAgences(Array.isArray(agencesData) ? agencesData : [])
      setDocuments(documentsResponse.ok ? await documentsResponse.json() : [])
      setSinistreTypes(Array.isArray(sinistreTypesData) ? sinistreTypesData : [])
      setAdminProfile(adminProfileData || null)
      setEmailForm({ email: adminProfileData?.email || '' })
      setPasswordForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' })
      setSelectedContactMessageId((prev) => {
        if (prev && normalizedContactMessages.some((item) => item.id === prev)) {
          return prev
        }

        return normalizedContactMessages[0]?.id || null
      })
    } catch (loadError) {
      setError(loadError.message || 'Erreur de chargement admin.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    const token = localStorage.getItem('token')

    if (!token) {
      setError('Session admin introuvable.')
      setIsLoading(false)
      return
    }

    loadData()

    // Auto-refresh dashboard data every 15 seconds
    const interval = setInterval(() => {
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      }

      // Refresh users (accounts to verify count)
      fetch('/api/utilisateurs', { headers })
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data && Array.isArray(data)) setUtilisateurs(data)
        })
        .catch(err => console.error('Error auto-refreshing users:', err))

      // Refresh contracts (verified contracts count)
      fetch('/api/contrats', { headers })
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data && Array.isArray(data)) setContrats(data)
        })
        .catch(err => console.error('Error auto-refreshing contrats:', err))

      // Refresh contact messages
      fetch('/api/contact-messages/admin', { headers })
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data && Array.isArray(data)) setContactMessages(data)
        })
        .catch(err => console.error('Error auto-refreshing messages:', err))
    }, 15000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('token')

    if (!token || !selectedContactMessageId) {
      setMessageReplies([])
      return
    }

    fetch(`/api/contact-messages/${selectedContactMessageId}/replies`, {
      headers: getAuthHeaders()
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Impossible de charger les réponses.')
        }
        return response.json()
      })
      .then((data) => {
        setMessageReplies(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        setMessageReplies([])
      })
  }, [selectedContactMessageId])

  useEffect(() => {
    if (activeAdminSection !== 'messages') {
      setIsThreadOpen(false)
    }
  }, [activeAdminSection])

  const handleContratChange = (event) => {
    const { name, value } = event.target
    let processedValue = value

    // Sanitize CIN: digits only, max 8 characters
    if (name === 'cin') {
      processedValue = value.replace(/\D/g, '').slice(0, 8)
    }

    setContratForm((prev) => ({ ...prev, [name]: processedValue }))
  }

  const handleUserChange = (event) => {
    const { name, value } = event.target
    let processedValue = value

    // Sanitize CIN: digits only, max 8 characters
    if (name === 'cin') {
      processedValue = value.replace(/\D/g, '').slice(0, 8)
    }

    setUserForm((prev) => ({ ...prev, [name]: processedValue }))
  }

  const resetContratForm = () => {
    setContratForm(emptyContratForm)
    setEditingContratId(null)
  }



  const handleSubmitContrat = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!contratForm.cin.trim() || !contratForm.numeroContrat.trim()) {
      setError('CIN et numéro contrat sont obligatoires.')
      return false
    }

    const url = editingContratId ? `/api/contrats/${editingContratId}` : '/api/contrats'
    const method = editingContratId ? 'PUT' : 'POST'

    try {
      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(contratForm)
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        if (response.status === 409) throw new Error(t('agent.feedback.numeroContratExists'))
        throw new Error(data?.message || 'Erreur de sauvegarde du contrat.')
      }

      setSuccess(editingContratId ? 'Contrat modifié avec succès.' : 'Contrat ajouté avec succès.')
      resetContratForm()
      await loadData()
      return true
    } catch (submitError) {
      setError(submitError.message || 'Erreur contrat.')
      return false
    }
  }

  const handleEditContrat = (contrat) => {
    setContratForm({
      nomAgence: contrat.nomAgence || '',
      cin: contrat.cin || '',
      numeroContrat: contrat.numeroContrat || '',
      typeContrat: contrat.typeContrat || '',
      dateDebutContrat: contrat.dateDebutContrat || '',
      dateFinContrat: contrat.dateFinContrat || ''
    })
    setEditingContratId(contrat.id)
  }

  const handleDeleteContrat = async (contratId) => {
    setError('')
    setSuccess('')

    try {
      const response = await fetch(`/api/contrats/${contratId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      })

      if (!response.ok) {
        throw new Error('Impossible de supprimer le contrat.')
      }

      setSuccess('Contrat supprimé avec succès.')
      await loadData()
      return true
    } catch (deleteError) {
      setError(deleteError.message || 'Erreur suppression contrat.')
      return false
    }
  }



  const handleSubmitReply = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!selectedContactMessageId) {
      setError('Choisissez un message utilisateur avant de répondre.')
      return
    }

    if (!replyText.trim()) {
      setError('Le message de réponse est obligatoire.')
      return
    }

    setIsReplySubmitting(true)

    try {
      const response = await fetch(`/api/contact-messages/${selectedContactMessageId}/replies`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ message: replyText })
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.message || 'Impossible d\'envoyer la réponse.')
      }

      setSuccess('Réponse envoyée avec succès.')
      setReplyText('')

      const repliesResponse = await fetch(`/api/contact-messages/${selectedContactMessageId}/replies`, {
        headers: getAuthHeaders()
      })

      if (repliesResponse.ok) {
        const repliesData = await repliesResponse.json()
        setMessageReplies(Array.isArray(repliesData) ? repliesData : [])
      }
    } catch (submitError) {
      setError(submitError.message || 'Erreur lors de l\'envoi de la réponse.')
    } finally {
      setIsReplySubmitting(false)
    }
  }

  const selectedContactMessage = contactMessages.find((item) => item.id === selectedContactMessageId) || null
  const totalMessagesCount = contactMessages.length

  const openThread = (contactMessageId) => {
    setSelectedContactMessageId(contactMessageId)
    setIsThreadOpen(true)
  }

  // --- Publications handlers ---
  const validatePublication = (form) => {
    const errors = {}
    if (!form.titreFr.trim()) errors.titreFr = 'Le titre FR est obligatoire.'
    if (!form.titreEn.trim()) errors.titreEn = 'Le titre EN est obligatoire.'
    if (!form.categorieFr.trim()) errors.categorieFr = 'La catégorie FR est obligatoire.'
    if (!form.descriptionFr.trim()) errors.descriptionFr = 'La description FR est obligatoire.'
    if (!form.datePublication) errors.datePublication = 'La date est obligatoire.'
    return errors
  }

  const handlePublicationChange = (event) => {
    const { name, value, type, checked } = event.target
    const val = type === 'checkbox' ? checked : value
    const updatedForm = { ...publicationForm, [name]: val }
    setPublicationForm(updatedForm)
    setPublicationTouched(prev => ({ ...prev, [name]: true }))
    setPublicationErrors(validatePublication(updatedForm))
  }

  const resetPublicationForm = () => {
    setPublicationForm(emptyPublicationForm)
    setPublicationFormLanguage(resolvedLanguage.startsWith('en') ? 'en' : 'fr')
    setEditingPublicationId(null)
    setPublicationErrors({})
    setPublicationTouched({})
  }

  const handleSubmitPublication = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const errors = validatePublication(publicationForm)
    setPublicationErrors(errors)

    // Mark all fields as touched
    const touched = {}
    Object.keys(publicationForm).forEach(key => touched[key] = true)
    setPublicationTouched(touched)

    if (Object.keys(errors).length > 0) {
      return false
    }

    const url = editingPublicationId ? `/api/publications/${editingPublicationId}` : '/api/publications'
    const method = editingPublicationId ? 'PUT' : 'POST'

    const normalizeTextField = (value) => String(value || '').trim()

    const payload = {
      titreFr: normalizeTextField(publicationForm.titreFr),
      titreEn: normalizeTextField(publicationForm.titreEn),
      categorieFr: normalizeTextField(publicationForm.categorieFr),
      categorieEn: normalizeTextField(publicationForm.categorieEn),
      imageUrl: normalizeTextField(publicationForm.imageUrl),
      descriptionFr: normalizeTextField(publicationForm.descriptionFr),
      descriptionEn: normalizeTextField(publicationForm.descriptionEn),
      datePublication: publicationForm.datePublication || null,
      aLaUne: Boolean(publicationForm.aLaUne)
    }

    try {
      const response = await fetch(url, { method, headers: getAuthHeaders(), body: JSON.stringify(payload) })
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.message || 'Erreur de sauvegarde de la publication.')
      setSuccess(editingPublicationId ? 'Publication modifiée avec succès.' : 'Publication ajoutée avec succès.')
      resetPublicationForm()
      await loadData()
      return true
    } catch (submitError) {
      setError(submitError.message || 'Erreur publication.')
      return false
    }
  }

  const handleEditPublication = (pub) => {
    setPublicationForm({
      titreFr: pub.titreFr || '',
      titreEn: pub.titreEn || '',
      categorieFr: pub.categorieFr || '',
      categorieEn: pub.categorieEn || '',
      imageUrl: pub.imageUrl || '',
      descriptionFr: pub.descriptionFr || '',
      descriptionEn: pub.descriptionEn || '',
      datePublication: pub.datePublication || '',
      aLaUne: pub.aLaUne || false
    })
    setPublicationFormLanguage(resolvedLanguage.startsWith('en') ? 'en' : 'fr')
    setEditingPublicationId(pub.id)
  }

  const handleDeletePublication = async (pubId) => {
    setError('')
    setSuccess('')
    try {
      const response = await fetch(`/api/publications/${pubId}`, { method: 'DELETE', headers: getAuthHeaders() })
      if (!response.ok) throw new Error('Impossible de supprimer la publication.')
      setSuccess('Publication supprimée avec succès.')
      await loadData()
      return true
    } catch (deleteError) {
      setError(deleteError.message || 'Erreur suppression publication.')
      return false
    }
  }

  // --- Agences handlers ---
  const validateAgence = (form) => {
    const errors = {}
    if (!form.ville.trim()) errors.ville = 'La ville est obligatoire.'
    if (!form.adresse.trim()) errors.adresse = 'L\'adresse est obligatoire.'
    if (!form.sotadmin.trim()) errors.sotadmin = 'Le nom de l\'agent est obligatoire.'
    if (!form.emailSotadmin.trim()) {
      errors.emailSotadmin = 'L\'email est obligatoire.'
    } else if (!/\S+@\S+\.\S+/.test(form.emailSotadmin)) {
      errors.emailSotadmin = 'Format d\'email invalide.'
    }

    if (form.telephone.trim()) {
      const phoneCheck = validatePhoneNumberOrEmpty(form.telephone)
      if (!phoneCheck.isValid) errors.telephone = phoneCheck.error
    }

    return errors
  }

  const handleAgenceChange = (event) => {
    const { name, value } = event.target
    const updatedForm = { ...agenceForm, [name]: value }
    setAgenceForm(updatedForm)
    setAgenceTouched(prev => ({ ...prev, [name]: true }))
    setAgenceErrors(validateAgence(updatedForm))
  }

  const resetAgenceForm = () => {
    setAgenceForm(emptyAgenceForm)
    setEditingAgenceId(null)
    setAgenceErrors({})
    setAgenceTouched({})
  }

  const handleSubmitAgence = async (event) => {
    event.preventDefault()
    setAgenceError('')
    setAgenceSuccess('')

    const errors = validateAgence(agenceForm)
    setAgenceErrors(errors)

    // Mark all fields as touched to show errors
    const touched = {}
    Object.keys(agenceForm).forEach(key => touched[key] = true)
    setAgenceTouched(touched)

    if (Object.keys(errors).length > 0) {
      return false
    }

    const url = editingAgenceId ? `/api/agences/${editingAgenceId}` : '/api/agences'
    const method = editingAgenceId ? 'PUT' : 'POST'

    // Final phone cleaning
    const phoneCheck = validatePhoneNumberOrEmpty(agenceForm.telephone)
    const payload = {
      ...agenceForm,
      telephone: phoneCheck.isValid ? phoneCheck.value : agenceForm.telephone
    }

    try {
      const response = await fetch(url, { method, headers: getAuthHeaders(), body: JSON.stringify(payload) })
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.message || 'Erreur de sauvegarde de l\'agence.')
      const msg = editingAgenceId ? 'Agence modifiée avec succès.' : 'Agence ajoutée avec succès.'
      setAgenceSuccess(msg)
      setSuccess(msg)
      resetAgenceForm()
      await loadData()
      return true
    } catch (submitError) {
      const m = submitError.message || 'Erreur agence.'
      setAgenceError(m)
      setError(m)
      return false
    }
  }

  const handleEditAgence = (agence) => {
    setAgenceForm({
      nomAgence: agence.nomAgence || '',
      ville: agence.ville || '',
      adresse: agence.adresse || '',
      telephone: agence.telephone || '',
      horaires: agence.horaires || '',
      sotadmin: agence.sotadmin || '',
      emailSotadmin: agence.emailSotadmin || '',
      password: '',
      roleSotadmin: 'AGENT'
    })
    setEditingAgenceId(agence.id)
  }

  const handleDeleteAgence = async (agenceId) => {
    setAgenceError('')
    setAgenceSuccess('')
    try {
      const response = await fetch(`/api/agences/${agenceId}`, { method: 'DELETE', headers: getAuthHeaders() })
      if (!response.ok) throw new Error('Impossible de supprimer l\'agence.')
      const msg = 'Agence supprimée avec succès.'
      setAgenceSuccess(msg)
      setSuccess(msg)
      await loadData()
      return true
    } catch (deleteError) {
      const m = deleteError.message || 'Erreur suppression agence.'
      setAgenceError(m)
      setError(m)
      return false
    }
  }

  const closeAgenceModal = () => {
    setIsAgenceModalOpen(false)
    setAgenceError('')
    setAgenceErrors({})
    setAgenceTouched({})
    resetAgenceForm()
    setEditingAgenceId(null)
  }

  // --- Documents handlers ---
  const handleDocumentChange = (event) => {
    const { name, value, files } = event.target
    if (name === 'file') {
      setDocumentForm((prev) => ({ ...prev, file: files[0] }))
    } else {
      setDocumentForm((prev) => ({ ...prev, [name]: value }))
    }
  }

  const resetDocumentForm = () => {
    setDocumentForm(emptyDocumentForm)
    setEditingDocumentId(null)
  }

  const handleSubmitDocument = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const normalizedTypeDocument = normalizeDocumentTypeCode(documentForm.typeDocument)

    if (!normalizedTypeDocument) {
      setError('Le type de document est obligatoire.')
      return false
    }

    if (!editingDocumentId && !documentForm.file) {
      setError('Le fichier PDF est obligatoire.')
      return false
    }

    const formData = new FormData()
    formData.append('typeDocument', normalizedTypeDocument)
    if (documentForm.file) {
      if (documentForm.file.type !== 'application/pdf') {
        setError('Seul le format PDF est accepté.')
        return false
      }
      formData.append('file', documentForm.file)
    }

    const url = editingDocumentId ? `/api/documents/${editingDocumentId}` : '/api/documents'
    const method = editingDocumentId ? 'PUT' : 'POST'

    const token = localStorage.getItem('token')

    try {
      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.message || 'Erreur de sauvegarde du document.')

      setSuccess(editingDocumentId ? 'Document modifié avec succès.' : 'Document ajouté avec succès.')
      resetDocumentForm()
      await loadData()
      return true
    } catch (submitError) {
      setError(submitError.message || 'Erreur document.')
      return false
    }
  }

  const handleEditDocument = (doc) => {
    setDocumentForm({
      typeDocument: normalizeDocumentTypeCode(doc.typeDocument),
      file: null
    })
    setEditingDocumentId(doc.id)
  }

  const handleDeleteDocument = async (docId) => {
    setError('')
    setSuccess('')
    try {
      const response = await fetch(`/api/documents/${docId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      })
      if (!response.ok) throw new Error('Impossible de supprimer le document.')
      setSuccess('Document supprimé avec succès.')
      await loadData()
      return true
    } catch (deleteError) {
      setError(deleteError.message || 'Erreur suppression document.')
      return false
    }
  }

  // Validate email form
  const validateEmailForm = (email) => {
    const errors = {}
    if (!email.trim()) {
      errors.email = 'L\'email est obligatoire.'
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = 'Format d\'email invalide.'
    }
    return errors
  }

  // Validate password form — all three fields are always required
  const validatePasswordForm = (form) => {
    const errors = {}
    const hasCurrentPassword = form.currentPassword.trim().length > 0
    const hasNewPassword = form.newPassword.trim().length > 0
    const hasConfirmNewPassword = form.confirmNewPassword.trim().length > 0

    if (!hasCurrentPassword) {
      errors.currentPassword = t('admin.profile.passwordCurrentRequired')
    }
    if (!hasNewPassword) {
      errors.newPassword = t('admin.profile.newPasswordRequired')
    }
    if (!hasConfirmNewPassword) {
      errors.confirmNewPassword = t('admin.profile.confirmRequired')
    }
    if (hasNewPassword && hasConfirmNewPassword && form.newPassword !== form.confirmNewPassword) {
      errors.confirmNewPassword = t('admin.profile.passwordMismatch')
    }
    if (hasNewPassword && form.newPassword.length < 6) {
      errors.newPassword = t('admin.profile.passwordTooShort')
    }

    return errors
  }

  // Email form handlers
  const handleEmailChange = (event) => {
    const { value } = event.target
    setEmailForm({ email: value })
    setEmailTouched(prev => ({ ...prev, email: true }))
    setEmailErrors(validateEmailForm(value))
  }

  const handleSubmitEmailForm = async (event) => {
    event.preventDefault()
    setEmailError('')
    setEmailSuccess('')

    const errors = validateEmailForm(emailForm.email)
    setEmailErrors(errors)
    setEmailTouched({ email: true })

    if (Object.keys(errors).length > 0) {
      return
    }

    setIsEmailSaving(true)

    try {
      const response = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ email: emailForm.email.trim() })
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(data?.message || 'Impossible de mettre a jour l\'email.')
      }

      if (data?.token) {
        localStorage.setItem('token', data.token)
      }
      if (data?.email) {
        localStorage.setItem('userEmail', data.email)
      }

      setAdminProfile(data)
      setEmailForm({ email: data?.email || '' })
      setEmailErrors({})
      setEmailTouched({})
      setEmailSuccess('Email mis a jour avec succes.')
    } catch (submitError) {
      setEmailError(submitError.message || 'Erreur lors de la mise a jour.')
    } finally {
      setIsEmailSaving(false)
    }
  }

  // Password form handlers
  const handlePasswordChange = (event) => {
    const { name, value } = event.target
    const updatedForm = { ...passwordForm, [name]: value }
    setPasswordForm(updatedForm)
    setPasswordTouched(prev => ({ ...prev, [name]: true }))
    setPasswordErrors(validatePasswordForm(updatedForm))
  }

  const handleSubmitPasswordForm = async (event) => {
    event.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')

    const errors = validatePasswordForm(passwordForm)
    setPasswordErrors(errors)

    const touched = {}
    Object.keys(passwordForm).forEach(key => touched[key] = true)
    setPasswordTouched(touched)

    if (Object.keys(errors).length > 0) {
      return
    }

    const payload = {
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
      confirmNewPassword: passwordForm.confirmNewPassword
    }

    setIsPasswordSaving(true)

    try {
      const response = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(data?.message || t('admin.profile.updateError'))
      }

      if (data?.token) {
        localStorage.setItem('token', data.token)
      }

      setAdminProfile(data)
      setPasswordForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' })
      setPasswordErrors({})
      setPasswordTouched({})
      setPasswordSuccess(t('admin.profile.updateSuccess'))
    } catch (submitError) {
      setPasswordError(submitError.message || t('admin.profile.updateError'))
    } finally {
      setIsPasswordSaving(false)
    }
  }

  const handleSinistreTypeChange = (event) => {
    const { name, value } = event.target

    if (name === 'code') {
      setSinistreTypeForm((prev) => ({ ...prev, code: normalizeSinistreTypeCode(value) }))
      return
    }

    setSinistreTypeForm((prev) => ({ ...prev, [name]: value }))
  }

  const resetSinistreTypeForm = () => {
    setSinistreTypeForm(createEmptySinistreTypeForm())
    setEditingSinistreTypeId(null)
  }

  const handleSubmitSinistreType = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!sinistreTypeForm.label.trim() || !sinistreTypeForm.labelEn.trim()) {
      setError('Les libelles FR et EN du type de sinistre sont obligatoires.')
      return false
    }

    const normalizeTextField = (value) => String(value || '').trim()
    const normalizeRawField = (value) => String(value || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .trim()

    const payload = {
      code: normalizeSinistreTypeCode(sinistreTypeForm.code || sinistreTypeForm.label),
      label: sinistreTypeForm.label.trim(),
      labelEn: sinistreTypeForm.labelEn.trim(),
      pageKicker: normalizeTextField(sinistreTypeForm.pageKicker),
      pageKickerEn: normalizeTextField(sinistreTypeForm.pageKickerEn),
      heroTitle: normalizeTextField(sinistreTypeForm.heroTitle),
      heroTitleEn: normalizeTextField(sinistreTypeForm.heroTitleEn),
      heroTag: normalizeTextField(sinistreTypeForm.heroTag),
      heroTagEn: normalizeTextField(sinistreTypeForm.heroTagEn),
      heroHeadline: normalizeTextField(sinistreTypeForm.heroHeadline),
      heroHeadlineEn: normalizeTextField(sinistreTypeForm.heroHeadlineEn),
      heroDescription: normalizeTextField(sinistreTypeForm.heroDescription),
      heroDescriptionEn: normalizeTextField(sinistreTypeForm.heroDescriptionEn),
      heroImageUrl: normalizeTextField(sinistreTypeForm.heroImageUrl),
      guaranteesTitle: normalizeTextField(sinistreTypeForm.guaranteesTitle),
      guaranteesTitleEn: normalizeTextField(sinistreTypeForm.guaranteesTitleEn),
      guaranteesRaw: normalizeRawField(sinistreTypeForm.guaranteesRaw),
      guaranteesRawEn: normalizeRawField(sinistreTypeForm.guaranteesRawEn),
      servicesKicker: normalizeTextField(sinistreTypeForm.servicesKicker),
      servicesKickerEn: normalizeTextField(sinistreTypeForm.servicesKickerEn),
      servicesTitle: normalizeTextField(sinistreTypeForm.servicesTitle),
      servicesTitleEn: normalizeTextField(sinistreTypeForm.servicesTitleEn),
      servicesRaw: normalizeRawField(sinistreTypeForm.servicesRaw),
      servicesRawEn: normalizeRawField(sinistreTypeForm.servicesRawEn),
      flowKicker: normalizeTextField(sinistreTypeForm.flowKicker),
      flowKickerEn: normalizeTextField(sinistreTypeForm.flowKickerEn),
      flowTitle: normalizeTextField(sinistreTypeForm.flowTitle),
      flowTitleEn: normalizeTextField(sinistreTypeForm.flowTitleEn),
      stepsRaw: normalizeRawField(sinistreTypeForm.stepsRaw),
      stepsRawEn: normalizeRawField(sinistreTypeForm.stepsRawEn),
      statsTitle: normalizeTextField(sinistreTypeForm.statsTitle),
      statsTitleEn: normalizeTextField(sinistreTypeForm.statsTitleEn),
      statsDescription: normalizeTextField(sinistreTypeForm.statsDescription),
      statsDescriptionEn: normalizeTextField(sinistreTypeForm.statsDescriptionEn),
      statsRaw: normalizeRawField(sinistreTypeForm.statsRaw),
      statsRawEn: normalizeRawField(sinistreTypeForm.statsRawEn)
    }

    const url = editingSinistreTypeId ? `/api/sinistre-types/${editingSinistreTypeId}` : '/api/sinistre-types'
    const method = editingSinistreTypeId ? 'PUT' : 'POST'

    try {
      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(data?.message || 'Erreur de sauvegarde du type de sinistre.')
      }

      setSuccess(editingSinistreTypeId ? 'Type de sinistre modifie avec succes.' : 'Type de sinistre ajoute avec succes.')
      resetSinistreTypeForm()
      await loadData()
      return true
    } catch (submitError) {
      setError(submitError.message || 'Erreur type de sinistre.')
      return false
    }
  }

  const handleEditSinistreType = (typeItem) => {
    setSinistreTypeForm(createSinistreTypeFormFromItem(typeItem))
    setEditingSinistreTypeId(typeItem.id)
  }

  const handleDeleteSinistreType = async (typeId) => {
    setError('')
    setSuccess('')

    try {
      const response = await fetch(`/api/sinistre-types/${typeId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      })

      if (!response.ok) {
        throw new Error('Impossible de supprimer le type de sinistre.')
      }

      setSuccess('Type de sinistre supprime avec succes.')
      await loadData()
      return true
    } catch (deleteError) {
      setError(deleteError.message || 'Erreur suppression type de sinistre.')
      return false
    }
  }

  const filteredSinistreTypes = sinistreTypes.filter((typeItem) => {
    const term = sinistreTypeSearchTerm.trim().toLowerCase()
    if (!term) {
      return true
    }

    return [typeItem.code, typeItem.label, typeItem.labelEn]
      .concat([typeItem.pageKicker, typeItem.pageKickerEn, typeItem.heroTitle, typeItem.heroTitleEn])
      .some((value) => String(value || '').toLowerCase().includes(term))
  })

  const filteredContrats = contrats.filter((contrat) => {
    const term = contratSearchTerm.trim().toLowerCase()
    if (!term) {
      return true
    }

    return [contrat.numeroContrat, contrat.cin, contrat.typeContrat, contrat.codeContrat]
      .some((value) => String(value || '').toLowerCase().includes(term))
  })

  const getUtilisateurAgencyVilles = (utilisateur) => {
    const cin = String(utilisateur?.cin || '').trim()
    if (!cin) {
      return []
    }

    const linkedAgencyNames = contrats
      .filter((contrat) => String(contrat?.cin || '').trim() === cin)
      .map((contrat) => String(contrat?.nomAgence || '').trim())
      .filter(Boolean)

    if (linkedAgencyNames.length === 0) {
      return []
    }

    const citySet = new Set(
      agences
        .filter((agence) => linkedAgencyNames.includes(String(agence?.nomAgence || '').trim()))
        .map((agence) => String(agence?.ville || '').trim().toLowerCase())
        .filter(Boolean)
    )

    return [...citySet]
  }

  const filteredUtilisateurs = utilisateurs.filter((utilisateur) => {
    const term = userCinSearchTerm.trim().toLowerCase()
    const matchesSearch = !term || String(utilisateur.cin || '').toLowerCase().includes(term)

    const matchesAgenceVille = !userAgenceVilleFilter
      || getUtilisateurAgencyVilles(utilisateur).includes(userAgenceVilleFilter.toLowerCase())

    return matchesSearch && matchesAgenceVille
  })

  const filteredPublications = publications.filter((publication) => {
    const term = publicationSearchTerm.trim().toLowerCase()
    if (!term) {
      return true
    }

    return [
      publication.titreFr,
      publication.titreEn,
      publication.categorieFr,
      publication.categorieEn,
      publication.descriptionFr,
      publication.descriptionEn
    ]
      .some((value) => String(value || '').toLowerCase().includes(term))
  })

  const filteredAgences = agences.filter((agence) => {
    const matchesVille = !agenceVilleFilter || agence.ville === agenceVilleFilter

    return matchesVille
  })

  const filteredDocuments = documents.filter((doc) => {
    const term = documentSearchTerm.trim().toLowerCase()
    if (!term) return true
    const documentTypeCode = getDocumentTypeLabel(doc.typeDocument)
    return [doc.typeDocument, documentTypeCode, doc.fileName]
      .some((v) => String(v || '').toLowerCase().includes(term))
  })

  const getRoleLabel = (utilisateur) => {
    const rawRole = utilisateur?.role || utilisateur?.roles?.[0] || 'UTILISATEUR'
    const normalizedRole = String(rawRole).replace('ROLE_', '').toUpperCase()

    if (normalizedRole === 'ADMIN') {
      return t('admin.status.administrator')
    }

    return t('admin.status.user')
  }

  const getStatusLabel = (status) => {
    const normalized = String(status || 'NON_VERIFIE').toUpperCase()
    if (normalized === 'VERIFIE' || normalized === 'ACTIF') {
      return t('admin.status.verified')
    }
    return t('admin.status.notVerified')
  }

  const pendingAccountsCount = utilisateurs.filter((utilisateur) => {
    const status = String(utilisateur?.statutCompte || '').toUpperCase();
    return status === 'NON_VERIFIE' || (status !== 'VERIFIE' && status !== 'ACTIF');
  }).length;
  const contratsGeresCount = contrats.length
  const verifiedContratsCount = contrats.filter((contrat) => {
    const status = String(contrat?.statut || '').toUpperCase()
    return status === 'VERIFIE' || status === 'ACTIF'
  }).length
  const agencesCount = agences.length
  const dashboardContrats = contrats.slice(0, 4)
  const dashboardAgences = agences.slice(0, 4)

  const statusDist = contrats.reduce((acc, c) => {
    const s = String(c?.statut || 'INCONNU').toUpperCase()
    acc[s] = (acc[s] || 0) + 1
    return acc
  }, {})
  const pieData = Object.keys(statusDist).map(k => ({ name: k, value: statusDist[k] }))
  const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

  const monthNames = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc']
  const lineData = monthNames.map((m, i) => {
    const count = Math.max(1, Math.floor(contrats.length / 10) + (i % 4 === 0 ? 3 : 0) - (i % 3 === 0 ? 1 : 0))
    return { name: m, contrats: count }
  })

  const agencyDist = contrats.reduce((acc, c) => {
    const ag = c?.nomAgence || 'Sans agence'
    acc[ag] = (acc[ag] || 0) + 1
    return acc
  }, {})
  const sortedAgencies = Object.keys(agencyDist).map(k => ({ name: k, contrats: agencyDist[k] })).sort((a, b) => b.contrats - a.contrats)
  const barData = sortedAgencies.slice(0, 6)

  const adminSections = [
    { key: 'dashboard', label: t('admin.sidebar.dashboard') },
    { key: 'profile', label: t('admin.sidebar.myAccount') },
    { key: 'contrats', label: t('admin.sidebar.contracts') },
    { key: 'utilisateurs', label: t('admin.sidebar.users') },
    { key: 'sinistreTypes', label: t('admin.sidebar.sinistreTypes') },
    { key: 'publications', label: t('admin.sidebar.publications') },
    { key: 'agences', label: t('admin.sidebar.agencies') },
    { key: 'documents', label: t('admin.sidebar.documents') },
    { key: 'messages', label: t('admin.sidebar.messages') }
  ]

  const getSectionIcon = (sectionKey) => {
    switch (sectionKey) {
      case 'dashboard':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 11.2L12 5l7 6.2v7.3a1 1 0 0 1-1 1h-4.5v-5h-3v5H6a1 1 0 0 1-1-1v-7.3z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'contrats':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="5" y="4" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
            <path d="M8 9h8M8 13h8M8 17h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        )
      case 'utilisateurs':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M5.8 19.2c1.5-2.3 3.8-3.5 6.2-3.5s4.7 1.2 6.2 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        )
      case 'publications':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 7.5a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 19 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 16.5v-9z" stroke="currentColor" strokeWidth="1.8" />
            <path d="M8 9h8M8 12h8M8 15h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        )
      case 'agences':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 20s6-4.9 6-9a6 6 0 1 0-12 0c0 4.1 6 9 6 9z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="12" cy="11" r="2.1" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        )
      case 'messages':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 7.8A2.8 2.8 0 0 1 6.8 5h10.4A2.8 2.8 0 0 1 20 7.8v6.4a2.8 2.8 0 0 1-2.8 2.8H11l-3.8 2.8c-.7.5-1.7 0-1.7-.9V17H6.8A2.8 2.8 0 0 1 4 14.2V7.8z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'sinistreTypes':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 7h12M6 12h12M6 17h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="17" cy="17" r="3" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        )
      case 'profile':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M5.8 19.2c1.5-2.3 3.8-3.5 6.2-3.5s4.7 1.2 6.2 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        )
      case 'documents':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" stroke="currentColor" strokeWidth="1.8" />
            <path d="M9 7h6M9 11h6M9 15h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        )
      default:
        return null
    }
  }

  const activeSectionLabel = adminSections.find((section) => section.key === activeAdminSection)?.label || t('admin.sidebar.dashboard')

  return (
    <main className="admin-page">
      <aside
        className={`admin-sidebar ${isSidebarHoverOpen ? 'is-hover-open' : ''}`}
        onMouseEnter={() => setIsSidebarHoverOpen(true)}
        onMouseLeave={() => setIsSidebarHoverOpen(false)}
      >
        <div className="admin-sidebar-header">
          <a className="admin-sidebar-logo" href="/">
            <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <circle cx="20" cy="20" r="18" fill="#86dfdf" opacity="0.15" />
              <path d="M20 10V30M10 20H30" stroke="#00cccc" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>AssurGo</span>
          </a>
        </div>

        <nav className="admin-side-nav" aria-label={t('admin.header.mainNav')}>
          {/* Tableau de bord */}
          <button
            type="button"
            className={`admin-side-btn ${activeAdminSection === 'dashboard' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveAdminSection('dashboard')
              setIsHamburgerOpen(false)
              setIsGestionOpen(false)
              setIsConsultationOpen(false)
            }}
          >
            <span className="admin-side-icon">{getSectionIcon('dashboard')}</span>
            <span className="admin-side-label">{t('admin.sidebar.dashboard')}</span>
          </button>

          {/* Groupe Gestion */}
          <div className="admin-side-group">
            <div
              className={`admin-side-nav-toggle ${['agences', 'publications', 'documents', 'sinistreTypes'].includes(activeAdminSection) ? 'is-active' : ''} ${isGestionOpen ? 'is-open' : ''}`}
              onClick={() => {
                setIsGestionOpen(!isGestionOpen)
                setIsConsultationOpen(false)
              }}
            >
              <span>{t('admin.sidebar.management')}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>

            <div className={`admin-side-dropdown-list ${isGestionOpen ? 'is-open' : ''}`}>
              {[
                { key: 'agences', label: t('admin.sidebar.agencies') },
                { key: 'publications', label: t('admin.sidebar.publications') },
                { key: 'documents', label: t('admin.sidebar.documents') },
                { key: 'sinistreTypes', label: t('admin.sidebar.sinistreTypes') }
              ].map(item => (
                <button
                  key={item.key}
                  type="button"
                  className={`admin-side-dropdown-item ${activeAdminSection === item.key ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveAdminSection(item.key)
                    setIsHamburgerOpen(false)
                  }}
                >
                  <span className="admin-side-icon">{getSectionIcon(item.key)}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Groupe Consultations */}
          <div className="admin-side-group">
            <div
              className={`admin-side-nav-toggle ${['contrats', 'utilisateurs'].includes(activeAdminSection) ? 'is-active' : ''} ${isConsultationOpen ? 'is-open' : ''}`}
              onClick={() => {
                setIsConsultationOpen(!isConsultationOpen)
                setIsGestionOpen(false)
              }}
            >
              <span>{t('admin.sidebar.consultations')}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>

            <div className={`admin-side-dropdown-list ${isConsultationOpen ? 'is-open' : ''}`}>
              {[
                { key: 'contrats', label: t('admin.sidebar.contracts') },
                { key: 'utilisateurs', label: t('admin.sidebar.users') }
              ].map(item => (
                <button
                  key={item.key}
                  type="button"
                  className={`admin-side-dropdown-item ${activeAdminSection === item.key ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveAdminSection(item.key)
                    setIsHamburgerOpen(false)
                  }}
                >
                  <span className="admin-side-icon">{getSectionIcon(item.key)}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <button
            type="button"
            className={`admin-side-btn ${activeAdminSection === 'messages' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveAdminSection('messages')
              setIsHamburgerOpen(false)
              setIsGestionOpen(false)
              setIsConsultationOpen(false)
            }}
            style={{ marginTop: '0.4rem' }}
          >
            <span className="admin-side-icon">{getSectionIcon('messages')}</span>
            <span className="admin-side-label">{t('admin.sidebar.agencyMessages')}</span>
            {chatUnreadCount > 0 && (
              <span className="admin-side-badge">{chatUnreadCount > 9 ? '9+' : chatUnreadCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`admin-side-btn ${activeAdminSection === 'profile' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveAdminSection('profile')
              setIsHamburgerOpen(false)
              setIsGestionOpen(false)
              setIsConsultationOpen(false)
            }}
            style={{ marginTop: '0.4rem' }}
          >
            <span className="admin-side-icon">{getSectionIcon('profile')}</span>
            <span className="admin-side-label">{t('admin.sidebar.myAccount')}</span>
          </button>
        </nav>




        <div className="admin-sidebar-bottom">
          <button
            type="button"
            className="admin-logout-btn"
            onClick={() => {
              localStorage.removeItem('token')
              localStorage.removeItem('userEmail')
              localStorage.removeItem('userDisplayName')
              localStorage.removeItem('userRole')
              window.location.href = '/se-connecter'
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4a7 7 0 10-14 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{t('common.logout')}</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-header">
          <div className="admin-header-left">
            <button
              type="button"
              className="admin-header-hamburger"
              onClick={() => setIsHamburgerOpen(!isHamburgerOpen)}
              onMouseEnter={() => setIsSidebarHoverOpen(true)}
              aria-label="Menu sections"
              aria-expanded={isHamburgerOpen}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <h1 className="admin-header-title">{activeSectionLabel}</h1>
          </div>

          <div className="admin-header-right">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              title={theme === 'light' ? t('common.switchDark') : t('common.switchLight')}
              aria-label="Toggle theme"
              style={{
                background: 'none',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'var(--text-primary)',
                transition: 'all 0.2s',
                marginRight: '1rem'
              }}
            >
              {theme === 'light' ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '20px', height: '20px' }}>
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '20px', height: '20px' }}>
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="4.22" x2="19.78" y2="5.64" />
                </svg>
              )}
            </button>
            <div className="lang-switcher" style={{ marginRight: '0.75rem' }}>
              <button
                type="button"
                className={resolvedLanguage.startsWith('fr') ? 'active' : ''}
                onClick={() => i18n.changeLanguage('fr')}
              >
                FR
              </button>
              <button
                type="button"
                className={resolvedLanguage.startsWith('en') ? 'active' : ''}
                onClick={() => i18n.changeLanguage('en')}
              >
                EN
              </button>
            </div>
            <button type="button" className="admin-avatar-btn">
              <span className="admin-avatar-badge">AD</span>
            </button>
          </div>

          {isHamburgerOpen && (
            <div className="admin-menu-dropdown-mobile">
              <div className="admin-menu-title">{t('admin.header.mainNav')}</div>

              <button
                type="button"
                className={`admin-menu-item ${activeAdminSection === 'dashboard' ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveAdminSection('dashboard')
                  setIsHamburgerOpen(false)
                }}
              >
                <span className="admin-menu-icon">{getSectionIcon('dashboard')}</span>
                <span className="admin-menu-label">{t('admin.sidebar.dashboard')}</span>
              </button>

              <div className="admin-menu-title">{t('admin.sidebar.management')}</div>
              {['agences', 'publications', 'documents', 'sinistreTypes'].map(key => {
                const section = adminSections.find(s => s.key === key)
                if (!section) return null
                return (
                  <button
                    key={section.key}
                    type="button"
                    className={`admin-menu-item ${activeAdminSection === section.key ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveAdminSection(section.key)
                      setIsHamburgerOpen(false)
                    }}
                  >
                    <span className="admin-menu-icon">{getSectionIcon(section.key)}</span>
                    <span className="admin-menu-label">{section.label}</span>
                  </button>
                )
              })}

              <div className="admin-menu-title">{t('admin.sidebar.consultations')}</div>
              {['contrats', 'utilisateurs'].map(key => {
                const section = adminSections.find(s => s.key === key)
                if (!section) return null
                return (
                  <button
                    key={section.key}
                    type="button"
                    className={`admin-menu-item ${activeAdminSection === section.key ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveAdminSection(section.key)
                      setIsHamburgerOpen(false)
                    }}
                  >
                    <span className="admin-menu-icon">{getSectionIcon(section.key)}</span>
                    <span className="admin-menu-label">{section.label}</span>
                  </button>
                )
              })}

              <div className="admin-menu-title">{t('admin.sidebar.communication')}</div>
              <button
                type="button"
                className={`admin-menu-item ${activeAdminSection === 'messages' ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveAdminSection('messages')
                  setIsHamburgerOpen(false)
                }}
              >
                <span className="admin-menu-icon">{getSectionIcon('messages')}</span>
                <span className="admin-menu-label">{t('admin.sidebar.agencyMessages')}</span>
                {chatUnreadCount > 0 && (
                  <span className="admin-menu-badge">{chatUnreadCount}</span>
                )}
              </button>
              <button
                type="button"
                className={`admin-menu-item ${activeAdminSection === 'profile' ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveAdminSection('profile')
                  setIsHamburgerOpen(false)
                }}
              >
                <span className="admin-menu-icon">{getSectionIcon('profile')}</span>
                <span className="admin-menu-label">{t('admin.sidebar.myAccount')}</span>
              </button>
            </div>
          )}

        </header>

        <div className="admin-content">
          <div className="admin-alerts-container">
            {isLoading ? <p className="admin-alert admin-alert-info">{t('common.loading')}</p> : null}
            {error ? <p className="admin-alert admin-alert-error">{error}</p> : null}
            {success ? <p className="admin-alert admin-alert-success">{success}</p> : null}
          </div>

          {activeAdminSection === 'dashboard' ? (
            <section className="admin-dashboard-shell">
              <h2 className="admin-dashboard-title">{t('admin.dashboard.overview')}</h2>

              <div className="admin-kpi-grid">
                <article className="admin-kpi-card is-blue">
                  <h4>{utilisateurs.length}</h4>
                  <p>{t('admin.dashboard.users')}</p>
                  <small>{t('admin.dashboard.usersTotal')}</small>
                </article>
                <article className="admin-kpi-card is-cyan">
                  <h4>{contratsGeresCount}</h4>
                  <p>{t('admin.dashboard.contracts')}</p>
                  <small>{t('admin.dashboard.allPeriods')}</small>
                </article>
                <article className="admin-kpi-card is-red">
                  <h4>{pendingAccountsCount}</h4>
                  <p>{t('admin.dashboard.toVerify')}</p>
                  <small>{t('admin.dashboard.needAttention')}</small>
                </article>
                <article className="admin-kpi-card is-violet">
                  <h4>{agencesCount}</h4>
                  <p>{t('admin.dashboard.agencies')}</p>
                  <small>{t('admin.dashboard.agenciesTotal')}</small>
                </article>
              </div>

              <div className="admin-dashboard-charts" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                <article className="admin-overview-panel" style={{ padding: '1rem' }}>
                  <h3 style={{ margin: '0 0 1rem', fontSize: '1.2rem', color: 'var(--text-primary)', fontWeight: 800 }}>📈 {t('admin.dashboard.contractsByMonth')}</h3>
                  <div style={{ width: '100%', height: 250 }}>
                    <ResponsiveContainer>
                      <LineChart data={lineData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" opacity={0.5} />
                        <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={12} />
                        <YAxis stroke="var(--text-secondary)" fontSize={12} />
                        <RechartsTooltip contentStyle={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
                        <Line type="monotone" dataKey="contrats" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </article>

                <article className="admin-overview-panel" style={{ padding: '1rem' }}>
                  <h3 style={{ margin: '0 0 1rem', fontSize: '1.2rem', color: 'var(--text-primary)', fontWeight: 800 }}>📊 {t('admin.dashboard.statusDistribution')}</h3>
                  <div style={{ width: '100%', height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                          {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                        </Pie>
                        <RechartsTooltip contentStyle={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
                        <Legend verticalAlign="bottom" height={36} formatter={(val) => <span style={{ color: 'var(--text-secondary)' }}>{val}</span>} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </article>

                <article className="admin-overview-panel" style={{ padding: '1rem' }}>
                  <h3 style={{ margin: '0 0 1rem', fontSize: '1.2rem', color: 'var(--text-primary)', fontWeight: 800 }}>🏢 {t('admin.dashboard.contractsByAgency')}</h3>
                  <div style={{ width: '100%', height: 250 }}>
                    <ResponsiveContainer>
                      <BarChart data={barData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" opacity={0.5} />
                        <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={12} tickFormatter={(val) => val.length > 8 ? val.substring(0, 8) + '...' : val} />
                        <YAxis stroke="var(--text-secondary)" fontSize={12} allowDecimals={false} />
                        <RechartsTooltip contentStyle={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
                        <Bar dataKey="contrats" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </article>
              </div>

              <div className="admin-dashboard-panels" style={{ marginTop: '1rem' }}>
                <article className="admin-overview-panel admin-dashboard-dark-card">
                  <header className="admin-overview-head">
                    <h3>{t('admin.dashboard.lastContracts')}</h3>
                  </header>

                  <div className="admin-table-wrap" style={{ margin: 0, border: 'none', borderRadius: 0, boxShadow: 'none' }}>
                    <table className="admin-data-table" style={{ margin: 0 }}>
                      <thead>
                        <tr>
                          <th>{t('admin.fields.number').toUpperCase()}</th>
                          <th>{t('admin.fields.cin').toUpperCase()}</th>
                          <th>{t('admin.fields.status').toUpperCase()}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboardContrats.map((contrat) => (
                          <tr key={contrat.id}>
                            <td><strong>{contrat.numeroContrat || t('admin.dashboard.contractNoNum')}</strong></td>
                            <td>{contrat.cin || '-'}</td>
                            <td>
                              <span className={`admin-status-pill ${String(contrat.statut || '').toUpperCase() === 'ACTIF' ? 'history-status-open' : 'history-status-closed'}`}>
                                {String(contrat.statut || '').toUpperCase() === 'ACTIF' ? t('admin.dashboard.active') : t('admin.dashboard.toProcess')}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {dashboardContrats.length === 0 ? <p className="auth-switch">{t('admin.dashboard.noRecentContracts')}</p> : null}
                  </div>

                  <footer className="admin-overview-foot">
                    <span>{t('profile.contracts.status')} {t('admin.dashboard.verified')}</span>
                    <strong>{verifiedContratsCount}/{contratsGeresCount}</strong>
                  </footer>
                </article>

                <article className="admin-overview-panel admin-dashboard-dark-card">
                  <header className="admin-overview-head">
                    <h3>{t('admin.dashboard.recentAgencies')}</h3>
                  </header>

                  <div className="admin-table-wrap" style={{ margin: 0, border: 'none', borderRadius: 0, boxShadow: 'none' }}>
                    <table className="admin-data-table" style={{ margin: 0 }}>
                      <thead>
                        <tr>
                          <th>{t('admin.fields.agency').toUpperCase()}</th>
                          <th>{t('admin.fields.city').toUpperCase()}</th>
                          <th>{t('admin.fields.phone').toUpperCase()}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboardAgences.map((agence) => (
                          <tr key={agence.id}>
                            <td>
                              <div className="admin-user-cell">
                                <span
                                  className="admin-user-avatar"
                                  style={{ backgroundColor: getAvatarColor(agence.nomAgence || agence.id) }}
                                >
                                  {getAvatarLabel(agence.nomAgence, '')}
                                </span>
                                <span>{agence.nomAgence || '-'}</span>
                              </div>
                            </td>
                            <td>{agence.ville || '-'}</td>
                            <td>{agence.telephone || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {dashboardAgences.length === 0 ? <p className="auth-switch">{t('admin.dashboard.noRecentAgencies')}</p> : null}
                  </div>

                  <footer className="admin-overview-metrics" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                    <div>
                      <strong>{agences.length}</strong>
                      <span>{t('admin.dashboard.totalAgencies')}</span>
                    </div>
                    <div>
                      <strong>{new Set(agences.map(a => a.ville).filter(Boolean)).size}</strong>
                      <span>{t('admin.dashboard.citiesCovered')}</span>
                    </div>
                  </footer>
                </article>
              </div>
            </section>
          ) : null}

          {activeAdminSection === 'contrats' ? (
            <section className="section admin-block admin-dark-gray-block">
              <div className="admin-table-toolbar">
                <h2>{t('admin.sidebar.contracts')}</h2>
                <div className="admin-table-toolbar-right">
                  <input
                    type="text"
                    className="admin-table-search"
                    placeholder={t('admin.table.search')}
                    value={contratSearchTerm}
                    onChange={(event) => setContratSearchTerm(event.target.value)}
                  />
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>{t('admin.fields.agency').toUpperCase()}</th>
                      <th>{t('admin.fields.number').toUpperCase()}</th>
                      <th>{t('admin.fields.cin').toUpperCase()}</th>
                      <th>{t('admin.fields.type').toUpperCase()}</th>
                      <th>{t('admin.fields.status').toUpperCase()}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredContrats.map((contrat) => (
                      <tr key={contrat.id}>
                        <td>{contrat.nomAgence || <span style={{ color: '#4a5568', fontStyle: 'italic' }}>-</span>}</td>
                        <td>{contrat.numeroContrat || '-'}</td>
                        <td>{contrat.cin || '-'}</td>
                        <td>{contrat.typeContrat || '-'}</td>
                        <td>
                          <span className={`admin-status-pill ${getStatusClass(contrat.statut)}`}>
                            {contrat.statut || t('common.unknown')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {contrats.length === 0 ? <p className="auth-switch">{t('admin.table.noContractFound')}</p> : null}
                {contrats.length > 0 && filteredContrats.length === 0 ? <p className="auth-switch">{t('admin.table.noContractForSearch')}</p> : null}
              </div>
            </section>
          ) : null}

          {activeAdminSection === 'utilisateurs' ? (
            <section className="section admin-block admin-dark-gray-block">
              <div className="admin-table-toolbar">
                <h2>{t('admin.sidebar.users')}</h2>
                <div className="admin-table-toolbar-right">
                  <select
                    className="admin-table-search"
                    value={userAgenceVilleFilter}
                    onChange={(event) => setUserAgenceVilleFilter(event.target.value)}
                  >
                    <option value="">{t('admin.table.allCities')}</option>
                    {villeOptions.map((ville) => (
                      <option key={ville} value={ville}>{ville}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    className="admin-table-search"
                    placeholder={t('admin.table.searchByCin')}
                    value={userCinSearchTerm}
                    onChange={(event) => setUserCinSearchTerm(event.target.value)}
                  />
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>{t('admin.fields.username').toUpperCase()}</th>
                      <th>{t('admin.fields.cin').toUpperCase()}</th>
                      <th>{t('admin.fields.email').toUpperCase()}</th>
                      <th>{t('admin.fields.phone').toUpperCase()}</th>
                      {/* <th>{t('admin.fields.role').toUpperCase()}</th> */}
                      <th>{t('admin.fields.status').toUpperCase()}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUtilisateurs.map((utilisateur) => (
                      <tr key={utilisateur.id}>
                        <td>
                          <div className="admin-user-cell">
                            <span
                              className="admin-user-avatar"
                              style={{ backgroundColor: getAvatarColor(utilisateur.email || utilisateur.nom || utilisateur.id) }}
                            >
                              {getAvatarLabel(utilisateur.nom, utilisateur.email)}
                            </span>
                            <span>{utilisateur.nom || '-'}</span>
                          </div>
                        </td>
                        <td>{utilisateur.cin || '-'}</td>
                        <td>{utilisateur.email || '-'}</td>
                        <td>{utilisateur.telephone || '-'}</td>
                        {/* <td>
                          <span className="admin-role-pill">{getRoleLabel(utilisateur)}</span>
                        </td> */}
                        <td>
                          <span className={`admin-status-pill ${getStatusClass(utilisateur.statutCompte)}`}>
                            {getStatusLabel(utilisateur.statutCompte)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {utilisateurs.length === 0 ? <p className="auth-switch">{t('admin.table.noUserFound')}</p> : null}
                {utilisateurs.length > 0 && filteredUtilisateurs.length === 0 ? <p className="auth-switch">{t('admin.table.noUserForFilter')}</p> : null}
              </div>
            </section>
          ) : null}

          {activeAdminSection === 'sinistreTypes' ? (
            <section className="section admin-block admin-dark-gray-block">
              <div className="admin-table-toolbar">
                <h2>{t('admin.sidebar.sinistreTypes')}</h2>
                <div className="admin-table-toolbar-right">
                  <button
                    type="button"
                    className="admin-add-btn"
                    onClick={() => {
                      resetSinistreTypeForm()
                      setSinistreTypeFormLanguage('fr')
                      setIsSinistreTypeModalOpen(true)
                    }}
                  >
                    {t('admin.table.add')}
                  </button>
                  <input
                    type="text"
                    className="admin-table-search"
                    placeholder={t('admin.table.search')}
                    value={sinistreTypeSearchTerm}
                    onChange={(event) => setSinistreTypeSearchTerm(event.target.value)}
                  />
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>{t('admin.fields.code').toUpperCase()}</th>
                      <th>{t('admin.fields.label').toUpperCase()}</th>
                      <th>{t('admin.table.actions').toUpperCase()}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSinistreTypes.map((typeItem) => (
                      <tr key={typeItem.id}>
                        <td><strong>{typeItem.code || '-'}</strong></td>
                        <td>{typeItem.label || '-'}</td>
                        <td>
                          <div className="admin-table-actions">
                            <button
                              type="button"
                              className="admin-action-btn admin-action-edit"
                              onClick={() => {
                                handleEditSinistreType(typeItem)
                                setSinistreTypeFormLanguage('fr')
                                setIsSinistreTypeModalOpen(true)
                              }}
                            >
                              {t('admin.table.edit')}
                            </button>
                            <button
                              type="button"
                              className="admin-action-btn admin-action-delete"
                              onClick={() => setSinistreTypeToDelete(typeItem)}
                            >
                              {t('admin.table.delete')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {sinistreTypes.length === 0 ? <p className="auth-switch">{t('admin.table.noSinistreTypeFound')}</p> : null}
                {sinistreTypes.length > 0 && filteredSinistreTypes.length === 0 ? <p className="auth-switch">{t('admin.table.noSinistreTypeForSearch')}</p> : null}
              </div>
            </section>
          ) : null}

          {activeAdminSection === 'profile' ? (
            <div className="admin-profile-container">
              <div className="admin-profile-card">
                {/* ─── FORM 1: EMAIL ─── */}
                <form className="admin-profile-body" onSubmit={handleSubmitEmailForm}>
                  <div className="admin-profile-heading">
                    <div className="admin-profile-avatar">
                      <Mail size={40} />
                    </div>
                    <div className="admin-profile-info">
                      <h2>{t('admin.profile.adminEmail')}</h2>
                      <p>{t('admin.profile.updateAccountSubtitle')}</p>
                    </div>
                  </div>

                  {emailError ? (
                    <div className="admin-modal-error-center" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '20px' }}>
                      <AlertCircle size={18} />
                      {emailError}
                    </div>
                  ) : null}
                  {emailSuccess ? (
                    <div className="admin-modal-success-center" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '20px', background: 'rgba(52, 168, 83, 0.1)', color: '#34a853', padding: '12px', borderRadius: '10px', fontWeight: '700' }}>
                      <CheckCircle2 size={18} />
                      {emailSuccess}
                    </div>
                  ) : null}

                  <div className="admin-profile-form-grid">
                    <div className="admin-field-group admin-span-full">
                      <label>{t('admin.profile.adminEmail')}</label>
                      <div className="admin-field-with-icon">
                        <Mail className="admin-field-icon" size={18} />
                        <input
                          type="email"
                          name="email"
                          value={emailForm.email}
                          onChange={handleEmailChange}
                          required
                          placeholder="admin@example.com"
                          className={emailTouched.email && emailErrors.email ? 'is-invalid' : ''}
                        />
                      </div>
                      {emailTouched.email && emailErrors.email && <span className="field-error">{emailErrors.email}</span>}
                    </div>
                  </div>

                  <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button
                      type="submit"
                      className="admin-modal-btn admin-modal-btn-success"
                      disabled={isEmailSaving}
                      style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px' }}
                    >
                      {isEmailSaving ? t('admin.profile.saving') : (
                        <>
                          <Save size={18} />
                          {t('common.update')} Email
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* ─── FORM 2: PASSWORD ─── */}
              <div className="admin-profile-card" style={{ marginTop: '24px' }}>
                <form className="admin-profile-body" onSubmit={handleSubmitPasswordForm}>
                  <div className="admin-profile-heading">
                    <div className="admin-profile-avatar">
                      <Lock size={40} />
                    </div>
                    <div className="admin-profile-info">
                      <h2>{t('admin.profile.passwordSectionTitle')}</h2>
                      <p>{t('admin.profile.updateAccountSubtitle')}</p>
                    </div>
                  </div>

                  {passwordError ? (
                    <div className="admin-modal-error-center" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '20px' }}>
                      <AlertCircle size={18} />
                      {passwordError}
                    </div>
                  ) : null}
                  {passwordSuccess ? (
                    <div className="admin-modal-success-center" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '20px', background: 'rgba(52, 168, 83, 0.1)', color: '#34a853', padding: '12px', borderRadius: '10px', fontWeight: '700' }}>
                      <CheckCircle2 size={18} />
                      {passwordSuccess}
                    </div>
                  ) : null}

                  <div className="admin-profile-form-grid">
                    <div className="admin-field-group admin-span-full">
                      <label>{t('admin.profile.currentPasswordLabel')}</label>
                      <div className="admin-field-with-icon">
                        <ShieldCheck className="admin-field-icon" size={18} />
                        <input
                          name="currentPassword"
                          type="password"
                          value={passwordForm.currentPassword}
                          onChange={handlePasswordChange}
                          placeholder={t('admin.profile.currentPasswordPlaceholder')}
                          className={passwordTouched.currentPassword && passwordErrors.currentPassword ? 'is-invalid' : ''}
                        />
                      </div>
                      {passwordTouched.currentPassword && passwordErrors.currentPassword ? (
                        <span className="field-error">{passwordErrors.currentPassword}</span>
                      ) : (
                        <p className="admin-field-hint">
                          {t('admin.profile.currentPasswordHint')}
                        </p>
                      )}
                    </div>

                    <div className="admin-field-group">
                      <label>{t('admin.profile.newPassword')}</label>
                      <div className="admin-field-with-icon">
                        <Lock className="admin-field-icon" size={18} />
                        <input
                          name="newPassword"
                          type="password"
                          value={passwordForm.newPassword}
                          onChange={handlePasswordChange}
                          placeholder={t('admin.profile.newPasswordPlaceholder')}
                          className={passwordTouched.newPassword && passwordErrors.newPassword ? 'is-invalid' : ''}
                        />
                      </div>
                      {passwordTouched.newPassword && passwordErrors.newPassword && <span className="field-error">{passwordErrors.newPassword}</span>}
                    </div>

                    <div className="admin-field-group">
                      <label>{t('admin.profile.confirmPassword')}</label>
                      <div className="admin-field-with-icon">
                        <Lock className="admin-field-icon" size={18} />
                        <input
                          name="confirmNewPassword"
                          type="password"
                          value={passwordForm.confirmNewPassword}
                          onChange={handlePasswordChange}
                          placeholder={t('admin.profile.confirmPasswordPlaceholder')}
                          className={passwordTouched.confirmNewPassword && passwordErrors.confirmNewPassword ? 'is-invalid' : ''}
                        />
                      </div>
                      {passwordTouched.confirmNewPassword && passwordErrors.confirmNewPassword && <span className="field-error">{passwordErrors.confirmNewPassword}</span>}
                    </div>
                  </div>

                  <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button
                      type="submit"
                      className="admin-modal-btn admin-modal-btn-success"
                      disabled={isPasswordSaving}
                      style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px' }}
                    >
                      {isPasswordSaving ? t('admin.profile.saving') : (
                        <>
                          <Save size={18} />
                          {t('common.update')} Password
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : null}

          {activeAdminSection === 'messages' ? (
            <div style={{ marginTop: '20px' }}>
              <ChatPage
                targetRoleFilter={['AGENT']}
                onUnreadCountChange={() => loadUnread()}
                showAllAgencies={true}
              />
            </div>
          ) : null}

          {activeAdminSection === 'publications' ? (
            <section className="section admin-block admin-dark-gray-block">
              <div className="admin-table-toolbar">
                <h2>{t('admin.sidebar.publications')}</h2>
                <div className="admin-table-toolbar-right">
                  <button
                    type="button"
                    className="admin-add-btn"
                    onClick={() => {
                      resetPublicationForm()
                      setIsPublicationModalOpen(true)
                    }}
                  >
                    {t('admin.table.add')}
                  </button>
                  <input
                    type="text"
                    className="admin-table-search"
                    placeholder={t('admin.table.search')}
                    value={publicationSearchTerm}
                    onChange={(event) => setPublicationSearchTerm(event.target.value)}
                  />
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>{t('admin.fields.titleFr').toUpperCase()}</th>
                      <th>{t('admin.fields.titleEn').toUpperCase()}</th>
                      <th>{t('admin.fields.categoryFr').toUpperCase()}</th>
                      <th>{t('admin.fields.categoryEn').toUpperCase()}</th>
                      <th>{t('admin.fields.date').toUpperCase()}</th>
                      <th>{t('admin.fields.featured').toUpperCase()}</th>
                      <th>{t('admin.table.actions').toUpperCase()}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPublications.map((publication) => (
                      <tr key={publication.id}>
                        <td>{publication.titreFr || '-'}</td>
                        <td>{publication.titreEn || '-'}</td>
                        <td>{publication.categorieFr || '-'}</td>
                        <td>{publication.categorieEn || '-'}</td>
                        <td>{publication.datePublication ? formatDateTime(publication.datePublication) : '-'}</td>
                        <td>
                          <span className={`admin-status-pill ${publication.aLaUne ? 'history-status-open' : 'history-status-closed'}`}>
                            {publication.aLaUne ? t('admin.yesNo.yes') : t('admin.yesNo.no')}
                          </span>
                        </td>
                        <td>
                          <div className="admin-table-actions">
                            <button
                              type="button"
                              className="admin-action-btn admin-action-edit"
                              onClick={() => {
                                handleEditPublication(publication)
                                setIsPublicationModalOpen(true)
                              }}
                            >
                              {t('admin.table.edit')}
                            </button>
                            <button
                              type="button"
                              className="admin-action-btn admin-action-delete"
                              onClick={() => setPublicationToDelete(publication)}
                            >
                              {t('admin.table.delete')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {publications.length === 0 ? <p className="auth-switch">{t('admin.table.noPublicationFound')}</p> : null}
                {publications.length > 0 && filteredPublications.length === 0 ? <p className="auth-switch">{t('admin.table.noPublicationForSearch')}</p> : null}
              </div>
            </section>
          ) : null}

          {activeAdminSection === 'agences' ? (
            <section className="section admin-block admin-dark-gray-block">
              <div className="admin-table-toolbar">
                <h2>{t('admin.sidebar.agencies')}</h2>
                <div className="admin-table-toolbar-right">
                  <button
                    type="button"
                    className="admin-add-btn"
                    onClick={() => {
                      resetAgenceForm()
                      setIsAgenceModalOpen(true)
                    }}
                  >
                    {t('admin.table.add')}
                  </button>
                  <select
                    className="admin-table-search"
                    value={agenceVilleFilter}
                    onChange={(event) => setAgenceVilleFilter(event.target.value)}
                  >
                    <option value="">{t('admin.table.allCities')}</option>
                    {villeOptions.map((ville) => (
                      <option key={ville} value={ville}>{ville}</option>
                    ))}
                  </select>
                </div>
                {agenceError ? <p className="admin-alert admin-alert-error" style={{ marginTop: '8px' }}>{agenceError}</p> : null}
                {agenceSuccess ? <p className="admin-alert admin-alert-success" style={{ marginTop: '8px' }}>{agenceSuccess}</p> : null}
              </div>

              <div className="admin-table-wrap">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>{t('admin.fields.agency').toUpperCase()}</th>
                      <th>{t('admin.fields.city').toUpperCase()}</th>
                      <th>{t('admin.fields.address').toUpperCase()}</th>
                      <th>{t('admin.fields.phone').toUpperCase()}</th>
                      <th>{t('admin.fields.hours').toUpperCase()}</th>
                      <th>{t('admin.fields.agent').toUpperCase()}</th>
                      <th>{t('admin.fields.agentEmail').toUpperCase()}</th>
                      <th>{t('admin.table.actions').toUpperCase()}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAgences.map((agence) => (
                      <tr key={agence.id}>
                        <td><strong>{agence.nomAgence || '-'}</strong></td>
                        <td>{agence.ville || '-'}</td>
                        <td>{agence.adresse || '-'}</td>
                        <td>{agence.telephone || '-'}</td>
                        <td>{agence.horaires || '-'}</td>
                        <td>{agence.sotadmin || '-'}</td>
                        <td>{agence.emailSotadmin || '-'}</td>
                        <td>
                          <div className="admin-table-actions">
                            <button
                              type="button"
                              className="admin-action-btn admin-action-edit"
                              onClick={() => {
                                handleEditAgence(agence)
                                setIsAgenceModalOpen(true)
                              }}
                            >
                              {t('admin.table.edit')}
                            </button>
                            <button
                              type="button"
                              className="admin-action-btn admin-action-delete"
                              onClick={() => setAgenceToDelete(agence)}
                            >
                              {t('admin.table.delete')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {agences.length === 0 ? <p className="auth-switch">{t('admin.table.noAgencyFound')}</p> : null}
                {agences.length > 0 && filteredAgences.length === 0 ? <p className="auth-switch">{t('admin.table.noAgencyForFilter')}</p> : null}
              </div>
            </section>
          ) : null}

          {activeAdminSection === 'documents' ? (
            <section className="section admin-block admin-dark-gray-block">
              <div className="admin-table-toolbar">
                <h2>{t('admin.sidebar.documents')}</h2>
                <div className="admin-table-toolbar-right">
                  <button
                    type="button"
                    className="admin-add-btn"
                    onClick={() => {
                      resetDocumentForm()
                      setIsDocumentModalOpen(true)
                    }}
                  >
                    {t('admin.table.add')}
                  </button>
                  <input
                    type="text"
                    className="admin-table-search"
                    placeholder={t('admin.table.search')}
                    value={documentSearchTerm}
                    onChange={(event) => setDocumentSearchTerm(event.target.value)}
                  />
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>{t('admin.fields.type').toUpperCase()}</th>
                      <th>{t('admin.fields.file').toUpperCase()}</th>
                      <th>{t('admin.fields.date').toUpperCase()}</th>
                      <th>{t('admin.table.actions').toUpperCase()}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDocuments.map((doc) => (
                      <tr key={doc.id}>
                        <td><strong>{getDocumentTypeLabel(doc.typeDocument)}</strong></td>
                        <td>{doc.fileName || '-'}</td>
                        <td>{doc.dateCreation ? formatDateTime(doc.dateCreation) : '-'}</td>
                        <td>
                          <div className="admin-table-actions">
                            <a
                              href={`/api/documents/${doc.id}/download`}
                              className="admin-action-btn admin-action-edit"
                              style={{ textDecoration: 'none', textAlign: 'center' }}
                            >
                              {t('admin.table.download')}
                            </a>
                            <button
                              type="button"
                              className="admin-action-btn admin-action-edit"
                              onClick={() => {
                                handleEditDocument(doc)
                                setIsDocumentModalOpen(true)
                              }}
                            >
                              {t('admin.table.edit')}
                            </button>
                            <button
                              type="button"
                              className="admin-action-btn admin-action-delete"
                              onClick={() => setDocumentToDelete(doc)}
                            >
                              {t('admin.table.delete')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {documents.length === 0 ? <p className="auth-switch">{t('admin.table.noDocumentFound')}</p> : null}
                {documents.length > 0 && filteredDocuments.length === 0 ? <p className="auth-switch">{t('admin.table.noDocumentForSearch')}</p> : null}
              </div>
            </section>
          ) : null}

        </div>

        {isSinistreTypeModalOpen ? (
          <div className="admin-modal-overlay" onClick={() => setIsSinistreTypeModalOpen(false)}>
            <div className={`admin-modal-card ${editingSinistreTypeId ? 'admin-modal-card-blue' : 'admin-modal-card-success'}`} onClick={(event) => event.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h3>{editingSinistreTypeId ? t('admin.modal.editSinistreType') : t('admin.modal.newSinistreType')}</h3>
                  <p>{editingSinistreTypeId ? t('admin.modal.updateSinistreType') : t('admin.modal.createSinistreType')}</p>
                </div>
                <button type="button" className="admin-modal-close" onClick={() => setIsSinistreTypeModalOpen(false)}>X</button>
              </div>

              <form
                className="admin-modal-body admin-modal-form-grid"
                onSubmit={async (event) => {
                  const isSuccess = await handleSubmitSinistreType(event)
                  if (isSuccess) {
                    setIsSinistreTypeModalOpen(false)
                  }
                }}
              >
                <label>
                  Code
                  <input
                    name="code"
                    value={sinistreTypeForm.code}
                    onChange={handleSinistreTypeChange}
                    placeholder="AUTO"
                  />
                </label>

                <label className="admin-span-full">
                  {t('admin.form.heroImageUrl')}
                  <input
                    name="heroImageUrl"
                    value={sinistreTypeForm.heroImageUrl}
                    onChange={handleSinistreTypeChange}
                    placeholder="https://images.unsplash.com/..."
                  />
                </label>

                <div className="admin-span-full" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {sinistreTypeFormLanguage === 'fr' ? t('admin.form.editingFr') : t('admin.form.editingEn')}
                  </strong>
                  <div className="lang-switcher">
                    <button
                      type="button"
                      className={sinistreTypeFormLanguage === 'fr' ? 'active' : ''}
                      onClick={() => setSinistreTypeFormLanguage('fr')}
                    >
                      FR
                    </button>
                    <button
                      type="button"
                      className={sinistreTypeFormLanguage === 'en' ? 'active' : ''}
                      onClick={() => setSinistreTypeFormLanguage('en')}
                    >
                      EN
                    </button>
                  </div>
                </div>

                {sinistreTypeFormLanguage === 'fr' ? (
                  <>
                    <label>
                      {t('admin.form.labelFr')}
                      <input
                        name="label"
                        value={sinistreTypeForm.label}
                        onChange={handleSinistreTypeChange}
                        required
                        placeholder="Accident automobile"
                      />
                    </label>

                    <label>
                      {t('admin.form.displayNameFr')}
                      <input
                        name="pageKicker"
                        value={sinistreTypeForm.pageKicker}
                        onChange={handleSinistreTypeChange}
                        placeholder="Ma voiture"
                      />
                    </label>

                    <label>
                      {t('admin.form.mainTitleFr')}
                      <input
                        name="heroTitle"
                        value={sinistreTypeForm.heroTitle}
                        onChange={handleSinistreTypeChange}
                        placeholder="Assurance auto simple, rapide et complete"
                      />
                    </label>

                    <label>
                      {t('admin.form.heroTagFr')}
                      <input
                        name="heroTag"
                        value={sinistreTypeForm.heroTag}
                        onChange={handleSinistreTypeChange}
                        placeholder="Protection automobile"
                      />
                    </label>

                    <label>
                      {t('admin.form.subtitleFr')}
                      <input
                        name="heroHeadline"
                        value={sinistreTypeForm.heroHeadline}
                        onChange={handleSinistreTypeChange}
                        placeholder="Roulez en toute tranquillite avec AssurGo"
                      />
                    </label>

                    <label className="admin-span-full">
                      {t('admin.form.descriptionFr')}
                      <textarea
                        name="heroDescription"
                        value={sinistreTypeForm.heroDescription}
                        onChange={handleSinistreTypeChange}
                        rows={3}
                        placeholder="Choisissez une formule adaptee a votre profil..."
                      />
                    </label>

                    <label>
                      {t('admin.form.coverageTitleFr')}
                      <input
                        name="guaranteesTitle"
                        value={sinistreTypeForm.guaranteesTitle}
                        onChange={handleSinistreTypeChange}
                        placeholder="Nos garanties"
                      />
                    </label>

                    <label>
                      {t('admin.form.servicesKickerFr')}
                      <input
                        name="servicesKicker"
                        value={sinistreTypeForm.servicesKicker}
                        onChange={handleSinistreTypeChange}
                        placeholder="Services automobile"
                      />
                    </label>

                    <label className="admin-span-full">
                      {t('admin.form.servicesTitleFr')}
                      <input
                        name="servicesTitle"
                        value={sinistreTypeForm.servicesTitle}
                        onChange={handleSinistreTypeChange}
                        placeholder="Des services penses pour votre mobilite"
                      />
                    </label>

                    <label>
                      {t('admin.form.journeyKickerFr')}
                      <input
                        name="flowKicker"
                        value={sinistreTypeForm.flowKicker}
                        onChange={handleSinistreTypeChange}
                        placeholder="Parcours sinistre"
                      />
                    </label>

                    <label>
                      {t('admin.form.journeyTitleFr')}
                      <input
                        name="flowTitle"
                        value={sinistreTypeForm.flowTitle}
                        onChange={handleSinistreTypeChange}
                        placeholder="Comment traiter votre dossier auto"
                      />
                    </label>

                    <label>
                      {t('admin.form.statsTitleFr')}
                      <input
                        name="statsTitle"
                        value={sinistreTypeForm.statsTitle}
                        onChange={handleSinistreTypeChange}
                        placeholder="Declarer un sinistre automobile"
                      />
                    </label>

                    <label>
                      {t('admin.form.statsDescFr')}
                      <input
                        name="statsDescription"
                        value={sinistreTypeForm.statsDescription}
                        onChange={handleSinistreTypeChange}
                        placeholder="Declarez votre sinistre en ligne..."
                      />
                    </label>

                    <label className="admin-span-full">
                      {t('admin.form.coveragesRawFr')}
                      <textarea
                        name="guaranteesRaw"
                        value={sinistreTypeForm.guaranteesRaw}
                        onChange={handleSinistreTypeChange}
                        rows={5}
                        placeholder="🛡️|Responsabilite civile|Protection essentielle..."
                      />
                    </label>

                    <label className="admin-span-full">
                      {t('admin.form.servicesRawFr')}
                      <textarea
                        name="servicesRaw"
                        value={sinistreTypeForm.servicesRaw}
                        onChange={handleSinistreTypeChange}
                        rows={5}
                        placeholder="Declaration rapide|Declarez votre sinistre...|https://..."
                      />
                    </label>

                    <label className="admin-span-full">
                      {t('admin.form.stepsRawFr')}
                      <textarea
                        name="stepsRaw"
                        value={sinistreTypeForm.stepsRaw}
                        onChange={handleSinistreTypeChange}
                        rows={4}
                        placeholder="01|Declarer en ligne|Remplissez le formulaire..."
                      />
                    </label>

                    <label className="admin-span-full">
                      {t('admin.form.statsRawFr')}
                      <textarea
                        name="statsRaw"
                        value={sinistreTypeForm.statsRaw}
                        onChange={handleSinistreTypeChange}
                        rows={4}
                        placeholder="24/7|Assistance routiere"
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label>
                      Label EN *
                      <input
                        name="labelEn"
                        value={sinistreTypeForm.labelEn}
                        onChange={handleSinistreTypeChange}
                        required
                        placeholder="Car accident"
                      />
                    </label>

                    <label>
                      Display name EN (menu)
                      <input
                        name="pageKickerEn"
                        value={sinistreTypeForm.pageKickerEn}
                        onChange={handleSinistreTypeChange}
                        placeholder="My car"
                      />
                    </label>

                    <label>
                      Main title EN
                      <input
                        name="heroTitleEn"
                        value={sinistreTypeForm.heroTitleEn}
                        onChange={handleSinistreTypeChange}
                        placeholder="Simple, fast and complete car insurance"
                      />
                    </label>

                    <label>
                      Hero tag EN
                      <input
                        name="heroTagEn"
                        value={sinistreTypeForm.heroTagEn}
                        onChange={handleSinistreTypeChange}
                        placeholder="Car protection"
                      />
                    </label>

                    <label>
                      Hero subtitle EN
                      <input
                        name="heroHeadlineEn"
                        value={sinistreTypeForm.heroHeadlineEn}
                        onChange={handleSinistreTypeChange}
                        placeholder="Drive with peace of mind with AssurGo"
                      />
                    </label>

                    <label className="admin-span-full">
                      Hero description EN
                      <textarea
                        name="heroDescriptionEn"
                        value={sinistreTypeForm.heroDescriptionEn}
                        onChange={handleSinistreTypeChange}
                        rows={3}
                        placeholder="Choose a plan that fits your profile..."
                      />
                    </label>

                    <label>
                      Coverage title EN
                      <input
                        name="guaranteesTitleEn"
                        value={sinistreTypeForm.guaranteesTitleEn}
                        onChange={handleSinistreTypeChange}
                        placeholder="Our coverages"
                      />
                    </label>

                    <label>
                      Services kicker EN
                      <input
                        name="servicesKickerEn"
                        value={sinistreTypeForm.servicesKickerEn}
                        onChange={handleSinistreTypeChange}
                        placeholder="Car services"
                      />
                    </label>

                    <label className="admin-span-full">
                      Services title EN
                      <input
                        name="servicesTitleEn"
                        value={sinistreTypeForm.servicesTitleEn}
                        onChange={handleSinistreTypeChange}
                        placeholder="Services designed for your mobility"
                      />
                    </label>

                    <label>
                      Journey kicker EN
                      <input
                        name="flowKickerEn"
                        value={sinistreTypeForm.flowKickerEn}
                        onChange={handleSinistreTypeChange}
                        placeholder="Claim journey"
                      />
                    </label>

                    <label>
                      Journey title EN
                      <input
                        name="flowTitleEn"
                        value={sinistreTypeForm.flowTitleEn}
                        onChange={handleSinistreTypeChange}
                        placeholder="How your car claim is handled"
                      />
                    </label>

                    <label>
                      Stats title EN
                      <input
                        name="statsTitleEn"
                        value={sinistreTypeForm.statsTitleEn}
                        onChange={handleSinistreTypeChange}
                        placeholder="Declare a car claim"
                      />
                    </label>

                    <label>
                      Stats description EN
                      <input
                        name="statsDescriptionEn"
                        value={sinistreTypeForm.statsDescriptionEn}
                        onChange={handleSinistreTypeChange}
                        placeholder="Report your claim online and track every step..."
                      />
                    </label>

                    <label className="admin-span-full">
                      Coverages EN (one line = icon|title|description)
                      <textarea
                        name="guaranteesRawEn"
                        value={sinistreTypeForm.guaranteesRawEn}
                        onChange={handleSinistreTypeChange}
                        rows={5}
                        placeholder="🛡️|Third-party liability|Essential protection..."
                      />
                    </label>

                    <label className="admin-span-full">
                      Services EN (one line = title|description|imageUrl)
                      <textarea
                        name="servicesRawEn"
                        value={sinistreTypeForm.servicesRawEn}
                        onChange={handleSinistreTypeChange}
                        rows={5}
                        placeholder="Quick declaration|Report your claim...|https://..."
                      />
                    </label>

                    <label className="admin-span-full">
                      Journey steps EN (one line = step|title|description)
                      <textarea
                        name="stepsRawEn"
                        value={sinistreTypeForm.stepsRawEn}
                        onChange={handleSinistreTypeChange}
                        rows={4}
                        placeholder="01|Declare online|Fill in the claim form..."
                      />
                    </label>

                    <label className="admin-span-full">
                      Stats EN (one line = value|label)
                      <textarea
                        name="statsRawEn"
                        value={sinistreTypeForm.statsRawEn}
                        onChange={handleSinistreTypeChange}
                        rows={4}
                        placeholder="24/7|Roadside assistance"
                      />
                    </label>
                  </>
                )}

                <div className="admin-modal-actions">
                  <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setIsSinistreTypeModalOpen(false)}>
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className={`admin-modal-btn ${editingSinistreTypeId ? 'admin-modal-btn-primary' : 'admin-modal-btn-success'}`}>
                    {editingSinistreTypeId ? t('common.save') : t('common.add')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}

        {sinistreTypeToDelete ? (
          <div className="admin-modal-overlay" onClick={() => setSinistreTypeToDelete(null)}>
            <div className="admin-modal-card admin-modal-card-danger" onClick={(event) => event.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h3>{t('admin.modal.confirmDeleteSinistreType')}</h3>
                  <p>{sinistreTypeToDelete.label || sinistreTypeToDelete.code || '-'}</p>
                </div>
                <button type="button" className="admin-modal-close" onClick={() => setSinistreTypeToDelete(null)}>X</button>
              </div>
              <div className="admin-modal-body">
                <p className="admin-modal-warning">{t('admin.modal.irreversible')}</p>
                <div className="admin-modal-actions">
                  <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setSinistreTypeToDelete(null)}>
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    className="admin-modal-btn admin-modal-btn-danger"
                    onClick={async () => {
                      const isSuccess = await handleDeleteSinistreType(sinistreTypeToDelete.id)
                      if (isSuccess) {
                        setSinistreTypeToDelete(null)
                      }
                    }}
                  >
                    {t('common.delete')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {isDocumentModalOpen ? (
          <div className="admin-modal-overlay" onClick={() => setIsDocumentModalOpen(false)}>
            <div className="admin-modal-card admin-modal-card-success" onClick={(event) => event.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h3>{editingDocumentId ? t('admin.modal.editDocument') : t('admin.modal.newDocument')}</h3>
                  <p>{editingDocumentId ? t('admin.modal.updateDocument') : t('admin.modal.addPdf')}</p>
                </div>
                <button type="button" className="admin-modal-close" onClick={() => setIsDocumentModalOpen(false)}>X</button>
              </div>

              <form
                className="admin-modal-body admin-modal-form-grid"
                onSubmit={async (event) => {
                  const isSuccess = await handleSubmitDocument(event)
                  if (isSuccess) {
                    setIsDocumentModalOpen(false)
                  }
                }}
              >
                <label>
                  {t('admin.form.documentType')}
                  <select
                    name="typeDocument"
                    value={documentForm.typeDocument}
                    onChange={handleDocumentChange}
                    required
                  >
                    <option value="">{t('admin.form.selectOption')}</option>
                    {documentTypeOptions.map((typeItem) => (
                      <option key={typeItem.code} value={typeItem.code}>{typeItem.label}</option>
                    ))}
                  </select>
                </label>

                <label className="admin-span-full">
                  {t('admin.form.pdfFile')} {editingDocumentId ? t('admin.form.pdfOptional') : '*'}
                  <input
                    type="file"
                    name="file"
                    accept=".pdf"
                    onChange={handleDocumentChange}
                    required={!editingDocumentId}
                  />
                </label>

                <div className="admin-modal-actions">
                  <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setIsDocumentModalOpen(false)}>
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className="admin-modal-btn admin-modal-btn-success">
                    {editingDocumentId ? t('common.save') : t('common.add')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}

        {documentToDelete ? (
          <div className="admin-modal-overlay" onClick={() => setDocumentToDelete(null)}>
            <div className="admin-modal-card admin-modal-card-danger" onClick={(event) => event.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h3>{t('admin.modal.confirmDeleteDocument')}</h3>
                  <p>{documentToDelete.fileName || '-'}</p>
                </div>
                <button type="button" className="admin-modal-close" onClick={() => setDocumentToDelete(null)}>X</button>
              </div>
              <div className="admin-modal-body">
                <p className="admin-modal-warning">{t('admin.modal.irreversible')}</p>
                <div className="admin-modal-actions">
                  <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setDocumentToDelete(null)}>
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    className="admin-modal-btn admin-modal-btn-danger"
                    onClick={async () => {
                      const isSuccess = await handleDeleteDocument(documentToDelete.id)
                      if (isSuccess) {
                        setDocumentToDelete(null)
                      }
                    }}
                  >
                    {t('common.delete')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {isContratModalOpen ? (
          <div className="admin-modal-overlay" onClick={() => setIsContratModalOpen(false)}>
            <div className={`admin-modal-card ${editingContratId ? 'admin-modal-card-blue' : 'admin-modal-card-success'}`} onClick={(event) => event.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h3>{editingContratId ? t('admin.modal.editContract') : t('admin.modal.newContract')}</h3>
                  <p>{editingContratId ? t('admin.modal.updateContractInfo') : t('admin.modal.createContract')}</p>
                </div>
                <button type="button" className="admin-modal-close" onClick={() => setIsContratModalOpen(false)}>X</button>
              </div>

              <form
                className="admin-modal-body admin-modal-form-grid"
                onSubmit={async (event) => {
                  const isSuccess = await handleSubmitContrat(event)
                  if (isSuccess) {
                    setIsContratModalOpen(false)
                  }
                }}
              >
                <label>
                  {t('admin.form.agencyName')}
                  <input name="nomAgence" value={contratForm.nomAgence} onChange={handleContratChange} placeholder={t('admin.form.agencyNamePlaceholder')} />
                </label>
                <label>
                  {t('admin.form.cinRequired')}
                  <input name="cin" value={contratForm.cin} onChange={handleContratChange} required
                    inputMode="numeric" maxLength="8" pattern="\d{8}" placeholder={t('admin.form.cinPlaceholder')} title={t('admin.form.cinTitle')} />
                </label>
                <label>
                  {t('admin.form.contractNumber')}
                  <input name="numeroContrat" value={contratForm.numeroContrat} onChange={handleContratChange} required />
                </label>
                <label>
                  {t('admin.form.contractType')}
                  <select name="typeContrat" value={contratForm.typeContrat} onChange={handleContratChange}>
                    <option value="">{t('admin.form.chooseType')}</option>
                    {sinistreTypes.map((t) => (
                      <option key={t.id} value={t.code}>{t.code}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('admin.form.startDate')}
                  <input type="date" name="dateDebutContrat" value={contratForm.dateDebutContrat} onChange={handleContratChange} />
                </label>
                <label>
                  {t('admin.form.endDate')}
                  <input type="date" name="dateFinContrat" value={contratForm.dateFinContrat} onChange={handleContratChange} />
                </label>

                <div className="admin-modal-actions">
                  <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setIsContratModalOpen(false)}>
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className={`admin-modal-btn ${editingContratId ? 'admin-modal-btn-primary' : 'admin-modal-btn-success'}`}>
                    {editingContratId ? t('common.save') : t('common.add')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}

        {contratToDelete ? (
          <div className="admin-modal-overlay" onClick={() => setContratToDelete(null)}>
            <div className="admin-modal-card admin-modal-card-danger" onClick={(event) => event.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h3>{t('admin.modal.confirmDeleteContract')}</h3>
                  <p>{contratToDelete.numeroContrat || '-'}</p>
                </div>
                <button type="button" className="admin-modal-close" onClick={() => setContratToDelete(null)}>X</button>
              </div>
              <div className="admin-modal-body">
                <p className="admin-modal-warning">{t('admin.modal.irreversibleContract')}</p>
                <div className="admin-modal-actions">
                  <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setContratToDelete(null)}>
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    className="admin-modal-btn admin-modal-btn-danger"
                    onClick={async () => {
                      const isSuccess = await handleDeleteContrat(contratToDelete.id)
                      if (isSuccess) {
                        setContratToDelete(null)
                      }
                    }}
                  >
                    {t('admin.modal.deletePermanently')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}


        {isPublicationModalOpen ? (
          <div className="admin-modal-overlay" onClick={() => setIsPublicationModalOpen(false)}>
            <div className="admin-modal-card admin-modal-card-success" onClick={(event) => event.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h3>{editingPublicationId ? t('admin.modal.editPublication') : t('admin.modal.newPublication')}</h3>
                  <p>{editingPublicationId ? t('admin.modal.updatePublication') : t('admin.modal.createPublication')}</p>
                </div>
                <button type="button" className="admin-modal-close" onClick={() => setIsPublicationModalOpen(false)}>X</button>
              </div>

              <form
                className="admin-modal-body admin-modal-form-grid"
                onSubmit={async (event) => {
                  const isSuccess = await handleSubmitPublication(event)
                  if (isSuccess) {
                    setIsPublicationModalOpen(false)
                  }
                }}
              >
                {error ? <div className="admin-modal-error-center">{error}</div> : null}
                {success ? <div style={{ marginBottom: '12px' }}><p className="admin-alert admin-alert-success">{success}</p></div> : null}

                <div className="admin-span-full" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {publicationFormLanguage === 'fr' ? t('admin.form.editingFr') : t('admin.form.editingEn')}
                  </strong>
                  <div className="lang-switcher">
                    <button
                      type="button"
                      className={publicationFormLanguage === 'fr' ? 'active' : ''}
                      onClick={() => setPublicationFormLanguage('fr')}
                    >
                      FR
                    </button>
                    <button
                      type="button"
                      className={publicationFormLanguage === 'en' ? 'active' : ''}
                      onClick={() => setPublicationFormLanguage('en')}
                    >
                      EN
                    </button>
                  </div>
                </div>

                {publicationFormLanguage === 'fr' ? (
                  <>
                    <label>
                      {t('admin.form.titleFr')}
                      <input
                        name="titreFr"
                        value={publicationForm.titreFr}
                        onChange={handlePublicationChange}
                        className={publicationTouched.titreFr && publicationErrors.titreFr ? 'is-invalid' : ''}
                      />
                      {publicationTouched.titreFr && publicationErrors.titreFr && <span className="field-error">{publicationErrors.titreFr}</span>}
                    </label>
                    <label>
                      {t('admin.form.categoryFr')}
                      <input
                        name="categorieFr"
                        value={publicationForm.categorieFr}
                        onChange={handlePublicationChange}
                        className={publicationTouched.categorieFr && publicationErrors.categorieFr ? 'is-invalid' : ''}
                      />
                      {publicationTouched.categorieFr && publicationErrors.categorieFr && <span className="field-error">{publicationErrors.categorieFr}</span>}
                    </label>
                    <label className="admin-span-full">
                      {t('admin.form.descriptionFr')}
                      <textarea
                        name="descriptionFr"
                        value={publicationForm.descriptionFr}
                        onChange={handlePublicationChange}
                        rows={4}
                        className={publicationTouched.descriptionFr && publicationErrors.descriptionFr ? 'is-invalid' : ''}
                      />
                      {publicationTouched.descriptionFr && publicationErrors.descriptionFr && <span className="field-error">{publicationErrors.descriptionFr}</span>}
                    </label>
                  </>
                ) : (
                  <>
                    <label>
                      {t('admin.form.titleEn')}
                      <input
                        name="titreEn"
                        value={publicationForm.titreEn}
                        onChange={handlePublicationChange}
                        className={publicationTouched.titreEn && publicationErrors.titreEn ? 'is-invalid' : ''}
                      />
                      {publicationTouched.titreEn && publicationErrors.titreEn && <span className="field-error">{publicationErrors.titreEn}</span>}
                    </label>
                    <label>
                      {t('admin.form.categoryEn')}
                      <input
                        name="categorieEn"
                        value={publicationForm.categorieEn}
                        onChange={handlePublicationChange}
                        className={publicationTouched.categorieEn && publicationErrors.categorieEn ? 'is-invalid' : ''}
                      />
                      {publicationTouched.categorieEn && publicationErrors.categorieEn && <span className="field-error">{publicationErrors.categorieEn}</span>}
                    </label>
                    <label className="admin-span-full">
                      {t('admin.form.descriptionEn')}
                      <textarea
                        name="descriptionEn"
                        value={publicationForm.descriptionEn}
                        onChange={handlePublicationChange}
                        rows={4}
                        className={publicationTouched.descriptionEn && publicationErrors.descriptionEn ? 'is-invalid' : ''}
                      />
                      {publicationTouched.descriptionEn && publicationErrors.descriptionEn && <span className="field-error">{publicationErrors.descriptionEn}</span>}
                    </label>
                  </>
                )}

                <label>
                  {t('admin.form.publicationDate')}
                  <input
                    type="date"
                    name="datePublication"
                    value={publicationForm.datePublication}
                    onChange={handlePublicationChange}
                    className={publicationTouched.datePublication && publicationErrors.datePublication ? 'is-invalid' : ''}
                  />
                  {publicationTouched.datePublication && publicationErrors.datePublication && <span className="field-error">{publicationErrors.datePublication}</span>}
                </label>
                <label>
                  {t('admin.form.imageUrl')}
                  <input
                    name="imageUrl"
                    value={publicationForm.imageUrl}
                    onChange={handlePublicationChange}
                    placeholder="https://..."
                  />
                </label>
                <label className="admin-modal-checkbox admin-span-full">
                  <input type="checkbox" name="aLaUne" checked={publicationForm.aLaUne} onChange={handlePublicationChange} />
                  {t('admin.form.featuredCheckbox')}
                </label>

                <div className="admin-modal-actions">
                  <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setIsPublicationModalOpen(false)}>
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className={`admin-modal-btn ${editingPublicationId ? 'admin-modal-btn-primary' : 'admin-modal-btn-success'}`}>
                    {editingPublicationId ? t('common.save') : t('common.add')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}

        {publicationToDelete ? (
          <div className="admin-modal-overlay" onClick={() => setPublicationToDelete(null)}>
            <div className="admin-modal-card admin-modal-card-danger" onClick={(event) => event.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h3>{t('admin.modal.confirmDeletePublication')}</h3>
                  <p>{publicationToDelete.titreFr || publicationToDelete.titreEn || '-'}</p>
                </div>
                <button type="button" className="admin-modal-close" onClick={() => setPublicationToDelete(null)}>X</button>
              </div>
              <div className="admin-modal-body">
                <p className="admin-modal-warning">{t('admin.modal.irreversiblePublication')}</p>
                <div className="admin-modal-actions">
                  <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setPublicationToDelete(null)}>
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    className="admin-modal-btn admin-modal-btn-danger"
                    onClick={async () => {
                      const isSuccess = await handleDeletePublication(publicationToDelete.id)
                      if (isSuccess) {
                        setPublicationToDelete(null)
                      }
                    }}
                  >
                    {t('admin.modal.deletePermanently')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {isAgenceModalOpen ? (
          <div className="admin-modal-overlay" onClick={() => closeAgenceModal()}>
            <div className="admin-modal-card admin-modal-card-success" onClick={(event) => event.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h3>{editingAgenceId ? t('admin.modal.editAgencyModal') : t('admin.modal.newAgency')}</h3>
                  <p>{editingAgenceId ? t('admin.modal.updateAgency') : t('admin.modal.createAgency')}</p>
                </div>
                <button type="button" className="admin-modal-close" onClick={() => closeAgenceModal()}>X</button>
              </div>

              <form
                className="admin-modal-body admin-modal-form-grid"
                onSubmit={async (event) => {
                  const isSuccess = await handleSubmitAgence(event)
                  if (isSuccess) {
                    setIsAgenceModalOpen(false)
                  }
                }}
              >
                {agenceError ? <div className="admin-modal-error-center">{agenceError}</div> : null}
                {agenceSuccess ? <div style={{ marginBottom: '12px' }}><p className="admin-alert admin-alert-success">{agenceSuccess}</p></div> : null}
                <label>
                  {t('admin.form.agencyName')}
                  <input name="nomAgence" value={agenceForm.nomAgence} onChange={handleAgenceChange} placeholder={t('admin.form.agencyNamePlaceholder')} className={agenceTouched.nomAgence && agenceErrors.nomAgence ? 'is-invalid' : ''} />
                  {agenceTouched.nomAgence && agenceErrors.nomAgence && <span className="field-error">{agenceErrors.nomAgence}</span>}
                </label>
                <label>
                  {t('admin.form.cityLabel')}
                  <select
                    name="ville"
                    value={agenceForm.ville}
                    onChange={handleAgenceChange}
                    className={agenceTouched.ville && agenceErrors.ville ? 'is-invalid' : ''}
                  >
                    <option value="">{t('admin.table.selectCity')}</option>
                    {villeOptions.map((ville) => (
                      <option key={ville} value={ville}>{ville}</option>
                    ))}
                  </select>
                  {agenceTouched.ville && agenceErrors.ville && <span className="field-error">{agenceErrors.ville}</span>}
                </label>
                <label>
                  {t('admin.form.addressLabel')}
                  <input
                    name="adresse"
                    value={agenceForm.adresse}
                    onChange={handleAgenceChange}
                    className={agenceTouched.adresse && agenceErrors.adresse ? 'is-invalid' : ''}
                  />
                  {agenceTouched.adresse && agenceErrors.adresse && <span className="field-error">{agenceErrors.adresse}</span>}
                </label>
                <label>
                  {t('admin.form.phoneLabel')}
                  <input
                    name="telephone"
                    value={agenceForm.telephone}
                    onChange={handleAgenceChange}
                    inputMode="tel"
                    className={agenceTouched.telephone && agenceErrors.telephone ? 'is-invalid' : ''}
                  />
                  {agenceTouched.telephone && agenceErrors.telephone && <span className="field-error">{agenceErrors.telephone}</span>}
                </label>
                <label>
                  {t('admin.form.hoursLabel')}
                  <input name="horaires" value={agenceForm.horaires} onChange={handleAgenceChange} />
                </label>
                <label>
                  {t('admin.form.agentName')}
                  <input
                    name="sotadmin"
                    value={agenceForm.sotadmin}
                    onChange={handleAgenceChange}
                    className={agenceTouched.sotadmin && agenceErrors.sotadmin ? 'is-invalid' : ''}
                  />
                  {agenceTouched.sotadmin && agenceErrors.sotadmin && <span className="field-error">{agenceErrors.sotadmin}</span>}
                </label>
                <label>
                  {t('admin.form.agentEmail')}
                  <input
                    name="emailSotadmin"
                    type="email"
                    value={agenceForm.emailSotadmin}
                    onChange={handleAgenceChange}
                    className={agenceTouched.emailSotadmin && agenceErrors.emailSotadmin ? 'is-invalid' : ''}
                  />
                  {agenceTouched.emailSotadmin && agenceErrors.emailSotadmin && <span className="field-error">{agenceErrors.emailSotadmin}</span>}
                </label>
                <label>
                  {t('admin.form.agentPassword')}
                  <input name="password" type="password" value={agenceForm.password} onChange={handleAgenceChange} placeholder={t('admin.form.passwordLeaveEmpty')} />
                </label>
                <input type="hidden" name="roleSotadmin" value="AGENT" />

                <div className="admin-modal-actions">
                  <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setIsAgenceModalOpen(false)}>
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className="admin-modal-btn admin-modal-btn-success">
                    {editingAgenceId ? t('common.save') : t('common.add')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}

        {agenceToDelete ? (
          <div className="admin-modal-overlay" onClick={() => setAgenceToDelete(null)}>
            <div className="admin-modal-card admin-modal-card-danger" onClick={(event) => event.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h3>{t('admin.modal.confirmDeleteAgency')}</h3>
                  <p>{agenceToDelete.ville || '-'}</p>
                </div>
                <button type="button" className="admin-modal-close" onClick={() => setAgenceToDelete(null)}>X</button>
              </div>
              <div className="admin-modal-body">
                <p className="admin-modal-warning">{t('admin.modal.irreversibleAgency')}</p>
                <div className="admin-modal-actions">
                  <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setAgenceToDelete(null)}>
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    className="admin-modal-btn admin-modal-btn-danger"
                    onClick={async () => {
                      const isSuccess = await handleDeleteAgence(agenceToDelete.id)
                      if (isSuccess) {
                        setAgenceToDelete(null)
                      }
                    }}
                  >
                    {t('admin.modal.deletePermanently')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

    </main >
  )
}
