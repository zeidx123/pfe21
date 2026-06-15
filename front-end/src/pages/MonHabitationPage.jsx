import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { useTranslation } from 'react-i18next'
import './ProductPages.css'

const HERO_IMAGE_URL = 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1600&q=80'
const API_BASE = import.meta.env.DEV ? '' : 'http://localhost:8080'

const garanties = [
  {
    icon: '🏠',
    title: 'Incendie & explosion',
    desc: 'Couvrez les dégâts liés aux incendies et événements imprévus dans votre logement.'
  },
  {
    icon: '💧',
    title: 'Dégâts des eaux',
    desc: 'Protection en cas de fuite, infiltration ou rupture de canalisation.'
  },
  {
    icon: '🔐',
    title: 'Vol & vandalisme',
    desc: 'Sécurisez votre habitation et vos biens contre les actes malveillants.'
  }
]

const services = [
  {
    title: 'Déclaration sinistre habitation',
    desc: 'Déclarez rapidement votre sinistre et joignez vos documents en ligne.',
    img: 'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80'
  },
  {
    title: 'Expertise à domicile',
    desc: 'Un accompagnement rapide pour évaluer les dommages de votre logement.',
    img: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80'
  },
  {
    title: 'Suivi de remboursement',
    desc: 'Suivez le traitement de votre dossier et l’état de votre indemnisation.',
    img: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80'
  }
]

const chiffres = [
  { value: '24/7', label: 'Assistance habitation' },
  { value: '72h', label: 'Traitement du dossier' },
  { value: '160', label: 'Agences disponibles' },
  { value: '92%', label: 'Clients satisfaits' }
]

const etapes = [
  {
    step: '01',
    title: 'Déclarer les dégâts',
    desc: 'Décrivez le sinistre habitation et précisez le lieu, la date et le contrat.'
  },
  {
    step: '02',
    title: 'Envoyer justificatifs',
    desc: 'Ajoutez les photos et documents utiles pour accélérer l analyse du dossier.'
  },
  {
    step: '03',
    title: 'Suivre la prise en charge',
    desc: 'Consultez le statut, la décision et l indemnisation depuis votre espace client.'
  }
]

export default function MonHabitationPage() {
  const { t, i18n } = useTranslation()
  const isEn = String(i18n.resolvedLanguage || i18n.language || 'fr').toLowerCase().startsWith('en')
  const heroTitle = useMemo(() => t('home.products.items.habitation.title'), [t])
  const heroDesc = useMemo(() => t('home.products.items.habitation.desc'), [t])

  const [hasContract, setHasContract] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isHeroImageBroken, setIsHeroImageBroken] = useState(false)

  useEffect(() => {
    const checkContract = async () => {
      const token = localStorage.getItem('token')
      if (!token) {
        setIsLoading(false)
        return
      }
      try {
        const response = await axios.get(`${API_BASE}/api/utilisateurs/me`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const contracts = response.data.contrats || []
        const exists = contracts.some(c =>
          c.typeContrat?.toLowerCase() === 'habitation'
        )
        setHasContract(exists)
      } catch (err) {
        console.error("Check contract error:", err)
      } finally {
        setIsLoading(false)
      }
    }
    checkContract()
  }, [])

  const renderDeclareBtn = (className = "agences-btn agences-btn-primary") => {
    if (isLoading) return <button className={className} disabled>Vérification...</button>
    if (!hasContract) return (
      <Link
        to="/declaration-sinistre?type=HABITATION"
        className={className}
        title="Contrat non détecté automatiquement. Vous pouvez continuer la déclaration."
      >
        Déclarer un sinistre
      </Link>
    )
    return (
      <Link to="/declaration-sinistre?type=HABITATION" className={className}>
        Déclarer un sinistre
      </Link>
    )
  }

  return (
    <main className="product-page-v2">
      {/* ── Hero ── */}
      <section className="product-hero-section">
        <div className="container">
          <div className="product-hero-card">
            <div className="product-hero-copy">
              <p className="product-kicker">{heroTitle}</p>
              <h1>{heroTitle}</h1>
              <p className="product-hero-subtitle">
                {heroDesc}
              </p>

              <div className="product-hero-actions">
                {renderDeclareBtn()}
                <Link to="/contact" className="agences-btn agences-btn-secondary">
                  {isEn ? 'Contact us' : 'Nous contacter'}
                </Link>
              </div>

              <div className="product-hero-metrics">
                <article>
                  <strong>24/7</strong>
                  <span>Assistance habitation</span>
                </article>
                <article>
                  <strong>72h</strong>
                  <span>Traitement du dossier</span>
                </article>
                <article>
                  <strong>92%</strong>
                  <span>Clients satisfaits</span>
                </article>
              </div>
            </div>

            <div className="product-hero-media">
              {!isHeroImageBroken ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Assurance habitation"
                  onError={() => setIsHeroImageBroken(true)}
                  loading="lazy"
                />
              ) : (
                <div className="product-hero-fallback">
                  <h3>Assurance Habitation</h3>
                  <p>Image indisponible</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Guarantees ── */}
      <section className="section container product-section">
        <div className="product-section-header">
          <p className="product-kicker product-kicker-left">Nos garanties</p>
          <h2 className="product-section-title">Une couverture sur-mesure</h2>
        </div>
        <div className="product-guarantees-grid">
          {garanties.map((item) => (
            <article className="product-guarantee-card" key={item.title}>
              <span className="product-guarantee-icon">{item.icon}</span>
              <div className="product-guarantee-body">
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── Services ── */}
      <section className="section container product-section">
        <p className="product-kicker product-kicker-left">Services habitation</p>
        <h2 className="product-section-title">Un accompagnement clair en cas de sinistre</h2>
        <div className="product-services-grid">
          {services.map((item) => (
            <article className="product-service-card" key={item.title}>
              <div className="product-service-media">
                <img src={item.img} alt={item.title} loading="lazy" />
              </div>
              <div className="product-service-body">
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── Steps ── */}
      <section className="section container product-section">
        <p className="product-kicker product-kicker-left">Parcours sinistre</p>
        <h2 className="product-section-title">Comment traiter votre dossier habitation</h2>
        <div className="product-steps-grid">
          {etapes.map((item) => (
            <article className="product-step-card" key={item.step}>
              <span className="product-step-num">{item.step}</span>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── CTA / Stats ── */}
      <section className="section product-cta-section">
        <div className="container product-cta-layout">
          <div className="product-cta-copy">
            <h2>Déclarer un sinistre habitation</h2>
            <p>Envoyez vos justificatifs et suivez chaque étape de votre dossier depuis votre espace client.</p>
            <div className="product-cta-btn">
                {renderDeclareBtn("agences-btn agences-btn-primary")}
            </div>
          </div>
          <div className="product-stats-grid">
            {chiffres.map((item) => (
              <article className="product-stat-card" key={item.label}>
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
