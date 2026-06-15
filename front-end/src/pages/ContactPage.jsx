import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import assurgoLogo from '../assets/assurgo-logo_Version2.svg'
import './ContactPage.css'

const HERO_IMAGE_URL =
  'https://images.unsplash.com/photo-1423666639041-f56000c27a9a?auto=format&fit=crop&w=1600&q=80'

export default function ContactPage() {
  const { t, i18n } = useTranslation()
  const isEn = String(i18n.resolvedLanguage || i18n.language || 'fr')
    .toLowerCase()
    .startsWith('en')

  const [isHeroImageBroken, setIsHeroImageBroken] = useState(false)
  const [formData, setFormData] = useState({ nom: '', email: '', sujet: '', message: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isVerifiedUser, setIsVerifiedUser] = useState(false)
  const [relatedAgencies, setRelatedAgencies] = useState([])
  const [selectedAgencyId, setSelectedAgencyId] = useState('')
  const [isAgenciesLoading, setIsAgenciesLoading] = useState(false)
  const [agenciesError, setAgenciesError] = useState('')

  const token = localStorage.getItem('token')
  const isAuthenticated = Boolean(token)
  const userRole = String(localStorage.getItem('userRole') || 'UTILISATEUR').trim().toUpperCase()
  const normalizedUserRole = userRole.startsWith('ROLE_') ? userRole.replace('ROLE_', '') : userRole
  const chatRole = normalizedUserRole === 'ASSURE' ? 'UTILISATEUR' : normalizedUserRole

  const clearAgencySelection = () => {
    setRelatedAgencies([])
    setSelectedAgencyId('')
    setAgenciesError('')
    setIsAgenciesLoading(false)
  }

  useEffect(() => {
    if (!isAuthenticated) {
      setFormData((prev) => ({ ...prev, nom: '', email: '' }))
      clearAgencySelection()
      return
    }

    const localNom = localStorage.getItem('userDisplayName') || ''
    const localEmail = localStorage.getItem('userEmail') || ''
    setFormData((prev) => ({ ...prev, nom: localNom, email: localEmail }))

    fetch('/api/utilisateurs/me', { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (!res.ok) throw new Error(t('contact.profileUnavailable'))
        return res.json()
      })
      .then((data) => {
        const nom = data?.nom?.trim() || localNom
        const email = data?.email || localEmail
        const isVerified = String(data?.statutCompte || '').toUpperCase() === 'VERIFIE'
        setIsVerifiedUser(isVerified)
        setFormData((prev) => ({ ...prev, nom, email }))
        if (nom) localStorage.setItem('userDisplayName', nom)
        if (email) localStorage.setItem('userEmail', email)
      })
      .catch(() => {})
  }, [isAuthenticated, token, t])

  useEffect(() => {
    if (!isAuthenticated || !isVerifiedUser || !token) {
      clearAgencySelection()
      return
    }

    const userId = localStorage.getItem('userId')
    if (!userId) {
      clearAgencySelection()
      return
    }

    let cancelled = false
    setIsAgenciesLoading(true)
    setAgenciesError('')

    fetch(`/api/chat/interlocutors/${userId}/${chatRole}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(t('contact.agenciesLoadFailed'))
        }
        return res.json()
      })
      .then((data) => {
        if (cancelled) return

        const agencies = Array.isArray(data)
          ? data
              .filter((item) => item && item.role === 'AGENT' && item.id)
              .map((item) => ({
                id: String(item.id),
                name: String(item.name || '').trim() || t('contact.agencyFallbackName')
              }))
          : []

        const uniqueAgencies = agencies.filter(
          (agency, index, array) => array.findIndex((item) => item.id === agency.id) === index
        )

        setRelatedAgencies(uniqueAgencies)
        setSelectedAgencyId((prev) => {
          if (uniqueAgencies.length === 0) return ''
          if (prev && uniqueAgencies.some((agency) => agency.id === prev)) return prev
          return uniqueAgencies[0].id
        })
      })
      .catch((agencyError) => {
        if (cancelled) return
        setRelatedAgencies([])
        setSelectedAgencyId('')
        setAgenciesError(agencyError.message || t('contact.agenciesLoadFailed'))
      })
      .finally(() => {
        if (!cancelled) setIsAgenciesLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [chatRole, isAuthenticated, isVerifiedUser, t, token])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!isAuthenticated) { setError(t('contact.loginRequired')); return }
    if (!formData.nom.trim() || !formData.email.trim()) { setError(t('contact.profileMissing')); return }
    if (!formData.message.trim()) { setError(t('contact.requiredFields')); return }
    if (relatedAgencies.length > 0 && !selectedAgencyId) { setError(t('contact.agencySelectionRequired')); return }

    setIsSubmitting(true)

    try {
      const userId = localStorage.getItem('userId')
      const userRole = chatRole
      const userName = localStorage.getItem('userDisplayName') || formData.nom

      const selectedAgency = relatedAgencies.find((agency) => agency.id === selectedAgencyId)

      if (selectedAgency && userId) {
        const chatRes = await fetch('/api/chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            senderId: userId,
            senderName: userName,
            senderRole: userRole,
            receiverId: selectedAgency.id,
            receiverName: selectedAgency.name,
            receiverRole: 'AGENT',
            content: formData.message,
          }),
        })
        const data = await chatRes.json().catch(() => null)
        if (!chatRes.ok) throw new Error(data?.message || t('contact.sendFailed'))
      } else {
        const response = await fetch('/api/contact-messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ ...formData, sujet: 'Message depuis le site web' }),
        })
        const data = await response.json().catch(() => null)
        if (!response.ok) throw new Error(data?.message || t('contact.sendFailed'))
      }

      setSuccess(t('contact.sendSuccess'))
      setFormData((prev) => ({ ...prev, sujet: '', message: '' }))
    } catch (submitError) {
      setError(submitError.message || t('contact.sendError'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const infoCards = isEn
    ? [
        { icon: '📍', title: 'Head office', lines: [t('footer.address1'), t('footer.address2')] },
        { icon: '📞', title: 'Phone', lines: [`${t('contact.mainLine')}: 70 255 000`, `${t('contact.support')}: 70 255 001`] },
        { icon: '📧', title: 'Email', lines: ['contact@assurgo.tn', 'support@assurgo.tn'] },
        { icon: '🕐', title: 'Opening hours', lines: ['Mon – Fri: 08:00 – 18:00', 'Sat: 08:00 – 13:00'] },
      ]
    : [
        { icon: '📍', title: 'Siège social', lines: [t('footer.address1'), t('footer.address2')] },
        { icon: '📞', title: 'Téléphone', lines: [`${t('contact.mainLine')}: 70 255 000`, `${t('contact.support')}: 70 255 001`] },
        { icon: '📧', title: 'Email', lines: ['contact@assurgo.tn', 'support@assurgo.tn'] },
        { icon: '🕐', title: 'Horaires', lines: ['Lun – Ven : 08h00 – 18h00', 'Sam : 08h00 – 13h00'] },
      ]

  return (
    <main className="contact-page-v2">
      {/* ── Hero ── */}
      <section className="contact-hero-section">
        <div className="container">
          <div className="contact-hero-card">
            <div className="contact-hero-copy">
              <p className="contact-kicker">{t('contact.kicker')}</p>
              <h1>{t('contact.title')}</h1>
              <p className="contact-hero-subtitle">
                {isEn
                  ? 'Our team is available to answer all your questions, guide you and support you in every step.'
                  : 'Notre equipe est disponible pour repondre a toutes vos questions, vous guider et vous accompagner a chaque etape.'}
              </p>
              <div className="contact-hero-actions">
                <button
                  className="agences-btn agences-btn-primary"
                  onClick={() =>
                    document.getElementById('contact-form-section')?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  {t('contact.writeUs')}
                </button>
                <Link to="/agences" className="agences-btn agences-btn-secondary">
                  {isEn ? 'Find an agency' : 'Trouver une agence'}
                </Link>
              </div>
              <div className="contact-hero-metrics">
                <article>
                  <strong>24/7</strong>
                  <span>{isEn ? 'Availability' : 'Disponibilité'}</span>
                </article>
                <article>
                  <strong>&lt; 2h</strong>
                  <span>{isEn ? 'Response time' : 'Temps de réponse'}</span>
                </article>
                <article>
                  <strong>100%</strong>
                  <span>{isEn ? 'Satisfaction' : 'Satisfaction'}</span>
                </article>
              </div>
            </div>

            <div className="contact-hero-media">
              {!isHeroImageBroken ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt={isEn ? 'Contact our team' : 'Contactez notre équipe'}
                  onError={() => setIsHeroImageBroken(true)}
                  loading="lazy"
                />
              ) : (
                <div className="contact-hero-fallback">
                  <img src={assurgoLogo} alt="AssurGo" />
                  <h3>{isEn ? 'Contact AssurGo' : 'Contactez AssurGo'}</h3>
                  <p>{isEn ? 'Image preview unavailable' : 'Apercu image indisponible'}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Info cards ── */}
      <section className="section container contact-section">
        <div className="contact-section-header">
          <p className="contact-kicker contact-kicker-left">
            {isEn ? 'How to reach us' : 'Comment nous joindre'}
          </p>
          <h2 className="contact-section-title">
            {isEn ? 'All our contact details' : 'Tous nos coordonnées'}
          </h2>
        </div>
        <div className="contact-info-grid-v2">
          {infoCards.map((card) => (
            <article className="contact-info-card-v2" key={card.title}>
              <span className="contact-info-icon">{card.icon}</span>
              <div>
                <h3>{card.title}</h3>
                {card.lines.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── Form section ── */}
      <section id="contact-form-section" className="section contact-form-section">
        <div className="container contact-form-layout">
          {/* Form card */}
          <div className="contact-form-card-v2">
            <p className="contact-kicker contact-kicker-left">
              {isEn ? 'Send a message' : 'Envoyer un message'}
            </p>
            <h2 className="contact-section-title">{t('contact.writeUs')}</h2>

            {isAuthenticated && isVerifiedUser ? (
              <form className="contact-form-body" onSubmit={handleSubmit}>
                {isAgenciesLoading ? <p className="contact-feedback contact-feedback-info">{t('contact.agenciesLoading')}</p> : null}
                {agenciesError ? <p className="contact-feedback contact-feedback-error">{agenciesError}</p> : null}
                {relatedAgencies.length > 0 ? (
                  <label className="contact-label">
                    <span>{t('contact.agencyTarget')}</span>
                    <select
                      className="contact-select-v2"
                      value={selectedAgencyId}
                      onChange={(event) => setSelectedAgencyId(event.target.value)}
                    >
                      {relatedAgencies.map((agency) => (
                        <option key={agency.id} value={agency.id}>{agency.name}</option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {relatedAgencies.length > 0 ? (
                  <p className="contact-agency-hint">
                    {relatedAgencies.length > 1
                      ? t('contact.agencyTargetMultiple')
                      : t('contact.agencyTargetSingle')}
                  </p>
                ) : null}
                {isAuthenticated && isVerifiedUser && !isAgenciesLoading && relatedAgencies.length === 0 ? (
                  <div className="contact-agency-empty">{t('contact.agencyTargetNone')}</div>
                ) : null}
                <label className="contact-label">
                  <span>{t('contact.message')}</span>
                  <textarea
                    className="contact-textarea-v2"
                    placeholder={t('contact.messagePlaceholder')}
                    required
                    rows={6}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  />
                </label>
                {error && <p className="contact-feedback contact-feedback-error">{error}</p>}
                {success && <p className="contact-feedback contact-feedback-success">{success}</p>}
                <button
                  type="submit"
                  className="agences-btn agences-btn-primary contact-submit-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? t('contact.sending') : t('contact.send')}
                </button>
              </form>
            ) : isAuthenticated && !isVerifiedUser ? (
              <div className="contact-state-card">
                <div className="contact-state-icon">📄</div>
                <h3>{t('contact.notVerifiedTitle')}</h3>
                <p>{t('contact.notVerifiedMsg')}</p>
                <div className="contact-state-actions">
                  <Link to="/" className="agences-btn agences-btn-primary">{t('contact.servicesBtn')}</Link>
                  <Link to="/agences" className="agences-btn agences-btn-secondary">{t('contact.agenciesBtn')}</Link>
                </div>
              </div>
            ) : (
              <div className="contact-state-card">
                <div className="contact-state-icon">🔒</div>
                <h3>{isEn ? 'Login required' : 'Connexion requise'}</h3>
                <p>{t('contact.loginWarning')}</p>
                <div className="contact-state-actions">
                  <Link to="/se-connecter" className="agences-btn agences-btn-primary">{t('contact.loginCta')}</Link>
                </div>
              </div>
            )}
          </div>

          {/* Map placeholder card */}
          <div className="contact-map-card">
            <p className="contact-kicker contact-kicker-left">
              {isEn ? 'Locate us' : 'Nous localiser'}
            </p>
            <h2 className="contact-section-title">
              {isEn ? 'Our head office' : 'Notre siège social'}
            </h2>
            <div className="contact-map-placeholder">
              <img src={assurgoLogo} alt="AssurGo" />
              <p>{isEn ? 'Tunis, Tunisia' : 'Tunis, Tunisie'}</p>
              <p className="contact-map-address">{t('footer.address1')}</p>
            </div>
            <Link to="/agences" className="agences-btn agences-btn-secondary contact-map-btn">
              {isEn ? 'Find an agency near me' : 'Trouver une agence proche'}
            </Link>
          </div>
        </div>
      </section>

      {/* ── Pulse banner ── */}
      <section className="section contact-pulse-wrap">
        <div className="contact-pulse-content">
          <div className="contact-pulse-dot" />
          <p className="contact-pulse-text">
            {isEn ? 'Our team responds to your messages within 2 hours' : 'Notre equipe repond a vos messages sous 2 heures'}
          </p>
        </div>
      </section>
    </main>
  )
}
