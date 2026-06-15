import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import assurgoLogo from '../assets/assurgo-logo_Version2.svg'
import './HomePage.css'

const NEWS_IMAGE_URL =
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1600&q=80'

export default function HomePage() {
  const { t, i18n } = useTranslation()
  const isEn = String(i18n.resolvedLanguage || i18n.language || 'fr')
    .toLowerCase()
    .startsWith('en')

  const productsSectionRef = useRef(null)
  const [isNewsImageBroken, setIsNewsImageBroken] = useState(false)

  const products = [
    {
      icon: '🏠',
      title: t('home.products.items.habitation.title'),
      desc: t('home.products.items.habitation.desc'),
      to: '/mon-habitation',
    },
    {
      icon: '✈️',
      title: t('home.products.items.voyage.title'),
      desc: t('home.products.items.voyage.desc'),
      to: '/mon-voyage',
    },
    {
      icon: '💚',
      title: t('home.products.items.prevoyance.title'),
      desc: t('home.products.items.prevoyance.desc'),
      to: '/ma-prevoyance',
    },
    {
      icon: '🚗',
      title: t('home.products.items.voiture.title'),
      desc: t('home.products.items.voiture.desc'),
      to: '/ma-voiture',
    },
  ]

  const demarches = [
    {
      title: t('home.demarches.items.auto.title'),
      desc: t('home.demarches.items.auto.desc'),
      img: 'https://images.unsplash.com/photo-1486006920555-c77dcf18193c?auto=format&fit=crop&w=1000&q=80',
    },
    {
      title: t('home.demarches.items.hab.title'),
      desc: t('home.demarches.items.hab.desc'),
      img: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80',
    },
    {
      title: t('home.demarches.items.constat.title'),
      desc: t('home.demarches.items.constat.desc'),
      img: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1000&q=80',
    },
  ]

  const chiffres = [
    { value: '65', label: t('home.stats.items.exp') },
    { value: '160', label: t('home.stats.items.agences') },
    { value: '500+', label: t('home.stats.items.collab') },
    { value: '24/7', label: t('home.stats.items.assist') },
  ]

  return (
    <main className="home-page-v2">

      {/* ══════════════════════════════════
          HERO  — same card pattern as AgencesPage
      ════════════════════════════════════ */}
      <section className="home-hero-section">
        <div className="container">
          <div className="home-hero-card">
            {/* Left copy */}
            <div className="home-hero-copy">
              <p className="home-kicker">{t('home.products.kicker')}</p>
              <h1>{t('home.hero.title')}</h1>
              <p className="home-hero-accent">{t('home.hero.subtitle')}</p>
              <p className="home-hero-subtitle">{t('home.hero.desc')}</p>

              <div className="home-hero-actions">
                <button
                  type="button"
                  className="agences-btn agences-btn-primary"
                  onClick={() =>
                    productsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                >
                  {t('common.discover')}
                </button>
                <Link to="/contact" className="agences-btn agences-btn-secondary">
                  {isEn ? 'Contact us' : 'Nous contacter'}
                </Link>
              </div>

              <div className="home-hero-metrics">
                <article>
                  <strong>65</strong>
                  <span>{t('home.stats.items.exp')}</span>
                </article>
                <article>
                  <strong>160</strong>
                  <span>{t('home.stats.items.agences')}</span>
                </article>
                <article>
                  <strong>24/7</strong>
                  <span>{t('home.stats.items.assist')}</span>
                </article>
              </div>
            </div>

            {/* Right media */}
            <div className="home-hero-media">
              <div className="home-hero-bg-image" role="img" aria-label={isEn ? 'AssurGo — insurance' : 'AssurGo — assurance'} />
              <div className="home-hero-overlay-card">
                <img src={assurgoLogo} alt="AssurGo" />
                <p>{isEn ? 'Trusted since 1960' : 'De confiance depuis 1960'}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════
          PRODUCTS
      ════════════════════════════════════ */}
      <section
        className="section container home-section"
        ref={productsSectionRef}
        id="nos-produits"
      >
        <div className="home-section-header">
          <p className="home-kicker home-kicker-left">{t('home.products.kicker')}</p>
          <h2 className="home-section-title">{t('home.products.title')}</h2>
        </div>

        <div className="home-products-grid">
          {products.map((item) => (
            <Link to={item.to} className="home-product-card" key={item.title}>
              <span className="home-product-icon">{item.icon}</span>
              <div className="home-product-body">
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
              <span className="home-product-arrow">→</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════
          NEWS / HIGHLIGHT
      ════════════════════════════════════ */}
      <section className="section container home-section">
        <div className="home-section-header">
          <p className="home-kicker home-kicker-left">{t('home.news.kicker')}</p>
          <h2 className="home-section-title">{t('home.news.title')}</h2>
        </div>

        <div className="home-news-card">
          <div className="home-news-media">
            {!isNewsImageBroken ? (
              <img
                src={NEWS_IMAGE_URL}
                alt={t('home.news.cardTitle')}
                onError={() => setIsNewsImageBroken(true)}
                loading="lazy"
              />
            ) : (
              <div className="home-news-fallback">
                <img src={assurgoLogo} alt="AssurGo" />
                <p>{isEn ? 'News preview unavailable' : 'Apercu indisponible'}</p>
              </div>
            )}
          </div>
          <div className="home-news-copy">
            <span className="home-news-tag">{t('home.news.tag')}</span>
            <h3>{t('home.news.cardTitle')}</h3>
            <p>{t('home.news.cardDesc')}</p>
            <Link
              to="/bulletin#dernieres-publications"
              className="agences-btn agences-btn-primary"
            >
              {t('home.news.link')}
            </Link>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════
          DEMARCHES (services cards)
      ════════════════════════════════════ */}
      <section className="section container home-section">
        <div className="home-section-header">
          <p className="home-kicker home-kicker-left">{t('home.demarches.kicker')}</p>
          <h2 className="home-section-title">{t('home.demarches.title')}</h2>
        </div>

        <div className="home-demarche-grid">
          {demarches.map((item) => (
            <article className="home-demarche-card" key={item.title}>
              <div className="home-demarche-media">
                <img src={item.img} alt={item.title} loading="lazy" />
              </div>
              <div className="home-demarche-body">
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════
          STATS  — same pattern as AgencesPage metrics
      ════════════════════════════════════ */}
      <section className="section home-stats-section">
        <div className="container home-stats-layout">
          <div className="home-stats-copy">
            <p className="home-kicker home-kicker-left">{t('home.stats.kicker')}</p>
            <h2 className="home-section-title home-section-title-left">
              {t('home.stats.title')}
            </h2>
            <p className="home-stats-desc">{t('home.stats.desc')}</p>
            <Link to="/agences" className="agences-btn agences-btn-primary">
              {t('common.readMore')}
            </Link>
          </div>

          <div className="home-stats-grid">
            {chiffres.map((item) => (
              <article className="home-stat-card" key={item.label}>
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════
          FOOTER-TOP  (3 pillars)
      ════════════════════════════════════ */}
      <section className="home-pillars-section">
        <div className="container home-pillars-grid">
          {[
            { icon: '🏆', label: t('home.footerTop.pro') },
            { icon: '💡', label: t('home.footerTop.innov') },
            { icon: '🛡️', label: t('home.footerTop.assist') },
          ].map((p) => (
            <div className="home-pillar-card" key={p.label}>
              <span className="home-pillar-icon">{p.icon}</span>
              <h4>{p.label}</h4>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════
          PULSE BANNER (same as AgencesPage)
      ════════════════════════════════════ */}
      <section className="section home-pulse-wrap">
        <div className="home-pulse-content">
          <div className="home-pulse-circle" />
          <p className="home-pulse-text">
            {isEn
              ? 'AssurGo — protecting Tunisians for over 65 years'
              : 'AssurGo — protecteur des Tunisiens depuis plus de 65 ans'}
          </p>
        </div>
      </section>
    </main>
  )
}
