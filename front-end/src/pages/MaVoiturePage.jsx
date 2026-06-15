import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { useTranslation } from 'react-i18next'
import './ProductPages.css'

const HERO_IMAGE_URL = 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1600&q=80'
const API_BASE = import.meta.env.DEV ? '' : 'http://localhost:8080'

const garanties = [
  {
    icon: '🛡️',
    title: 'Responsabilité civile',
    desc: 'Protection essentielle pour couvrir les dommages causés à des tiers.'
  },
  {
    icon: '🚘',
    title: 'Tous risques',
    desc: 'Une couverture complète pour protéger votre véhicule au quotidien.'
  },
  {
    icon: '🛠️',
    title: 'Assistance 24/7',
    desc: 'Une aide rapide partout en Tunisie en cas de panne ou d’accident.'
  }
]

const services = [
  {
    title: 'Déclaration rapide',
    desc: 'Déclarez votre sinistre auto en quelques minutes depuis votre espace client.',
    img: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80'
  },
  {
    title: 'Remorquage & assistance',
    desc: 'Bénéficiez d’une assistance 24/7 en cas de panne, accident ou immobilisation.',
    img: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'
  },
  {
    title: 'Suivi du dossier',
    desc: 'Suivez chaque étape du traitement de votre dossier avec une visibilité claire.',
    img: 'https://images.unsplash.com/photo-1549924231-f129b911e442?auto=format&fit=crop&w=1200&q=80'
  }
]

const chiffres = [
  { value: '24/7', label: 'Assistance routière' },
  { value: '48h', label: 'Prise en charge initiale' },
  { value: '160', label: 'Agences partenaires' },
  { value: '95%', label: 'Clients satisfaits' }
]

const etapes = [
  {
    step: '01',
    title: 'Déclarer en ligne',
    desc: 'Remplissez le formulaire sinistre auto et ajoutez les photos de l accident.'
  },
  {
    step: '02',
    title: 'Analyse du dossier',
    desc: 'Le dossier est analysé automatiquement puis orienté vers validation si besoin.'
  },
  {
    step: '03',
    title: 'Décision & indemnisation',
    desc: 'Vous suivez la décision et le montant directement depuis votre espace client.'
  }
]

export default function MaVoiturePage() {
  const { t, i18n } = useTranslation()
  const isEn = String(i18n.resolvedLanguage || i18n.language || 'fr').toLowerCase().startsWith('en')
  const heroTitle = useMemo(() => t('home.products.items.voiture.title'), [t])
  const heroDesc = useMemo(() => t('home.products.items.voiture.desc'), [t])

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
          c.typeContrat?.toLowerCase() === 'auto' ||
          c.typeContrat?.toLowerCase() === 'voiture'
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
        to="/declaration-sinistre?type=AUTO"
        className={className}
        title="Contrat non détecté automatiquement. Vous pouvez continuer la déclaration."
      >
        Déclarer un sinistre
      </Link>
    )
    return (
      <Link to="/declaration-sinistre?type=AUTO" className={className}>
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
                  <span>Assistance routière</span>
                </article>
                <article>
                  <strong>48h</strong>
                  <span>Prise en charge</span>
                </article>
                <article>
                  <strong>95%</strong>
                  <span>Clients satisfaits</span>
                </article>
              </div>
            </div>

            <div className="product-hero-media">
              {!isHeroImageBroken ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Assurance automobile"
                  onError={() => setIsHeroImageBroken(true)}
                  loading="lazy"
                />
              ) : (
                <div className="product-hero-fallback">
                  <h3>Assurance Auto</h3>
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
        <p className="product-kicker product-kicker-left">Services auto</p>
        <h2 className="product-section-title">Des services pensés pour votre mobilité</h2>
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
        <h2 className="product-section-title">Comment traiter votre dossier auto</h2>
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
            <h2>Déclarer un sinistre automobile</h2>
            <p>Déclarez votre sinistre en ligne puis suivez chaque étape du traitement en temps réel grâce à notre assistance dédiée.</p>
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
