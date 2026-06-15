import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function ContractRequiredPage() {
  const { t, i18n } = useTranslation()
  const isEn = String(i18n.resolvedLanguage || i18n.language || 'fr').toLowerCase().startsWith('en')
  const location = useLocation()

  return (
    <main className="agences-page">
      <section className="agences-hero-section">
        <div className="container">
          <div className="agences-hero-card" style={{ gridTemplateColumns: '1fr' }}>
            <div className="agences-hero-copy">
              <p className="agences-kicker">{isEn ? 'Access restricted' : 'Accès restreint'}</p>
              <h1>{isEn ? 'An active contract is required' : 'Un contrat actif est requis'}</h1>
              <p className="agences-hero-subtitle">
                {isEn
                  ? 'You can view the available services, but you cannot access this page without the matching contract.'
                  : 'Vous pouvez voir les services disponibles, mais vous ne pouvez pas accéder à cette page sans le contrat correspondant.'}
              </p>

              <div className="agences-hero-actions" style={{ marginTop: '1.5rem', flexWrap: 'wrap' }}>
                <Link to="/profile" className="agences-btn agences-btn-primary">
                  {isEn ? 'Go to my profile' : 'Aller à mon profil'}
                </Link>
                <Link to="/contact" className="agences-btn agences-btn-secondary">
                  {isEn ? 'Contact us' : 'Nous contacter'}
                </Link>
              </div>

              <p className="text-muted" style={{ marginTop: '1rem' }}>
                {isEn ? 'Requested:' : 'Page demandée :'} <strong>{location.pathname}</strong>
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

