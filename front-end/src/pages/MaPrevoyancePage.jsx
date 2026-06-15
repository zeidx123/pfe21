import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { useTranslation } from 'react-i18next'
import './ProductPages.css'

const HERO_IMAGE_URL = 'https://images.unsplash.com/photo-1475503572774-15a45e5d60b9?auto=format&fit=crop&w=1600&q=80'
const API_BASE = import.meta.env.DEV ? '' : 'http://localhost:8080'

const garanties = [
  {
    icon: '👨‍👩‍👧',
    title: 'Protection famille',
    desc: 'Préservez l’équilibre de vos proches en cas d’imprévu majeur.'
  },
  {
    icon: '💼',
    title: 'Capital avenir',
    desc: 'Constituez un capital pour financer les projets importants de votre famille.'
  },
  {
    icon: '❤️',
    title: 'Sérénité long terme',
    desc: 'Des solutions de prévoyance pour préparer l’avenir avec confiance.'
  }
]

const services = [
  {
    title: 'Bilan prévoyance',
    desc: 'Analysez vos besoins et choisissez la formule la plus adaptée.',
    img: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80'
  },
  {
    title: 'Accompagnement expert',
    desc: 'Nos conseillers vous accompagnent pour construire une couverture sur mesure.',
    img: 'https://images.unsplash.com/photo-1556155092-490a1ba16284?auto=format&fit=crop&w=1200&q=80'
  },
  {
    title: 'Suivi personnalisé',
    desc: 'Adaptez votre contrat selon l’évolution de votre situation personnelle.',
    img: 'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=80'
  }
]

const chiffres = [
  { value: '65', label: 'Années d’expertise' },
  { value: '500+', label: 'Conseillers dédiés' },
  { value: '24/7', label: 'Support client' },
  { value: '94%', label: 'Clients fidèles' }
]

const etapes = [
  {
    step: '01',
    title: 'Déclarer la situation',
    desc: 'Renseignez votre contrat et la situation concernée dans le formulaire sinistre.'
  },
  {
    step: '02',
    title: 'Ajouter les justificatifs',
    desc: 'Chargez les documents nécessaires pour une analyse rapide de votre dossier.'
  },
  {
    step: '03',
    title: 'Recevoir la décision',
    desc: 'Suivez la décision et les prochaines étapes de prise en charge.'
  }
]

export default function MaPrevoyancePage() {
  const { t, i18n } = useTranslation()
  const isEn = String(i18n.resolvedLanguage || i18n.language || 'fr').toLowerCase().startsWith('en')
  const heroTitle = useMemo(() => t('home.products.items.prevoyance.title'), [t])
  const heroDesc = useMemo(() => t('home.products.items.prevoyance.desc'), [t])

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
          c.typeContrat?.toLowerCase() === 'prevoyance'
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
        to="/declaration-sinistre?type=PREVOYANCE"
        className={className}
        title="Contrat non détecté automatiquement. Vous pouvez continuer la déclaration."
      >
        Déclarer un sinistre
      </Link>
    )
    return (
      <Link to="/declaration-sinistre?type=PREVOYANCE" className={className}>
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
                  <strong>65</strong>
                  <span>Années d’expertise</span>
                </article>
                <article>
                  <strong>500+</strong>
                  <span>Conseillers dédiés</span>
                </article>
                <article>
                  <strong>94%</strong>
                  <span>Clients fidèles</span>
                </article>
              </div>
            </div>

            <div className="product-hero-media">
              {!isHeroImageBroken ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Prévoyance famille"
                  onError={() => setIsHeroImageBroken(true)}
                  loading="lazy"
                />
              ) : (
                <div className="product-hero-fallback">
                  <h3>Assurance Prévoyance</h3>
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
        <p className="product-kicker product-kicker-left">Services prévoyance</p>
        <h2 className="product-section-title">Un accompagnement durable et personnalisé</h2>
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
        <h2 className="product-section-title">Comment traiter votre dossier prévoyance</h2>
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
            <h2>Construire ma protection future</h2>
            <p>Suivez vos contrats et mettez à jour vos garanties selon vos objectifs de vie en ligne.</p>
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
