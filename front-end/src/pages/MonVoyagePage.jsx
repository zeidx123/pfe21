import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { useTranslation } from 'react-i18next'
import './ProductPages.css'

const HERO_IMAGE_URL = 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1600&q=80'
const API_BASE = import.meta.env.DEV ? '' : 'http://localhost:8080'

const garanties = [
  {
    icon: '🌍',
    title: 'Assistance internationale',
    desc: 'Bénéficiez d’une assistance avant et pendant vos voyages à l’étranger.'
  },
  {
    icon: '🩺',
    title: 'Frais médicaux',
    desc: 'Prise en charge des frais médicaux urgents durant votre séjour.'
  },
  {
    icon: '🧳',
    title: 'Bagages protégés',
    desc: 'Couverture en cas de perte, vol ou retard de vos bagages.'
  }
]

const services = [
  {
    title: 'Attestation rapide',
    desc: 'Recevez votre attestation d’assurance voyage en quelques instants.',
    img: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80'
  },
  {
    title: 'Assistance santé',
    desc: 'Un réseau d’assistance disponible pour orienter vos soins à l’étranger.',
    img: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80'
  },
  {
    title: 'Support 24/7',
    desc: 'Contactez nos équipes jour et nuit pour une aide immédiate.',
    img: 'https://images.unsplash.com/photo-1529070538774-1843cb3265df?auto=format&fit=crop&w=1200&q=80'
  }
]

const chiffres = [
  { value: '24/7', label: 'Assistance voyage' },
  { value: '120+', label: 'Pays couverts' },
  { value: '2h', label: 'Réponse initiale' },
  { value: '96%', label: 'Satisfaction client' }
]

const etapes = [
  {
    step: '01',
    title: 'Déclarer l incident',
    desc: 'Signalez rapidement le sinistre voyage avec les informations de votre séjour.'
  },
  {
    step: '02',
    title: 'Uploader les pièces',
    desc: 'Ajoutez billets, factures et justificatifs médicaux si nécessaires.'
  },
  {
    step: '03',
    title: 'Décision du dossier',
    desc: 'Recevez la décision et le montant proposé après analyse de votre dossier.'
  }
]

export default function MonVoyagePage() {
  const { t, i18n } = useTranslation()
  const isEn = String(i18n.resolvedLanguage || i18n.language || 'fr').toLowerCase().startsWith('en')
  const heroTitle = useMemo(() => t('home.products.items.voyage.title'), [t])
  const heroDesc = useMemo(() => t('home.products.items.voyage.desc'), [t])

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
          c.typeContrat?.toLowerCase() === 'voyage'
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
        to="/declaration-sinistre?type=VOYAGE"
        className={className}
        title="Contrat non détecté automatiquement. Vous pouvez continuer la déclaration."
      >
        Déclarer un sinistre
      </Link>
    )
    return (
      <Link to="/declaration-sinistre?type=VOYAGE" className={className}>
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
                  <span>Assistance voyage</span>
                </article>
                <article>
                  <strong>120+</strong>
                  <span>Pays couverts</span>
                </article>
                <article>
                  <strong>96%</strong>
                  <span>Satisfaction client</span>
                </article>
              </div>
            </div>

            <div className="product-hero-media">
              {!isHeroImageBroken ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Assurance voyage"
                  onError={() => setIsHeroImageBroken(true)}
                  loading="lazy"
                />
              ) : (
                <div className="product-hero-fallback">
                  <h3>Assurance Voyage</h3>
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
        <p className="product-kicker product-kicker-left">Services voyage</p>
        <h2 className="product-section-title">Des services utiles à chaque destination</h2>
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
        <h2 className="product-section-title">Comment traiter votre dossier voyage</h2>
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
            <h2>Obtenir mon attestation voyage</h2>
            <p>Accédez à vos documents et suivez vos demandes directement depuis votre espace client.</p>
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
