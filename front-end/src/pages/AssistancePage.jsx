import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import assurgoLogo from '../assets/assurgo-logo_Version2.svg'
import './AssistancePage.css'

const HERO_IMAGE_URL =
  'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1600&q=80'

export default function AssistancePage() {
  const { i18n } = useTranslation()
  const isEn = String(i18n.resolvedLanguage || i18n.language || 'fr')
    .toLowerCase()
    .startsWith('en')

  const [isHeroImageBroken, setIsHeroImageBroken] = useState(false)

  const copy = isEn
    ? {
        kicker: 'Assistance',
        title: 'We are here for you, 24/7',
        subtitle:
          'Our expert teams are mobilised around the clock to guarantee your safety, wherever you are in Tunisia.',
        imageAlt: 'Assistance service',
        imageFallbackTitle: 'AssurGo Assistance',
        imageFallbackDesc: 'Image preview unavailable',
        heroBtn: 'View useful numbers',
        stat1Value: '45 min',
        stat1Label: 'Average wait',
        stat2Value: '24/7',
        stat2Label: 'Full availability',
        stat3Value: '+500',
        stat3Label: 'Approved providers',
        numbersKicker: 'Emergency numbers',
        numbersTitle: 'One call, immediate help',
        servicesKicker: 'Our services',
        servicesTitle: 'Dedicated support for every situation',
        stepsKicker: 'How it works',
        stepsTitle: 'Our intervention process',
        ctaTitle: 'How does intervention work?',
        ctaDesc:
          'As soon as you call, we locate the nearest approved provider for an average response in under 45 minutes.',
        ctaBtn: 'Track my intervention',
        liveLabel: 'Real-time dispatch active',
        avgWait: 'Average wait time',
        fullAvailability: 'Full availability',
        providers: 'Approved providers',
        immediateSupport: 'Immediate support',
      }
    : {
        kicker: 'Assistance',
        title: 'Nous sommes la pour vous, 24h/24 et 7j/7',
        subtitle:
          "Nos equipes d'experts sont mobilisees en permanence pour garantir votre securite et votre serenite, partout en Tunisie.",
        imageAlt: "Service d'assistance",
        imageFallbackTitle: 'AssurGo Assistance',
        imageFallbackDesc: 'Apercu image indisponible',
        heroBtn: 'Voir les numeros utiles',
        stat1Value: '45 min',
        stat1Label: "Temps d'attente moyen",
        stat2Value: '24/7',
        stat2Label: 'Disponibilite totale',
        stat3Value: '+500',
        stat3Label: 'Depanneurs agrees',
        numbersKicker: 'Numeros d urgence',
        numbersTitle: 'Un appel, une aide immediate',
        servicesKicker: 'Nos services',
        servicesTitle: 'Un accompagnement dedie a chaque situation',
        stepsKicker: 'Comment ca marche',
        stepsTitle: "Notre processus d'intervention",
        ctaTitle: "Comment se passe l'intervention ?",
        ctaDesc:
          "Des votre appel, nous geolocalisons le prestataire le plus proche pour une intervention moyenne en moins de 45 minutes.",
        ctaBtn: 'Suivre mon intervention',
        liveLabel: 'Suivi en temps reel actif',
        avgWait: "Temps d'attente moyen",
        fullAvailability: 'Disponibilite totale',
        providers: 'Depanneurs agrees',
        immediateSupport: 'Soutien immediat',
      }

  const contacts = isEn
    ? [
        {
          icon: '🚗',
          title: 'Car assistance',
          number: '70 255 001',
          desc: 'Available 24/7 for any roadside support or towing in Tunisia.',
        },
        {
          icon: '🏠',
          title: 'Home assistance',
          number: '70 255 002',
          desc: 'Emergency locksmith, plumbing, or electrical support at your home.',
        },
        {
          icon: '✈️',
          title: 'Travel assistance',
          number: '+216 70 255 003',
          desc: 'Medical support and repatriation during your trips abroad.',
        },
      ]
    : [
        {
          icon: '🚗',
          title: 'Assistance Automobile',
          number: '70 255 001',
          desc: "Disponible 24h/24 et 7j/7 pour tout depannage ou remorquage en Tunisie.",
        },
        {
          icon: '🏠',
          title: 'Assistance Habitation',
          number: '70 255 002',
          desc: "Urgence serrurerie, plomberie ou electricite a votre domicile.",
        },
        {
          icon: '✈️',
          title: 'Assistance Voyage',
          number: '+216 70 255 003',
          desc: "Support medical et rapatriement lors de vos deplacements a l'etranger.",
        },
      ]

  const services = isEn
    ? [
        {
          title: 'Roadside assistance',
          desc: 'Quick towing or on-site repair wherever you are in Tunisia.',
          img: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
        },
        {
          title: 'Home emergency',
          desc: 'Locksmith, plumber, or electrician dispatched within the hour.',
          img: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80',
        },
        {
          title: 'Medical repatriation',
          desc: 'Full coordination for medical evacuation and return during travel.',
          img: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80',
        },
      ]
    : [
        {
          title: 'Depannage routier',
          desc: "Remorquage ou reparation sur place ou que vous soyez en Tunisie.",
          img: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
        },
        {
          title: 'Urgence domicile',
          desc: "Serrurier, plombier ou electricien depeche a votre domicile dans l'heure.",
          img: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80',
        },
        {
          title: 'Rapatriement medical',
          desc: "Coordination complete pour evacuation sanitaire et retour lors de vos voyages.",
          img: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80',
        },
      ]

  const etapes = isEn
    ? [
        { step: '01', title: 'Call us', desc: 'Contact our 24/7 hotline and describe your situation to our operator.' },
        { step: '02', title: 'Provider dispatch', desc: 'We locate the nearest approved provider and dispatch them.' },
        { step: '03', title: 'Issue resolved', desc: 'The provider handles the situation and you receive a follow-up report.' },
      ]
    : [
        { step: '01', title: 'Appelez-nous', desc: "Contactez notre hotline 24/7 et decrivez votre situation a notre operateur." },
        { step: '02', title: 'Envoi du prestataire', desc: "Nous localisons le depanneur agree le plus proche et l'envoyons sur place." },
        { step: '03', title: 'Probleme resolu', desc: "Le prestataire intervient sur site et vous recevez un rapport de suivi." },
      ]

  return (
    <main className="assist-page">
      {/* ── Hero ── */}
      <section className="assist-hero-section">
        <div className="container">
          <div className="assist-hero-card">
            <div className="assist-hero-copy">
              <p className="assist-kicker">{copy.kicker}</p>
              <h1>{copy.title}</h1>
              <p className="assist-hero-subtitle">{copy.subtitle}</p>

              <div className="assist-hero-actions">
                <button
                  className="agences-btn agences-btn-primary"
                  onClick={() =>
                    document.getElementById('assist-numbers')?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  {copy.heroBtn}
                </button>
                <Link to="/contact" className="agences-btn agences-btn-secondary">
                  {isEn ? 'Contact us' : 'Nous contacter'}
                </Link>
              </div>

              <div className="assist-hero-metrics">
                <article>
                  <strong>{copy.stat1Value}</strong>
                  <span>{copy.stat1Label}</span>
                </article>
                <article>
                  <strong>{copy.stat2Value}</strong>
                  <span>{copy.stat2Label}</span>
                </article>
                <article>
                  <strong>{copy.stat3Value}</strong>
                  <span>{copy.stat3Label}</span>
                </article>
              </div>
            </div>

            <div className="assist-hero-media">
              {!isHeroImageBroken ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt={copy.imageAlt}
                  onError={() => setIsHeroImageBroken(true)}
                  loading="lazy"
                />
              ) : (
                <div className="assist-hero-fallback">
                  <img src={assurgoLogo} alt="AssurGo" />
                  <h3>{copy.imageFallbackTitle}</h3>
                  <p>{copy.imageFallbackDesc}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Emergency numbers ── */}
      <section id="assist-numbers" className="section container assist-section">
        <div className="assist-section-header">
          <p className="assist-kicker assist-kicker-left">{copy.numbersKicker}</p>
          <h2>{copy.numbersTitle}</h2>
        </div>
        <div className="assist-contacts-grid">
          {contacts.map((item) => (
            <article className="assist-contact-card" key={item.title}>
              <span className="assist-contact-icon">{item.icon}</span>
              <div className="assist-contact-body">
                <h3>{item.title}</h3>
                <a href={`tel:${item.number.replace(/\s+/g, '')}`} className="assist-contact-number">
                  {item.number}
                </a>
                <p>{item.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── Services ── */}
      <section className="section container assist-section">
        <p className="assist-kicker assist-kicker-left">{copy.servicesKicker}</p>
        <h2 className="assist-section-title">{copy.servicesTitle}</h2>
        <div className="assist-services-grid">
          {services.map((item) => (
            <article className="assist-service-card" key={item.title}>
              <div className="assist-service-media">
                <img src={item.img} alt={item.title} loading="lazy" />
              </div>
              <div className="assist-service-body">
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── Steps ── */}
      <section className="section container assist-section">
        <p className="assist-kicker assist-kicker-left">{copy.stepsKicker}</p>
        <h2 className="assist-section-title">{copy.stepsTitle}</h2>
        <div className="assist-steps-grid">
          {etapes.map((item) => (
            <article className="assist-step-card" key={item.step}>
              <span className="assist-step-num">{item.step}</span>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── CTA / Stats ── */}
      <section className="section assist-cta-section">
        <div className="container assist-cta-layout">
          <div className="assist-cta-copy">
            <h2>{copy.ctaTitle}</h2>
            <p>{copy.ctaDesc}</p>
            <div className="assist-live-badge">
              <div className="assist-pulse-circle" />
              <span>{copy.liveLabel}</span>
            </div>
            <Link to="/contact" className="agences-btn agences-btn-primary assist-cta-btn">
              {copy.ctaBtn}
            </Link>
          </div>
          <div className="assist-stats-grid">
            <article className="assist-stat-card">
              <strong>45 min</strong>
              <span>{copy.avgWait}</span>
            </article>
            <article className="assist-stat-card">
              <strong>24/7</strong>
              <span>{copy.fullAvailability}</span>
            </article>
            <article className="assist-stat-card">
              <strong>+500</strong>
              <span>{copy.providers}</span>
            </article>
            <article className="assist-stat-card">
              <strong>100%</strong>
              <span>{copy.immediateSupport}</span>
            </article>
          </div>
        </div>
      </section>

      {/* ── Pulse banner ── */}
      <section className="section assist-pulse-wrap">
        <div className="assist-pulse-content">
          <div className="assist-pulse-dot" />
          <p className="assist-pulse-text">
            {isEn
              ? 'Our assistance network is active around the clock'
              : "Notre reseau d'assistance est actif a toute heure"}
          </p>
        </div>
      </section>
    </main>
  )
}
