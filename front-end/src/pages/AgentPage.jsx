import { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import ChatPage from './ChatPage'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { validatePhoneNumberOrEmpty } from '../utils/phoneNumberValidator'
import { getUnreadStatsByPartner, getUnreadTotal } from '../utils/chatUnread'
import './ProfilePage.css'

// contractTypeOptions will be dynamic from DB


const emptyContratForm = {
  cin: '', numeroContrat: '', typeContrat: '',
  dateDebutContrat: '', dateFinContrat: '', fichier: ''
}

const emptyAgenceForm = {
  nomAgence: '', ville: '', adresse: '', telephone: '',
  horaires: '', sotadmin: '', emailSotadmin: '', password: ''
}

const emptyUserForm = {
  nom: '', email: '', password: '', telephone: '',
  cin: '', statutCompte: 'NON_VERIFIE'
}

export default function AgentPage({ theme, toggleTheme }) {
  const { t, i18n } = useTranslation()
  const resolvedLanguage = String(i18n.resolvedLanguage || i18n.language || 'fr').toLowerCase()
  const agenceId = localStorage.getItem('agentAgenceId')
  const agentName = localStorage.getItem('userDisplayName') || t('common.agent')

  const [activeSection, setActiveSection] = useState('agence')
  const [agence, setAgence] = useState(null)
  const [agenceForm, setAgenceForm] = useState(emptyAgenceForm)
  const [isEditingAgence, setIsEditingAgence] = useState(false)

  const [contrats, setContrats] = useState([])
  const [contratForm, setContratForm] = useState(emptyContratForm)
  const [editingContratId, setEditingContratId] = useState(null)
  const [isContratModalOpen, setIsContratModalOpen] = useState(false)
  const [contratToDelete, setContratToDelete] = useState(null)
  const [contratSearch, setContratSearch] = useState('')
  const [contratStatusFilter, setContratStatusFilter] = useState('ALL')

  const [utilisateurs, setUtilisateurs] = useState([])
  const [sinistres, setSinistres] = useState([])
  const [userForm, setUserForm] = useState(emptyUserForm)
  const [editingUserId, setEditingUserId] = useState(null)
  const [isUserModalOpen, setIsUserModalOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState(null)
  const [userSearch, setUserSearch] = useState('')
  const [userStatusFilter, setUserStatusFilter] = useState('ALL')
  const [sinistreSearch, setSinistreSearch] = useState('')
  const [sinistreStatusFilter, setSinistreStatusFilter] = useState('ALL')
  const [selectedSinistre, setSelectedSinistre] = useState(null)
  const [sinistreToDelete, setSinistreToDelete] = useState(null)
  const [isUpdatingSinistreStatut, setIsUpdatingSinistreStatut] = useState(false)
  const [indemnisationForm, setIndemnisationForm] = useState({
    finalIndemnificationAmount: '',
    currency: 'TND',
    indemnificationApproved: ''
  })
  const [isUpdatingSinistreIndemnisation, setIsUpdatingSinistreIndemnisation] = useState(false)

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [usersMessagesUnreadCount, setUsersMessagesUnreadCount] = useState(0)
  const [adminMessagesUnreadCount, setAdminMessagesUnreadCount] = useState(0)
  const [isSidebarHoverOpen, setIsSidebarHoverOpen] = useState(false)
  const [isGestionOpen, setIsGestionOpen] = useState(true)
  const [isMessagesOpen, setIsMessagesOpen] = useState(true)
  const [sinistreTypes, setSinistreTypes] = useState([])


  // Filtres stables pour éviter de recharger la messagerie à chaque rendu de AgentPage
  const filterUtilisateur = useMemo(() => ['UTILISATEUR'], []);
  const filterAdmin = useMemo(() => ['ADMIN'], []);


  // ── Auth helpers ────────────────────────────────────────────────────────────
  const getAuthHeaders = (isJson = false) => {
    const headers = { Authorization: `Bearer ${token}` }
    if (isJson) headers['Content-Type'] = 'application/json'
    return headers
  }

  // ── Load agence + contracts ────────────────────────────────────────────────
  const loadAgence = async () => {
    if (!agenceId) { setError(t('agent.feedback.invalidSession')); setIsLoading(false); return }
    try {
      const res = await fetch(`/api/agent/agence/${agenceId}`, { headers: getAuthHeaders() })
      if (!res.ok) throw new Error(t('agent.feedback.loadAgencyError'))
      const data = await res.json()
      setAgence(data)
      setAgenceForm({
        nomAgence: data.nomAgence || '', ville: data.ville || '',
        adresse: data.adresse || '', telephone: data.telephone || '',
        horaires: data.horaires || '', sotadmin: data.sotadmin || '',
        emailSotadmin: data.emailSotadmin || '', password: ''
      })
    } catch (e) { setError(e.message) }
    finally { setIsLoading(false) }
  }

  const loadContrats = async () => {
    if (!agenceId) return
    try {
      const res = await fetch(`/api/agent/contrats/${agenceId}`, { headers: getAuthHeaders() })
      const data = res.ok ? await res.json() : []
      setContrats(Array.isArray(data) ? data : [])
    } catch { setContrats([]) }
  }

  const loadUtilisateurs = async () => {
    if (!agenceId) return
    try {
      const res = await fetch(`/api/agent/utilisateurs/${agenceId}`, { headers: getAuthHeaders() })
      const data = res.ok ? await res.json() : []
      setUtilisateurs(Array.isArray(data) ? data : [])
    } catch { setUtilisateurs([]) }
  }

  const loadSinistres = async () => {
    try {
      // Load all sinistres (show full table) via agent endpoint
      const res = await fetch('/api/agent/sinistres/all', { headers: getAuthHeaders() })
      const data = res.ok ? await res.json() : []
      setSinistres(Array.isArray(data) ? data : [])
    } catch (e) { setSinistres([]) }
  }

  const loadSinistreTypes = async () => {
    try {
      const res = await fetch('/api/sinistre-types')
      if (res.ok) {
        const data = await res.json()
        setSinistreTypes(data)
      }
    } catch (e) { console.error('Error loading types:', e) }
  }

  useEffect(() => { loadAgence(); loadContrats(); loadUtilisateurs(); loadSinistres(); loadSinistreTypes() }, [])

  useEffect(() => {
    if (!selectedSinistre) {
      setIndemnisationForm({
        finalIndemnificationAmount: '',
        currency: 'TND',
        indemnificationApproved: ''
      })
      return
    }

    setIndemnisationForm({
      finalIndemnificationAmount: Number.isFinite(Number(selectedSinistre.finalIndemnificationAmount))
        ? String(selectedSinistre.finalIndemnificationAmount)
        : '',
      currency: selectedSinistre.currency || 'TND',
      indemnificationApproved: typeof selectedSinistre.indemnificationApproved === 'boolean'
        ? String(selectedSinistre.indemnificationApproved)
        : ''
    })
  }, [selectedSinistre])


  const currentMessagesRef = useRef([])
  const currentUserId = localStorage.getItem('userId')
  const token = localStorage.getItem('token')
  const currentUserRole = String(localStorage.getItem('userRole') || '').toUpperCase()
  // Allow both ADMIN and AGENT to edit clients
  const canEditClients = currentUserRole === 'ADMIN' || currentUserRole === 'AGENT'

  const loadUnread = useCallback(async () => {
    if (!currentUserId || !token) return
    try {
      // Get unread counts grouped by partner
      const res = await fetch(`/api/chat/unread-by-partner/${currentUserId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!res.ok) return
      const unreadByPartner = await res.json() // { [senderId]: count }

      // To split by role we need interlocutors — fetch them
      const interRes = await fetch(`/api/chat/interlocutors/${currentUserId}/AGENT`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!interRes.ok) {
        const total = Object.values(unreadByPartner).reduce((s, c) => s + c, 0)
        setUsersMessagesUnreadCount(total)
        return
      }
      const interlocutors = await interRes.json()

      // Build a map: senderId -> role
      const roleById = {}
      for (const i of interlocutors) {
        if (i.id) roleById[i.id] = (i.role || '').toUpperCase()
      }

      let usersCount = 0
      let adminCount = 0
      for (const [senderId, count] of Object.entries(unreadByPartner)) {
        const role = roleById[senderId]
        if (role === 'UTILISATEUR') usersCount += count
        else if (role === 'ADMIN') adminCount += count
      }
      setUsersMessagesUnreadCount(usersCount)
      setAdminMessagesUnreadCount(adminCount)
    } catch (err) {
      console.error('Error loading unread:', err)
      setUsersMessagesUnreadCount(0)
      setAdminMessagesUnreadCount(0)
    }
  }, [currentUserId, token])

  useEffect(() => {
    if (!currentUserId || !token) {
      setUsersMessagesUnreadCount(0)
      setAdminMessagesUnreadCount(0)
      return
    }

    loadUnread()
    const pollInterval = setInterval(loadUnread, 15000)

    let cancelled = false

    const client = new Client({
      webSocketFactory: () => new SockJS('/ws', null, { transports: ['websocket'] }),
      reconnectDelay: 5000,
      connectHeaders: { Authorization: `Bearer ${token}` },
      onConnect: () => {
        client.subscribe('/user/queue/messages', () => {
          // New message arrived — refresh server-side unread counts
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

  // ── Download handler ───────────────────────────────────────────────────────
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
      alert(t('agent.feedback.downloadError'));
    }
  };

  // ── Agence handlers ────────────────────────────────────────────────────────
  const handleSaveAgence = async (e) => {
    e.preventDefault(); setError(''); setSuccess(''); setIsSaving(true)
    const phoneCheck = validatePhoneNumberOrEmpty(agenceForm.telephone)
    if (!phoneCheck.isValid) {
      setError(phoneCheck.error)
      setIsSaving(false)
      return
    }
    try {
      const payload = { ...agenceForm, telephone: phoneCheck.value }
      const res = await fetch(`/api/agent/agence/${agenceId}`, {
        method: 'PUT', headers: getAuthHeaders(true),
        body: JSON.stringify(payload)
      })
      if (!res.ok) { const d = await res.json().catch(() => null); throw new Error(d?.message || t('agent.feedback.saveError')) }
      const updated = await res.json()
      setAgence(updated); setSuccess(t('agent.feedback.agencyUpdated')); setIsEditingAgence(false)
      if (agenceForm.sotadmin) localStorage.setItem('userDisplayName', agenceForm.sotadmin)
    } catch (err) { setError(err.message) }
    finally { setIsSaving(false) }
  }

  // ── Contrat handlers ───────────────────────────────────────────────────────
  const resetContratForm = () => { setContratForm(emptyContratForm); setEditingContratId(null) }

  const handleSubmitContrat = async (e) => {
    e.preventDefault(); setError(''); setSuccess('')
    if (!contratForm.cin.trim() || !contratForm.numeroContrat.trim()) {
      setError(t('agent.feedback.contractRequired')); return false
    }
    const nomAgence = agence?.nomAgence || ''
    const payload = { ...contratForm, nomAgence }
    const url = editingContratId ? `/api/agent/contrats/${editingContratId}` : '/api/agent/contrats'
    const method = editingContratId ? 'PUT' : 'POST'
    try {
      const res = await fetch(url, { method, headers: getAuthHeaders(true), body: JSON.stringify(payload) })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        if (res.status === 409) throw new Error(t('agent.feedback.numeroContratExists'))
        throw new Error(data?.message || t('agent.feedback.contractSaveError'))
      }
      setSuccess(editingContratId ? t('agent.feedback.contractUpdated') : t('agent.feedback.contractAdded'))
      resetContratForm(); await loadContrats(); return true
    } catch (err) { setError(err.message); return false }
  }

  const handleEditContrat = (c) => {
    setContratForm({
      cin: c.cin || '', numeroContrat: c.numeroContrat || '',
      typeContrat: c.typeContrat || '',
      dateDebutContrat: c.dateDebutContrat || '', dateFinContrat: c.dateFinContrat || '',
      fichier: c.fichier || ''
    })
    setEditingContratId(c.id)
  }

  const handleDeleteContrat = async (id) => {
    setError(''); setSuccess('')
    try {
      const res = await fetch(`/api/agent/contrats/${id}`, { method: 'DELETE', headers: getAuthHeaders() })
      if (!res.ok) throw new Error(t('agent.feedback.deleteError'))
      setSuccess(t('agent.feedback.contractDeleted')); await loadContrats(); return true
    } catch (err) { setError(err.message); return false }
  }

  const filteredContrats = contrats.filter(c => {
    const t = contratSearch.trim().toLowerCase()
    const matchesSearch = !t || [c.numeroContrat, c.cin, c.typeContrat].some(v => String(v || '').toLowerCase().includes(t))

    const normalizedStatus = String(c?.statut || '').toUpperCase()
    const matchesStatus = contratStatusFilter === 'ALL'
      || (contratStatusFilter === 'ACTIF' && normalizedStatus === 'ACTIF')
      || (contratStatusFilter === 'DESACTIVE' && normalizedStatus === 'DESACTIVE')

    return matchesSearch && matchesStatus
  })

  // ── User handlers ──────────────────────────────────────────────────────────
  const resetUserForm = () => { setUserForm(emptyUserForm); setEditingUserId(null) }

  const handleSubmitUser = async (e) => {
    e.preventDefault(); setError(''); setSuccess('')
    if (!userForm.nom.trim() || !userForm.email.trim()) {
      setError(t('agent.feedback.userRequired')); return false
    }
    const phoneCheck = validatePhoneNumberOrEmpty(userForm.telephone)
    if (!phoneCheck.isValid) {
      setError(phoneCheck.error)
      return false
    }
    const url = `/api/agent/utilisateurs/${editingUserId}`
    try {
      const payload = { ...userForm, telephone: phoneCheck.value }
      const res = await fetch(url, { method: 'PUT', headers: getAuthHeaders(true), body: JSON.stringify(payload) })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.message || t('agent.feedback.userSaveError'))
      setSuccess(t('agent.feedback.userUpdated'))
      resetUserForm(); await loadUtilisateurs(); return true
    } catch (err) { setError(err.message); return false }
  }

  const handleEditUser = (u) => {
    setUserForm({
      nom: u.nom || '', email: u.email || '', password: '', telephone: u.telephone || '',
      cin: u.cin || '', statutCompte: u.statutCompte || 'NON_VERIFIE'
    })
    setEditingUserId(u.id)
  }

  const handleDeleteUser = async (id) => {
    setError(''); setSuccess('')
    try {
      const res = await fetch(`/api/agent/utilisateurs/${id}`, { method: 'DELETE', headers: getAuthHeaders() })
      if (!res.ok) throw new Error(t('agent.feedback.deleteError'))
      setSuccess(t('agent.feedback.userDeleted')); await loadUtilisateurs(); return true
    } catch (err) { setError(err.message); return false }
  }

  const handleUpdateSinistreStatut = async (sinistreId, statut) => {
    if (!sinistreId || !statut) return false
    setError('')
    setSuccess('')
    setIsUpdatingSinistreStatut(true)
    try {
      const res = await fetch(`/api/agent/sinistres/${sinistreId}/statut`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ statut })
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.message || t('agent.feedback.saveError'))

      setSinistres((prev) => prev.map((s) => (s.id === sinistreId ? { ...s, statut: data?.statut || statut } : s)))
      setSelectedSinistre((prev) => (prev && prev.id === sinistreId ? { ...prev, statut: data?.statut || statut } : prev))
      setSuccess(t('common.save'))
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setIsUpdatingSinistreStatut(false)
    }
  }

  const handleUpdateSinistreIndemnisation = async (sinistreId) => {
    if (!sinistreId) return false

    const amountValue = indemnisationForm.finalIndemnificationAmount === ''
      ? null
      : Number(indemnisationForm.finalIndemnificationAmount)

    if (amountValue !== null && Number.isNaN(amountValue)) {
      setError('Montant d indemnisation invalide.')
      return false
    }

    const payload = {
      finalIndemnificationAmount: amountValue,
      currency: indemnisationForm.currency || 'TND',
      indemnificationApproved: indemnisationForm.indemnificationApproved === ''
        ? null
        : indemnisationForm.indemnificationApproved === 'true'
    }

    setError('')
    setSuccess('')
    setIsUpdatingSinistreIndemnisation(true)
    try {
      const res = await fetch(`/api/agent/sinistres/${sinistreId}/indemnisation`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload)
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.message || 'Erreur lors de la mise à jour de l indemnisation.')

      setSinistres((prev) => prev.map((s) => (s.id === sinistreId ? { ...s, ...data } : s)))
      setSelectedSinistre((prev) => (prev && prev.id === sinistreId ? { ...prev, ...data } : prev))
      setSuccess('Indemnisation mise à jour avec succès.')
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setIsUpdatingSinistreIndemnisation(false)
    }
  }

  const handleDeleteSinistre = async (sinistreId) => {
    if (!sinistreId) return false
    setError('')
    setSuccess('')
    setIsUpdatingSinistreStatut(true)
    try {
      const res = await fetch(`/api/agent/sinistres/${sinistreId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      })
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.message || t('agent.feedback.deleteError'))
      }

      setSinistres((prev) => prev.filter((s) => s.id !== sinistreId))
      setSelectedSinistre((prev) => (prev && prev.id === sinistreId ? null : prev))
      setSuccess(t('agent.feedback.sinistreDeleted'))
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setIsUpdatingSinistreStatut(false)
    }
  }

  const isVerifiedStatus = (status) => {
    const normalized = String(status || '').toUpperCase()
    return normalized === 'VERIFIE' || normalized === 'ACTIF'
  }

  const getContractStatusLabel = (status) => {
    const normalized = String(status || '').toUpperCase()
    if (normalized === 'ACTIF') {
      return t('agent.contracts.status.active')
    }
    if (normalized === 'DESACTIVE') {
      return t('agent.contracts.status.disabled')
    }
    return t('common.unknown')
  }

  const getUserStatusLabel = (status) => {
    return isVerifiedStatus(status) ? t('profile.verified') : t('profile.notVerified')
  }

  const isClosedClaimStatus = (status) => {
    const normalized = String(status || '').trim().toUpperCase()
    return ['APPROVED', 'REJECTED', 'CLOTURE', 'CLOTUREE', 'CLOSED'].includes(normalized)
  }

  const getIndemnisationLabel = (sinistre) => {
    if (!sinistre) return '-'

    if (!isClosedClaimStatus(sinistre.statut)) {
      return t('profile.claims.ongoing')
    }

    if (sinistre.indemnificationApproved === true) {
      return 'Indemnisation approuvée'
    }

    if (sinistre.indemnificationApproved === false) {
      return 'Indemnisation refusée'
    }

    if (Number.isFinite(Number(sinistre.finalIndemnificationAmount))) {
      return `Indemnisation approuvée (${Math.round(Number(sinistre.finalIndemnificationAmount)).toLocaleString()} ${sinistre.currency || 'TND'})`
    }

    return t('profile.claims.closed')
  }

  const getIndemnisationClass = (sinistre) => {
    if (!sinistre) return ''
    if (!isClosedClaimStatus(sinistre.statut)) return 'history-status-open'
    if (sinistre.indemnificationApproved === false) return 'history-status-closed'
    return 'history-status-closed'
  }

  const getClaimStatusLabel = (status) => {
    return isClosedClaimStatus(status) ? t('profile.claims.closed') : t('profile.claims.ongoing')
  }

  const getClaimStatusClass = (status) => {
    return isClosedClaimStatus(status) ? 'history-status-closed' : 'history-status-open'
  }

  const getSinistreStatusFilterOptions = () => ([
    { value: 'ALL', label: t('agent.claims.filters.all') },
    { value: 'OPEN', label: t('agent.claims.filters.open') },
    { value: 'CLOSED', label: t('agent.claims.filters.closed') }
  ])

  const buildAttachmentItems = (names, dataUrls) => {
    const safeNames = Array.isArray(names) ? names : []
    const safeDataUrls = Array.isArray(dataUrls) ? dataUrls : []
    const total = Math.max(safeNames.length, safeDataUrls.length)

    // Always show at least the filenames, even if data is missing
    if (total === 0) return []

    return Array.from({ length: total }, (_, index) => {
      const dataUrl = safeDataUrls[index] || ''
      const name = safeNames[index] || `File ${index + 1}`
      return {
        name,
        dataUrl,
        isPdf: typeof dataUrl === 'string' && dataUrl.startsWith('data:application/pdf'),
        isImage: typeof dataUrl === 'string' && dataUrl.startsWith('data:image/'),
        hasData: !!dataUrl
      }
    })
  }

  const formatClaimDate = (value) => {
    if (!value) return '-'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '-'
    return date.toLocaleDateString(resolvedLanguage.startsWith('en') ? 'en-GB' : 'fr-FR')
  }

  const filteredUtilisateurs = utilisateurs.filter(u => {
    const t = userSearch.trim().toLowerCase()
    const matchesSearch = !t || [u.nom, u.email, u.cin].some(v => String(v || '').toLowerCase().includes(t))

    const matchesStatus = userStatusFilter === 'ALL'
      || (userStatusFilter === 'VERIFIE' && isVerifiedStatus(u.statutCompte))
      || (userStatusFilter === 'NON_VERIFIE' && !isVerifiedStatus(u.statutCompte))

    return matchesSearch && matchesStatus
  })

  const filteredSinistres = sinistres.filter((s) => {
    const term = sinistreSearch.trim().toLowerCase()
    const matchesSearch = !term || [s?.numeroContrat, s?.cinUtilisateur, s?.typeSinistre, s?.statut]
      .some((v) => String(v || '').toLowerCase().includes(term))

    const closedStatus = isClosedClaimStatus(s?.statut)
    const matchesStatus = sinistreStatusFilter === 'ALL'
      || (sinistreStatusFilter === 'OPEN' && !closedStatus)
      || (sinistreStatusFilter === 'CLOSED' && closedStatus)

    return matchesSearch && matchesStatus
  })

  const handleLogout = () => {
    ['token', 'userEmail', 'userDisplayName', 'userRole', 'agentAgenceId'].forEach(k => localStorage.removeItem(k))
    window.location.href = '/se-connecter'
  }

  // ── Sidebar sections ───────────────────────────────────────────────────────
  const getSectionIcon = (sectionKey) => {
    switch (sectionKey) {
      case 'agence':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 20s6-4.9 6-9a6 6 0 1 0-12 0c0 4.1 6 9 6 9z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="12" cy="11" r="2.1" stroke="currentColor" strokeWidth="1.8" />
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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
        )
      case 'sinistres':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7 3h8l4 4v14H7z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M15 3v4h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10 12h6M10 16h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        )
      case 'messages_utilisateurs':
      case 'messages_admin':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 7.8A2.8 2.8 0 0 1 6.8 5h10.4A2.8 2.8 0 0 1 20 7.8v6.4a2.8 2.8 0 0 1-2.8 2.8H11l-3.8 2.8c-.7.5-1.7 0-1.7-.9V17H6.8A2.8 2.8 0 0 1 4 14.2V7.8z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      default:
        return null
    }
  }

  const primarySections = [
    { key: 'agence', label: t('admin.sidebar.myAgency') }
  ]

  const gestionSections = [
    { key: 'contrats', label: t('admin.sidebar.contracts') },
    { key: 'utilisateurs', label: t('admin.sidebar.myClients') },
    { key: 'sinistres', label: t('profile.claims.title') }
  ]

  const messageSections = [
    { key: 'messages_utilisateurs', label: t('admin.sidebar.userMessages') },
    { key: 'messages_admin', label: t('admin.sidebar.adminMessages') }
  ]

  const isGestionSectionActive = ['contrats', 'utilisateurs', 'sinistres'].includes(activeSection)
  const isMessagesSectionActive = ['messages_utilisateurs', 'messages_admin'].includes(activeSection)

  // ── Renderers ──────────────────────────────────────────────────────────────
  const renderAgenceSection = () => (
    <section className="section admin-block">
      {!isEditingAgence ? (
        <>
          <div className="admin-table-toolbar">
            <h2>{t('agent.agency.infoTitle')}</h2>
            <div className="admin-table-toolbar-right">
              <button type="button" className="admin-add-btn"
                onClick={() => { setIsEditingAgence(true); setSuccess(''); setError('') }}>
                ✏️ {t('common.edit')}
              </button>
            </div>
          </div>
          <div className="agent-dashboard-overview" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>

              {/* Carte Agence */}
              <div style={{ background: 'linear-gradient(145deg, #1e2638 0%, #151b2b 100%)', borderRadius: '16px', overflow: 'hidden', border: '1px solid #2a3650', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
                <div style={{ background: 'linear-gradient(90deg, #3182ce 0%, #2b6cb0 100%)', padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ background: 'rgba(255,255,255,0.2)', width: '50px', height: '50px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>🏢</div>
                  <div>
                    <h3 style={{ margin: 0, color: 'white', fontSize: '1.2rem', fontWeight: '600' }}>{t('agent.agency.cardTitle')}</h3>
                    <p style={{ margin: 0, color: '#e2e8f0', fontSize: '0.85rem', opacity: 0.9 }}>{t('agent.agency.cardSubtitle')}</p>
                  </div>
                </div>
                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                  {[
                    { label: t('admin.fields.agency'), value: agence?.nomAgence },
                    { label: t('admin.fields.city'), value: agence?.ville },
                    { label: t('admin.fields.address'), value: agence?.adresse },
                    { label: t('admin.fields.phone'), value: agence?.telephone },
                    { label: t('admin.fields.hours'), value: agence?.horaires },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #2d3748', paddingBottom: '0.8rem' }}>
                      <span style={{ color: '#a0aec0', fontSize: '0.9rem' }}>{label}</span>
                      <span style={{ color: '#f7fafc', fontWeight: '500', textAlign: 'right', maxWidth: '60%' }}>
                        {value || <span style={{ color: '#4a5568', fontStyle: 'italic' }}>{t('common.notProvided')}</span>}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Carte Agent */}
              <div style={{ background: 'linear-gradient(145deg, #1e2638 0%, #151b2b 100%)', borderRadius: '16px', overflow: 'hidden', border: '1px solid #2a3650', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
                <div style={{ background: 'linear-gradient(90deg, #38b2ac 0%, #319795 100%)', padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ background: 'rgba(255,255,255,0.2)', width: '50px', height: '50px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>👤</div>
                  <div>
                    <h3 style={{ margin: 0, color: 'white', fontSize: '1.2rem', fontWeight: '600' }}>{t('agent.agency.managerTitle')}</h3>
                    <p style={{ margin: 0, color: '#e2e8f0', fontSize: '0.85rem', opacity: 0.9 }}>{t('agent.agency.managerSubtitle')}</p>
                  </div>
                </div>
                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                  {[
                    { label: t('admin.fields.agent'), value: agence?.sotadmin },
                    { label: t('admin.fields.email'), value: agence?.emailSotadmin },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #2d3748', paddingBottom: '0.8rem' }}>
                      <span style={{ color: '#a0aec0', fontSize: '0.9rem' }}>{label}</span>
                      <span style={{ color: '#f7fafc', fontWeight: '500', textAlign: 'right', maxWidth: '60%' }}>
                        {value || <span style={{ color: '#4a5568', fontStyle: 'italic' }}>{t('common.notProvided')}</span>}
                      </span>
                    </div>
                  ))}
                  <div style={{ marginTop: 'auto', paddingTop: '1rem' }}>
                    <div style={{ background: 'rgba(56, 178, 172, 0.1)', border: '1px dashed #38b2ac', padding: '1rem', borderRadius: '8px', color: '#81e6d9', fontSize: '0.85rem', textAlign: 'center' }}>
                      <strong>{t('admin.modal.securityHint').split(':')[0]} :</strong> {t('admin.modal.securityHint').split(':')[1]}
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </>
      ) : (
        <div style={{ padding: '1.5rem' }}>
          <div style={{ background: 'var(--bg-card)', borderRadius: '16px', padding: '2rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
            <div style={{ marginBottom: '2rem' }}>
              <h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: '700' }}>{t('admin.modal.editAgency')}</h2>
              <p style={{ margin: '0.5rem 0 0', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{t('agent.agency.editSubtitle')}</p>
            </div>

            <form className="admin-modal-form-grid" onSubmit={handleSaveAgence}>
              <label style={{ color: 'var(--text-primary)', fontWeight: '600' }}>{t('admin.fields.agency')} *
                <input name="nomAgence" type="text" value={agenceForm.nomAgence} onChange={e => setAgenceForm(p => ({ ...p, nomAgence: e.target.value }))} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)' }} required />
              </label>
              <label style={{ color: 'var(--text-primary)', fontWeight: '600' }}>{t('admin.fields.city')}
                <input name="ville" type="text" value={agenceForm.ville} onChange={e => setAgenceForm(p => ({ ...p, ville: e.target.value }))} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)' }} />
              </label>
              <label style={{ color: 'var(--text-primary)', fontWeight: '600', gridColumn: '1 / -1' }}>{t('admin.fields.address')}
                <input name="adresse" type="text" value={agenceForm.adresse} onChange={e => setAgenceForm(p => ({ ...p, adresse: e.target.value }))} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)' }} />
              </label>
              <label style={{ color: 'var(--text-primary)', fontWeight: '600' }}>{t('admin.fields.phone')}
                <input name="telephone" type="text" value={agenceForm.telephone} onChange={e => setAgenceForm(p => ({ ...p, telephone: e.target.value }))} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)' }} inputMode="tel" />
              </label>
              <label style={{ color: 'var(--text-primary)', fontWeight: '600' }}>{t('admin.fields.hours')}
                <input name="horaires" type="text" value={agenceForm.horaires} onChange={e => setAgenceForm(p => ({ ...p, horaires: e.target.value }))} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)' }} />
              </label>
              <label style={{ color: 'var(--text-primary)', fontWeight: '600' }}>{t('admin.fields.agent')}
                <input name="sotadmin" type="text" value={agenceForm.sotadmin} onChange={e => setAgenceForm(p => ({ ...p, sotadmin: e.target.value }))} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)' }} />
              </label>
              <label style={{ color: 'var(--text-primary)', fontWeight: '600' }}>{t('admin.fields.agentEmail')}
                <input name="emailSotadmin" type="email" value={agenceForm.emailSotadmin} onChange={e => setAgenceForm(p => ({ ...p, emailSotadmin: e.target.value }))} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)' }} />
              </label>
              <label style={{ color: 'var(--text-primary)', fontWeight: '600', gridColumn: '1 / -1' }}>{t('auth.login.password')}
                <input name="password" type="password" value={agenceForm.password} placeholder={t('profile.modal.passwordHint')} onChange={e => setAgenceForm(p => ({ ...p, password: e.target.value }))} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)' }} />
              </label>

              <div className="admin-modal-actions" style={{ gridColumn: '1 / -1', marginTop: '1rem', display: 'flex', gap: '1rem' }}>
                <button type="button"
                  style={{ flex: 1, padding: '0.8rem', borderRadius: '12px', border: 'none', background: '#f1f5f9', color: '#334155', fontWeight: '700', cursor: 'pointer', transition: 'background 0.2s' }}
                  onMouseOver={(e) => e.target.style.background = '#e2e8f0'}
                  onMouseOut={(e) => e.target.style.background = '#f1f5f9'}
                  onClick={() => { setIsEditingAgence(false); setError(''); setSuccess('') }}>
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={isSaving}
                  style={{ flex: 1, padding: '0.8rem', borderRadius: '12px', border: 'none', background: '#8b5cf6', color: 'white', fontWeight: '700', cursor: 'pointer', transition: 'background 0.2s' }}
                  onMouseOver={(e) => e.target.style.background = '#7c3aed'}
                  onMouseOut={(e) => e.target.style.background = '#8b5cf6'}>
                  {isSaving ? t('common.saving') : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )

  const renderContratsSection = () => (
    <section className="section admin-block agent-contrats-block">
      <div className="admin-table-toolbar">
        <h2>{t('admin.dashboard.contracts')}</h2>
        <div className="admin-table-toolbar-right">
          <button type="button" className="admin-add-btn" onClick={() => { resetContratForm(); setIsContratModalOpen(true) }}>
            {t('admin.table.add')}
          </button>
          <select
            className="admin-table-search"
            value={contratStatusFilter}
            onChange={(e) => setContratStatusFilter(e.target.value)}
          >
            <option value="ALL">{t('agent.contracts.filters.all')}</option>
            <option value="ACTIF">{t('agent.contracts.filters.active')}</option>
            <option value="DESACTIVE">{t('agent.contracts.filters.disabled')}</option>
          </select>
          <input type="text" className="admin-table-search" placeholder={t('admin.table.search')} value={contratSearch}
            onChange={e => setContratSearch(e.target.value)} />
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>{t('admin.fields.number').toUpperCase()}</th>
              <th>{t('admin.fields.cin').toUpperCase()}</th>
              <th>{t('admin.fields.type').toUpperCase()}</th>
              <th>{t('admin.fields.status').toUpperCase()}</th>
              <th>{t('admin.fields.startDate').toUpperCase()}</th>
              <th>{t('admin.fields.endDate').toUpperCase()}</th>
              <th>{t('admin.fields.file').toUpperCase()}</th>
              <th>{t('admin.table.actions').toUpperCase()}</th>
            </tr>
          </thead>
          <tbody>
            {filteredContrats.map(c => (
              <tr key={c.id}>
                <td>{c.numeroContrat || '-'}</td>
                <td>{c.cin || '-'}</td>
                <td>{c.typeContrat || '-'}</td>
                <td>
                  <span className={`admin-status-pill ${c.statut === 'ACTIF' ? 'history-status-open' : 'history-status-closed'}`}>
                    {getContractStatusLabel(c.statut)}
                  </span>
                </td>
                <td>{c.dateDebutContrat || '-'}</td>
                <td>{c.dateFinContrat || '-'}</td>
                <td>
                  {c.fichier ? (
                    <button type="button" onClick={() => handleDownloadFichier(c.fichier, c.numeroContrat)} className="admin-action-btn" style={{ background: '#38b2ac', color: '#fff', border: 'none', cursor: 'pointer', padding: '0.3rem 0.6rem', borderRadius: '4px', fontSize: '0.85em', display: 'inline-block', textAlign: 'center' }}>
                      {t('profile.contracts.download')}
                    </button>
                  ) : (
                    <span style={{ color: '#a0aec0', fontSize: '0.85em', fontStyle: 'italic' }}>{t('agent.contracts.noFile')}</span>
                  )}
                </td>
                <td>
                  <div className="admin-table-actions">
                    <button type="button" className="admin-action-btn admin-action-edit"
                      onClick={() => { handleEditContrat(c); setIsContratModalOpen(true) }}>{t('common.edit')}</button>
                    <button type="button" className="admin-action-btn admin-action-delete"
                      onClick={() => setContratToDelete(c)}>{t('admin.table.delete')}</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {contrats.length === 0 && <p className="auth-switch">{t('agent.contracts.noneForAgency')}</p>}
        {contrats.length > 0 && filteredContrats.length === 0 && <p className="auth-switch">{t('agent.contracts.noneForFilter')}</p>}
      </div>

      {/* Add / Edit modal */}
      {isContratModalOpen && (
        <div className="admin-modal-overlay" onClick={() => setIsContratModalOpen(false)}>
          <div className={`admin-modal-card ${editingContratId ? 'admin-modal-card-blue' : 'admin-modal-card-success'}`} onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3>{editingContratId ? t('admin.modal.editContract') : t('admin.modal.newContract')}</h3>
                <p>{editingContratId ? t('agent.contracts.modal.editSubtitle') : t('agent.contracts.modal.newSubtitle')}</p>
              </div>
              <button type="button" className="admin-modal-close" onClick={() => setIsContratModalOpen(false)}>X</button>
            </div>
            <form className="admin-modal-body admin-modal-form-grid"
              onSubmit={async e => { const ok = await handleSubmitContrat(e); if (ok) setIsContratModalOpen(false) }}>
              <label>{t('admin.fields.cin')} * <input name="cin" value={contratForm.cin} onChange={e => setContratForm(p => ({ ...p, cin: e.target.value.replace(/\D/g, '').slice(0, 8) }))} required inputMode="numeric" maxLength="8" pattern="\d{8}" placeholder={t('agent.cin.placeholder')} title={t('agent.cin.exact8')} /></label>
              <label>{t('admin.fields.number')} * <input name="numeroContrat" value={contratForm.numeroContrat} onChange={e => setContratForm(p => ({ ...p, numeroContrat: e.target.value }))} required /></label>
              <label>{t('admin.fields.type')}
                <select name="typeContrat" value={contratForm.typeContrat} onChange={e => setContratForm(p => ({ ...p, typeContrat: e.target.value }))}>
                  <option value="">{t('agent.contracts.chooseType')}</option>
                  {sinistreTypes.map((t) => (
                    <option key={t.id} value={t.code}>{t.code}</option>
                  ))}

                </select>
              </label>
              <label>{t('admin.fields.startDate')} <input type="date" name="dateDebutContrat" value={contratForm.dateDebutContrat} onChange={e => setContratForm(p => ({ ...p, dateDebutContrat: e.target.value }))} /></label>
              <label>{t('admin.fields.endDate')} <input type="date" name="dateFinContrat" value={contratForm.dateFinContrat} onChange={e => setContratForm(p => ({ ...p, dateFinContrat: e.target.value }))} /></label>
              <label>{t('agent.contracts.filePdf')}
                <input type="file" accept=".pdf" name="fichier" onChange={e => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      const base64String = reader.result.replace(/^data:(.*,)?/, '');
                      setContratForm(p => ({ ...p, fichier: base64String }));
                    };
                    reader.readAsDataURL(file);
                  } else {
                    setContratForm(p => ({ ...p, fichier: '' }));
                  }
                }} />
                {contratForm.fichier && <span style={{ display: 'block', marginTop: '4px', color: '#38b2ac', fontSize: '0.85em' }}>✓ {t('agent.contracts.fileAttached')}</span>}
              </label>
              {/* nomAgence auto-filled from agence */}
              <div className="admin-modal-actions">
                <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setIsContratModalOpen(false)}>{t('common.cancel')}</button>
                <button type="submit" className={`admin-modal-btn ${editingContratId ? 'admin-modal-btn-primary' : 'admin-modal-btn-success'}`}>
                  {editingContratId ? t('common.save') : t('admin.table.add')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {contratToDelete && (
        <div className="admin-modal-overlay" onClick={() => setContratToDelete(null)}>
          <div className="admin-modal-card admin-modal-card-danger" onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div><h3>{t('admin.modal.confirmDeleteContract')}</h3><p>{contratToDelete.numeroContrat || '-'}</p></div>
              <button type="button" className="admin-modal-close" onClick={() => setContratToDelete(null)}>X</button>
            </div>
            <div className="admin-modal-body">
              <p className="admin-modal-warning">{t('admin.modal.irreversible')}</p>
              <div className="admin-modal-actions">
                <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setContratToDelete(null)}>{t('common.cancel')}</button>
                <button type="button" className="admin-modal-btn admin-modal-btn-danger"
                  onClick={async () => { const ok = await handleDeleteContrat(contratToDelete.id); if (ok) setContratToDelete(null) }}>
                  {t('agent.deletePermanently')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )

  const renderUtilisateursSection = () => (
    <section className="section admin-block agent-clients-block">
      <div className="admin-table-toolbar">
        <h2>{t('admin.sidebar.myClients')}</h2>
        <div className="admin-table-toolbar-right">
          <select
            className="admin-table-search"
            value={userStatusFilter}
            onChange={(e) => setUserStatusFilter(e.target.value)}
          >
            <option value="ALL">{t('agent.users.filters.all')}</option>
            <option value="VERIFIE">{t('agent.users.filters.verified')}</option>
            <option value="NON_VERIFIE">{t('agent.users.filters.unverified')}</option>
          </select>
          <input type="text" className="admin-table-search" placeholder={t('admin.table.search')} value={userSearch}
            onChange={e => setUserSearch(e.target.value)} />
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>{t('admin.fields.username').toUpperCase()}</th>
              <th>{t('admin.fields.phone').toUpperCase()}</th>
              <th>{t('admin.fields.cin').toUpperCase()}</th>
              <th>{t('admin.fields.status').toUpperCase()}</th>
              <th>{t('admin.table.actions').toUpperCase()}</th>
            </tr>
          </thead>
          <tbody>
            {filteredUtilisateurs.map(u => (
              <tr key={u.id}>
                <td><strong>{u.nom || '-'}</strong></td>
                <td><p style={{ margin: 0, fontSize: '0.85em', color: '#a0aec0' }}>{u.email}</p><p style={{ margin: 0, fontSize: '0.85em', color: '#718096' }}>{u.telephone || '-'}</p></td>
                <td>{u.cin || '-'}</td>
                <td>
                  <span className={`admin-status-pill ${isVerifiedStatus(u.statutCompte) ? 'history-status-open' : 'history-status-closed'}`}>
                    {getUserStatusLabel(u.statutCompte)}
                  </span>
                </td>
                <td>
                  <div className="admin-table-actions">
                    <button type="button" className="admin-action-btn admin-action-edit"
                      onClick={() => { if (canEditClients) { handleEditUser(u); setIsUserModalOpen(true) } }}
                      disabled={!canEditClients}
                      title={canEditClients ? t('admin.table.edit') : t('agent.users.editBlocked')}
                      style={!canEditClients ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
                    >{t('admin.table.edit')}</button>
                    <button type="button" className="admin-action-btn admin-action-delete"
                      onClick={() => setUserToDelete(u)}>{t('admin.table.delete')}</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {utilisateurs.length === 0 && <p className="auth-switch">{t('agent.users.noneForAgency')}</p>}
        {utilisateurs.length > 0 && filteredUtilisateurs.length === 0 && <p className="auth-switch">{t('agent.users.noneForFilter')}</p>}
      </div>

      {/* Edit modal */}
      {isUserModalOpen && (
        <div className="admin-modal-overlay" onClick={() => setIsUserModalOpen(false)}>
          <div className={`admin-modal-card admin-modal-card-violet`} onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3>{t('admin.modal.editProfile')}</h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', fontWeight: '500' }}>@{userForm.nom || t('agent.users.defaultTag')}</p>
              </div>
              <button type="button" className="admin-modal-close" onClick={() => setIsUserModalOpen(false)}>X</button>
            </div>
            <form className="admin-modal-body admin-modal-form-grid"
              onSubmit={async e => { const ok = await handleSubmitUser(e); if (ok) setIsUserModalOpen(false) }}>

              <label>{t('admin.fields.username')}
                <input name="nom" value={userForm.nom} onChange={e => setUserForm(p => ({ ...p, nom: e.target.value }))} required />
              </label>

              <label>{t('admin.fields.email')}
                <input name="email" type="email" value={userForm.email} onChange={e => setUserForm(p => ({ ...p, email: e.target.value }))} required />
              </label>

              <label>{t('auth.login.password')}
                <input name="password" type="password" value={userForm.password} onChange={e => setUserForm(p => ({ ...p, password: e.target.value }))} placeholder={t('profile.modal.passwordHint')} />
              </label>

              <label>{t('admin.fields.phone')}
                <input name="telephone" value={userForm.telephone} onChange={e => setUserForm(p => ({ ...p, telephone: e.target.value }))} inputMode="tel" />
              </label>

              <label>{t('admin.fields.cin')}
                <input name="cin" value={userForm.cin} onChange={e => setUserForm(p => ({ ...p, cin: e.target.value.replace(/\D/g, '').slice(0, 8) }))} inputMode="numeric" maxLength="8" pattern="\d{8}" placeholder={t('agent.cin.fieldPlaceholder')} title={t('agent.cin.exact8')} />
              </label>

              <label style={{ gridColumn: 'span 2' }}>{t('admin.fields.status')}
                <select name="statutCompte" value={userForm.statutCompte} onChange={e => setUserForm(p => ({ ...p, statutCompte: e.target.value }))}>
                  <option value="VERIFIE">{t('profile.verified')}</option>
                  <option value="NON_VERIFIE">{t('profile.notVerified')}</option>
                </select>
              </label>

              <div className="admin-modal-actions" style={{ gridColumn: 'span 2' }}>
                <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setIsUserModalOpen(false)}>{t('common.cancel')}</button>
                <button type="submit" className="admin-modal-btn admin-modal-btn-success">{t('common.save')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {userToDelete && (
        <div className="admin-modal-overlay" onClick={() => setUserToDelete(null)}>
          <div className="admin-modal-card admin-modal-card-danger" onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div><h3>{t('admin.modal.confirmDeleteUser')}</h3><p>{userToDelete.nom} ({userToDelete.email})</p></div>
              <button type="button" className="admin-modal-close" onClick={() => setUserToDelete(null)}>X</button>
            </div>
            <div className="admin-modal-body">
              <p className="admin-modal-warning">{t('agent.users.deleteDescription')}</p>
              <div className="admin-modal-actions">
                <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setUserToDelete(null)}>{t('common.cancel')}</button>
                <button type="button" className="admin-modal-btn admin-modal-btn-danger"
                  onClick={async () => { const ok = await handleDeleteUser(userToDelete.id); if (ok) setUserToDelete(null) }}>
                  {t('agent.deletePermanently')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )

  const renderSinistresSection = () => (
    <section className="section admin-block agent-clients-block">
      <div className="admin-table-toolbar">
        <h2>{t('profile.claims.title')}</h2>
        <div className="admin-table-toolbar-right">
          <input
            type="text"
            className="admin-table-search"
            placeholder={t('admin.table.search')}
            value={sinistreSearch}
            onChange={(e) => setSinistreSearch(e.target.value)}
          />
          <select
            className="admin-table-search"
            value={sinistreStatusFilter}
            onChange={(e) => setSinistreStatusFilter(e.target.value)}
            style={{ minWidth: '180px' }}
          >
            {getSinistreStatusFilterOptions().map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>{t('profile.claims.contractNumber').toUpperCase()}</th>
              <th>{t('admin.fields.cin').toUpperCase()}</th>
              <th>{t('profile.claims.type').toUpperCase()}</th>
              <th>{t('profile.claims.date').toUpperCase()}</th>
              <th>{t('profile.claims.status').toUpperCase()}</th>
              <th>{t('profile.claims.confidenceScore').toUpperCase()}</th>
              <th>{t('admin.table.actions').toUpperCase()}</th>
            </tr>
          </thead>
          <tbody>
            {filteredSinistres.map((s) => (
              <tr key={s.id}>
                <td>{s.numeroContrat || '-'}</td>
                <td>{s.cinUtilisateur || '-'}</td>
                <td>{s.typeSinistre || '-'}</td>
                <td>{formatClaimDate(s.dateIncident)}</td>
                <td>
                  <span className={`admin-status-pill ${getClaimStatusClass(s.statut)}`}>
                    {getClaimStatusLabel(s.statut)}
                  </span>
                </td>
                <td>{Number.isFinite(Number(s.scoreConfiance)) ? `${Math.round(Number(s.scoreConfiance))}%` : '-'}</td>
                <td>
                  <div className="admin-table-actions">
                    <button
                      type="button"
                      className="admin-action-btn admin-action-edit"
                      onClick={() => setSelectedSinistre(s)}
                    >
                      {t('profile.claims.details')}
                    </button>
                    <button
                      type="button"
                      className="admin-action-btn admin-action-delete"
                      disabled={isUpdatingSinistreStatut}
                      onClick={() => setSinistreToDelete(s)}
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sinistres.length === 0 && <p className="auth-switch">{t('profile.claims.none')}</p>}
        {sinistres.length > 0 && filteredSinistres.length === 0 && <p className="auth-switch">{t('agent.claims.noneForFilter')}</p>}
      </div>

      {selectedSinistre && (
        (() => {
          const documentItems = buildAttachmentItems(selectedSinistre.pieceJointesNoms, selectedSinistre.pieceJointesDataUrls)
          const imageItems = buildAttachmentItems(selectedSinistre.imageJointesNoms, selectedSinistre.imageJointesDataUrls)

          return (
        <div className="admin-modal-overlay" onClick={() => setSelectedSinistre(null)}>
          <div className="admin-modal-card admin-modal-card-blue claim-details-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div className="claim-details-header-copy">
                <h3>{t('profile.claims.detailsTitle')}</h3>
                <p>{selectedSinistre.numeroContrat || '-'}</p>
              </div>
              <button type="button" className="admin-modal-close" onClick={() => setSelectedSinistre(null)}>X</button>
            </div>
            <div className="admin-modal-body claim-details-body">
              <div className="claim-details-overview">
                <div className="claim-details-hero-card">
                  <span className="claim-details-label">{t('profile.claims.confidenceScore')}</span>
                  <strong>{Number.isFinite(Number(selectedSinistre.scoreConfiance)) ? `${Math.round(Number(selectedSinistre.scoreConfiance))}%` : '-'}</strong>
                </div>
                <div className="claim-details-hero-card">
                  <span className="claim-details-label">{t('profile.claims.location')}</span>
                  <strong>{selectedSinistre.lieuIncident || '-'}</strong>
                </div>
                <div className="claim-details-hero-card claim-details-hero-card-wide">
                  <span className="claim-details-label">{t('profile.claims.contractNumber')}</span>
                  <strong>{selectedSinistre.numeroContrat || '-'}</strong>
                </div>
                <div className="claim-details-hero-card claim-details-hero-card-wide">
                  <span className="claim-details-label">Indemnisation</span>
                  <strong className={getIndemnisationClass(selectedSinistre)}>
                    {getIndemnisationLabel(selectedSinistre)}
                  </strong>
                </div>
                <div className="claim-details-hero-card claim-details-hero-card-wide">
                  <span className="claim-details-label">Modifier l'indemnisation</span>
                  <div className="claim-details-indemnisation-form">
                    <div className="claim-details-indemnisation-row">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={indemnisationForm.finalIndemnificationAmount}
                        onChange={(e) => setIndemnisationForm((prev) => ({ ...prev, finalIndemnificationAmount: e.target.value }))}
                        placeholder="Montant"
                        style={{ width: '100%' }}
                      />
                      <select
                        value={indemnisationForm.currency}
                        onChange={(e) => setIndemnisationForm((prev) => ({ ...prev, currency: e.target.value }))}
                        style={{ width: '100%' }}
                      >
                        <option value="TND">TND</option>
                        <option value="EUR">EUR</option>
                        <option value="USD">USD</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      className="admin-modal-btn admin-modal-btn-primary claim-details-indemnisation-save"
                      disabled={isUpdatingSinistreIndemnisation}
                      onClick={() => handleUpdateSinistreIndemnisation(selectedSinistre.id)}
                    >
                      {isUpdatingSinistreIndemnisation ? 'Enregistrement...' : 'Enregistrer'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="claim-details-content-grid">
                <section className="claim-details-panel claim-details-panel-main">
                  <h4>{t('profile.claims.description')}</h4>
                  <p className="claim-details-text-block">{selectedSinistre.description || '-'}</p>

                  <h4>{t('profile.claims.aiAnalysis')}</h4>
                  <div className="profile-claim-ai-container">
                    {(() => {
                      const rawAnalysis = selectedSinistre.aiAnalysis;
                      if (!rawAnalysis || rawAnalysis === '-') return <p className="claim-details-text-block claim-details-text-block-compact">-</p>;
                      
                      let parsedJson = null;
                      try {
                        let cleaned = rawAnalysis.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
                        const first = cleaned.indexOf('{');
                        const last = cleaned.lastIndexOf('}');
                        if (first >= 0 && last > first) cleaned = cleaned.slice(first, last + 1);
                        parsedJson = JSON.parse(cleaned);
                      } catch (e) {
                        // Fallback to text if not JSON
                      }

                      if (!parsedJson) {
                        return <div className="profile-claim-ai-fallback"><p className="profile-claim-ai-section-text">{rawAnalysis}</p></div>;
                      }

                      return (
                        <div className="profile-claim-ai-structured">
                          {/* Décision et Confiance */}
                          {(parsedJson.finalDecision || parsedJson.globalConfidenceScore !== undefined) && (
                            <div className="profile-claim-ai-section">
                              <h5 className="profile-claim-ai-section-title">📊 Décision Automatique</h5>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.85rem' }} className="profile-claim-ai-section-text">
                                {parsedJson.finalDecision && <div><strong>Décision :</strong> {parsedJson.finalDecision}</div>}
                                {parsedJson.globalConfidenceScore !== undefined && <div><strong>Confiance :</strong> {Math.round(parsedJson.globalConfidenceScore * 100)}%</div>}
                                {parsedJson.finalIndemnificationAmount !== null && parsedJson.finalIndemnificationAmount !== undefined && (
                                  <div><strong>Indemnisation :</strong> {parsedJson.finalIndemnificationAmount} {parsedJson.currency}</div>
                                )}
                                {parsedJson.coveragePercentageApplied !== undefined && <div><strong>Couverture :</strong> {Math.round(parsedJson.coveragePercentageApplied * 100)}%</div>}
                              </div>
                            </div>
                          )}

                          {/* Message à l'assuré (insuredNotification) */}
                          {parsedJson.insuredNotification && (
                            <div className="profile-claim-ai-section profile-claim-ai-section-message">
                              <h5 className="profile-claim-ai-section-title">
                                📬 Notification Assuré : {parsedJson.insuredNotification.subject}
                              </h5>
                              <div className="profile-claim-ai-section-text">
                                {parsedJson.insuredNotification.body ? parsedJson.insuredNotification.body.split('\n').map((line, i) => (
                                  <span key={i}>{line}<br /></span>
                                )) : '-'}
                              </div>
                            </div>
                          )}

                          {/* Dommages / Observations */}
                          {(parsedJson.damageAnalysis || parsedJson.damages) && (
                            <div className="profile-claim-ai-section">
                              <h5 className="profile-claim-ai-section-title">🔍 Observations & Dommages</h5>
                              <p className="profile-claim-ai-section-text">
                                {typeof parsedJson.damageAnalysis === 'string' ? parsedJson.damageAnalysis : typeof parsedJson.damages === 'string' ? parsedJson.damages : JSON.stringify(parsedJson.damageAnalysis || parsedJson.damages)}
                              </p>
                            </div>
                          )}

                          {/* Anomalies / Risques */}
                          {(parsedJson.anomaliesDetected || parsedJson.fraudRiskIndicators || parsedJson.redFlags) && (
                            <div className="profile-claim-ai-section profile-claim-ai-section-warning">
                              <h5 className="profile-claim-ai-section-title">⚠️ Indicateurs & Anomalies</h5>
                              <div className="profile-claim-ai-section-text">
                                {Array.isArray(parsedJson.anomaliesDetected || parsedJson.fraudRiskIndicators || parsedJson.redFlags) ? (
                                  <ul className="profile-claim-ai-list">
                                    {(parsedJson.anomaliesDetected || parsedJson.fraudRiskIndicators || parsedJson.redFlags).map((item, i) => <li key={i}>{item}</li>)}
                                  </ul>
                                ) : (
                                  String(parsedJson.anomaliesDetected || parsedJson.fraudRiskIndicators || parsedJson.redFlags)
                                )}
                              </div>
                            </div>
                          )}

                          {/* Fallback partiel si aucune section connue n'a été affichée et que insuredNotification manque */}
                          {!(parsedJson.finalDecision || parsedJson.insuredNotification || parsedJson.damageAnalysis || parsedJson.damages || parsedJson.anomaliesDetected || parsedJson.fraudRiskIndicators) && (
                            <div className="profile-claim-ai-fallback">
                              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordWrap: 'break-word', fontFamily: 'inherit' }} className="profile-claim-ai-section-text">
                                {JSON.stringify(parsedJson, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <h4>Documents joints</h4>
                  {documentItems && documentItems.length > 0 ? (
                    <div className="claim-details-attachment-grid">
                      {documentItems.map((item, index) => (
                        <article key={`${item.name}-${index}`} className="claim-details-attachment-card">
                          <div className="claim-details-attachment-preview claim-details-attachment-preview-doc">
                            {item.dataUrl ? (
                              item.isPdf ? (
                                <iframe title={item.name} src={item.dataUrl} />
                              ) : item.isImage ? (
                                <img src={item.dataUrl} alt={item.name} />
                              ) : (
                                <div className="claim-details-attachment-missing">{t('common.notProvided')}</div>
                              )
                            ) : (
                              <div className="claim-details-attachment-missing-old">
                                <div style={{ fontSize: '0.85rem', color: '#666' }}>📄</div>
                                <div style={{ fontSize: '0.75rem', color: '#999' }}>Data non disponible</div>
                              </div>
                            )}
                          </div>
                          <div className="claim-details-attachment-meta">
                            <span className="claim-details-attachment-name">{item.name}</span>
                            {item.dataUrl ? (
                              <a href={item.dataUrl} download={item.name} className="claim-details-attachment-download-link">
                                {t('profile.contracts.download')}
                              </a>
                            ) : null}
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="claim-details-text-block claim-details-text-block-compact">-</p>
                  )}

                  <h4>Images jointes</h4>
                  {imageItems && imageItems.length > 0 ? (
                    <div className="claim-details-attachment-grid claim-details-attachment-grid-images">
                      {imageItems.map((item, index) => (
                        <article key={`${item.name}-${index}`} className="claim-details-attachment-card claim-details-attachment-card-image">
                          <div className="claim-details-attachment-preview claim-details-attachment-preview-image">
                            {item.dataUrl ? (
                              <img src={item.dataUrl} alt={item.name} />
                            ) : (
                              <div className="claim-details-attachment-missing-old">
                                <div style={{ fontSize: '1.2rem' }}>🖼️</div>
                                <div style={{ fontSize: '0.75rem', color: '#999' }}>Data non disponible</div>
                              </div>
                            )}
                          </div>
                          <div className="claim-details-attachment-meta">
                            <span className="claim-details-attachment-name">{item.name}</span>
                            {item.dataUrl ? (
                              <a href={item.dataUrl} download={item.name} className="claim-details-attachment-download-link">
                                {t('profile.contracts.download')}
                              </a>
                            ) : null}
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="claim-details-text-block claim-details-text-block-compact">-</p>
                  )}
                </section>

                <aside className="claim-details-panel claim-details-panel-side">
                  <div>
                    <h4>Pre-image analysis</h4>
                    <div className="claim-details-scroll-box claim-details-scroll-box-tall">
                      <p className="claim-details-text-block claim-details-text-block-compact">{selectedSinistre.preImageAnalysis || '-'}</p>
                    </div>
                  </div>

                  <div>
                    <h4>Supporting documents extract</h4>
                    <div className="claim-details-scroll-box claim-details-scroll-box-tall">
                      <p className="claim-details-text-block claim-details-text-block-compact">{selectedSinistre.supportingDocumentsExtract || '-'}</p>
                    </div>
                  </div>

                  <div>
                    <h4>Contract context used</h4>
                    <div className="claim-details-scroll-box claim-details-scroll-box-tall">
                      <p className="claim-details-text-block claim-details-text-block-compact">{selectedSinistre.contractContextUsed || '-'}</p>
                    </div>
                  </div>
                </aside>
              </div>

              <div className="claim-details-footer-actions admin-modal-actions">
                <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setSelectedSinistre(null)}>
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  className="admin-modal-btn admin-modal-btn-primary"
                  disabled={isUpdatingSinistreStatut}
                  onClick={() => handleUpdateSinistreStatut(selectedSinistre.id, 'PENDING')}
                >
                  PENDING
                </button>
                <button
                  type="button"
                  className="admin-modal-btn admin-modal-btn-success"
                  disabled={isUpdatingSinistreStatut}
                  onClick={() => handleUpdateSinistreStatut(selectedSinistre.id, 'APPROVED')}
                >
                  APPROVED
                </button>
                <button
                  type="button"
                  className="admin-modal-btn admin-modal-btn-danger"
                  disabled={isUpdatingSinistreStatut}
                  onClick={() => setSinistreToDelete(selectedSinistre)}
                >
                  {t('common.delete')}
                </button>
              </div>
            </div>
          </div>
        </div>
          )
        })()
      )}

      {/* Delete claim confirmation modal */}
      {sinistreToDelete && (
        <div className="admin-modal-overlay" onClick={() => setSinistreToDelete(null)}>
          <div className="admin-modal-card admin-modal-card-danger" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3>{t('agent.modal.confirmDeleteSinistreTitle')}</h3>
                <p>{sinistreToDelete.numeroContrat || sinistreToDelete.id || ''}</p>
              </div>
              <button type="button" className="admin-modal-close" onClick={() => setSinistreToDelete(null)}>X</button>
            </div>
            <div className="admin-modal-body">
              <p className="admin-modal-warning">{t('agent.modal.confirmDeleteSinistreHint')}</p>
              <div className="admin-modal-actions">
                <button type="button" className="admin-modal-btn admin-modal-btn-neutral" onClick={() => setSinistreToDelete(null)}>{t('common.cancel')}</button>
                <button type="button" className="admin-modal-btn admin-modal-btn-danger" onClick={async () => {
                  const ok = await handleDeleteSinistre(sinistreToDelete.id)
                  if (ok) setSinistreToDelete(null)
                }}>{t('agent.deletePermanently')}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )

  return (
    <main className="admin-page agent-page">
      {/* ── Sidebar ── */}
      <aside
        className={`admin-sidebar ${isSidebarHoverOpen ? 'is-hover-open' : ''}`}
        onMouseEnter={() => setIsSidebarHoverOpen(true)}
        onMouseLeave={() => setIsSidebarHoverOpen(false)}
      >
        <div className="admin-sidebar-header">
          <a className="admin-sidebar-logo" href="/">
            <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <circle cx="20" cy="20" r="2.5" fill="#00cccc" />
            </svg>
            <span>{t('admin.header.agentTitle')}</span>
          </a>
        </div>

        <nav className="admin-side-nav" aria-label={t('agent.header.navigation')}>
          {primarySections.map(s => (
            <button key={s.key} type="button"
              className={`admin-side-btn ${activeSection === s.key ? 'is-active' : ''}`}
              onClick={() => { setActiveSection(s.key); setError(''); setSuccess('') }}>
              <span className="admin-side-icon">{getSectionIcon(s.key)}</span>
              <span className="admin-side-label">{s.label}</span>
            </button>
          ))}

          <div className="admin-side-group">
            <div
              className={`admin-side-nav-toggle ${isGestionSectionActive ? 'is-active' : ''} ${isGestionOpen ? 'is-open' : ''}`}
              onClick={() => {
                setIsGestionOpen(prev => !prev)
                setIsMessagesOpen(false)
              }}
            >
              <span>{t('admin.sidebar.management')}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>

            <div className={`admin-side-dropdown-list ${isGestionOpen ? 'is-open' : ''}`}>
              {gestionSections.map((sectionItem) => (
                <button
                  key={sectionItem.key}
                  type="button"
                  className={`admin-side-dropdown-item ${activeSection === sectionItem.key ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveSection(sectionItem.key)
                    setError('')
                    setSuccess('')
                  }}
                >
                  <span className="admin-side-icon">{getSectionIcon(sectionItem.key)}</span>
                  <span>{sectionItem.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="admin-side-group">
            <div
              className={`admin-side-nav-toggle ${isMessagesSectionActive ? 'is-active' : ''} ${isMessagesOpen ? 'is-open' : ''}`}
              onClick={() => {
                setIsMessagesOpen(prev => !prev)
                setIsGestionOpen(false)
              }}
            >
              <span>{t('admin.sidebar.messages')}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>

            <div className={`admin-side-dropdown-list ${isMessagesOpen ? 'is-open' : ''}`}>
              {messageSections.map((sectionItem) => {
                const unreadCount = sectionItem.key === 'messages_utilisateurs'
                  ? usersMessagesUnreadCount
                  : sectionItem.key === 'messages_admin'
                    ? adminMessagesUnreadCount
                    : 0

                return (
                  <button
                    key={sectionItem.key}
                    type="button"
                    className={`admin-side-dropdown-item ${activeSection === sectionItem.key ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveSection(sectionItem.key)
                      setError('')
                      setSuccess('')
                    }}
                  >
                    <span className="admin-side-icon">{getSectionIcon(sectionItem.key)}</span>
                    <span>{sectionItem.label}</span>
                    {unreadCount > 0 ? (
                      <span className="admin-side-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        </nav>

        <div className="admin-sidebar-bottom">
          <button type="button" className="admin-logout-btn" onClick={handleLogout}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4a7 7 0 10-14 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{t('common.logout')}</span>
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="admin-main">
        <header className="admin-header">
          <div className="admin-header-left">
            <button
              type="button"
              className="admin-header-hamburger"
              onMouseEnter={() => setIsSidebarHoverOpen(true)}
              aria-label={t('agent.header.menu')}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <h1 className="admin-header-title">
              {activeSection === 'agence' ? t('admin.sidebar.myAgency') :
                activeSection === 'contrats' ? t('admin.sidebar.contracts') :
                  activeSection === 'utilisateurs' ? t('admin.sidebar.myClients') :
                    activeSection === 'sinistres' ? t('profile.claims.title') :
                    activeSection === 'messages_utilisateurs' ? t('admin.sidebar.userMessages') :
                      t('admin.sidebar.adminMessages')}
            </h1>
          </div>
          <div className="admin-header-right">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              title={theme === 'light' ? t('agent.header.switchDark') : t('agent.header.switchLight')}
              aria-label={t('agent.header.toggleTheme')}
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
              <span className="admin-avatar-badge">{agentName.slice(0, 2).toUpperCase()}</span>
            </button>
          </div>
        </header>

        <div className="admin-content">
          <div className="admin-alerts-container">
            {isLoading && <p className="admin-alert admin-alert-info">{t('common.loading')}</p>}
            {error && <p className="admin-alert admin-alert-error">{error}</p>}
            {success && <p className="admin-alert admin-alert-success">{success}</p>}
          </div>

          {!isLoading && agence && activeSection === 'agence' && renderAgenceSection()}
          {!isLoading && activeSection === 'contrats' && renderContratsSection()}
          {!isLoading && agence && activeSection === 'utilisateurs' && renderUtilisateursSection()}
          {!isLoading && agence && activeSection === 'sinistres' && renderSinistresSection()}
          {!isLoading && agence && activeSection === 'messages_utilisateurs' && (
            <div style={{ marginTop: '20px' }}>
              <ChatPage key="users" targetRoleFilter={filterUtilisateur} onUnreadCountChange={() => loadUnread()} />
            </div>
          )}
          {!isLoading && agence && activeSection === 'messages_admin' && (
            <div style={{ marginTop: '20px' }}>
              <ChatPage key="admin" targetRoleFilter={filterAdmin} onUnreadCountChange={() => loadUnread()} />
            </div>
          )}

          {!isLoading && !agence && !error && (
            <p className="auth-switch" style={{ padding: '2rem' }}>{t('agent.agency.noneAssigned')}</p>
          )}
        </div>
      </div>
    </main>
  )
}
