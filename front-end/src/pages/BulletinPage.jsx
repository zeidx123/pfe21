import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import './BulletinPage.css'

const formatDate = (value, locale) => {
    if (!value) return '-'
    return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(value))
}

const getLocalizedPublicationValue = (publication, field, isEn) => {
    if (!publication) return ''
    return String(publication[isEn ? `${field}En` : `${field}Fr`] || '').trim()
}

const toPublicationView = (publication, isEn, locale, copy) => {
    if (!publication) return null

    const title = getLocalizedPublicationValue(publication, 'titre', isEn) || copy.untitled
    const category = getLocalizedPublicationValue(publication, 'categorie', isEn) || copy.uncategorized
    const description = getLocalizedPublicationValue(publication, 'description', isEn) || copy.noDescription

    return {
        id: publication.id,
        imageUrl: publication.imageUrl,
        title,
        category,
        description,
        date: formatDate(publication.datePublication, locale)
    }
}

export default function BulletinPage() {
    const { i18n } = useTranslation()
    const isEn = String(i18n.resolvedLanguage || i18n.language || 'fr').toLowerCase().startsWith('en')
    const locale = isEn ? 'en-US' : 'fr-FR'
    const copy = isEn
        ? {
            kicker: 'Bulletin',
            title: 'News and expert advice',
            subtitle: 'Stay informed with our latest insurance updates, practical guides, and expert insights.',
            loading: 'Loading...',
            featured: 'Featured',
            latest: 'Latest publications',
            latestTitle: 'Fresh updates',
            latestHint: 'Publications are sorted from newest to oldest.',
            latestEmpty: 'No additional publication available for now.',
            empty: 'No publication available.',
            publishedCount: 'Publications online',
            latestUpdate: 'Latest update',
            activeLanguage: 'Active language',
            untitled: 'Untitled publication',
            uncategorized: 'General',
            noDescription: 'Content is not available in this language yet.',
            noImage: 'Image unavailable',
            newsletterTitle: 'Subscribe to our newsletter',
            newsletterDesc: 'Receive our top advice and latest updates every month directly in your inbox.',
            emailPlaceholder: 'your@email.com',
            newsletterFootnote: 'No spam, one digest per month.',
            subscribe: 'Subscribe'
        }
        : {
            kicker: 'Bulletin',
            title: 'Actualites et conseils d experts',
            subtitle: 'Retrouvez nos dernieres mises a jour assurance, nos guides pratiques et nos analyses metier.',
            loading: 'Chargement...',
            featured: 'A la une',
            latest: 'Dernieres publications',
            latestTitle: 'Publications recentes',
            latestHint: 'Les publications sont classees de la plus recente a la plus ancienne.',
            latestEmpty: 'Pas d autres publications pour le moment.',
            empty: 'Aucune publication disponible.',
            publishedCount: 'Publications en ligne',
            latestUpdate: 'Derniere mise a jour',
            activeLanguage: 'Langue active',
            untitled: 'Publication sans titre',
            uncategorized: 'General',
            noDescription: 'Contenu indisponible pour cette langue.',
            noImage: 'Image indisponible',
            newsletterTitle: 'Abonnez-vous a notre newsletter',
            newsletterDesc: 'Recevez chaque mois nos meilleurs conseils et nos actualites en avant-premiere directement dans votre boite mail.',
            emailPlaceholder: 'votre@email.com',
            newsletterFootnote: 'Sans spam, un seul digest par mois.',
            subscribe: 'S abonner'
        }

    const [publications, setPublications] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [hoveredPublication, setHoveredPublication] = useState(null)
    const location = useLocation()

    useEffect(() => {
        if (!isLoading && location.hash === '#dernieres-publications') {
            const element = document.getElementById('dernieres-publications')
            if (element) {
                setTimeout(() => {
                    element.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }, 100)
            }
        }
    }, [isLoading, location.hash])

    useEffect(() => {
        fetch('/api/publications')
            .then((res) => res.json())
            .then((data) => setPublications(Array.isArray(data) ? data : []))
            .catch(() => setPublications([]))
            .finally(() => setIsLoading(false))
    }, [])

    const defaultALaUne = publications.find((p) => p.aLaUne) || publications[0] || null
    const actualALaUne = hoveredPublication || defaultALaUne
    const autres = publications.filter((p) => p.id !== actualALaUne?.id)
    
    const featuredView = toPublicationView(actualALaUne, isEn, locale, copy)
    const publicationsCountLabel = String(publications.length).padStart(2, '0')
    const latestDateLabel = featuredView?.date || '-'

    return (
        <main className="bulletin-page">
            <section className="bulletin-hero">
                <div className="container bulletin-hero-inner">
                    <p className="bulletin-kicker">{copy.kicker}</p>
                    <h1 className="bulletin-hero-title">{copy.title}</h1>
                    <p className="bulletin-hero-subtitle">{copy.subtitle}</p>

                    <div className="bulletin-hero-stats">
                        <article className="bulletin-stat-card">
                            <span>{publicationsCountLabel}</span>
                            <p>{copy.publishedCount}</p>
                        </article>
                        <article className="bulletin-stat-card">
                            <span>{latestDateLabel}</span>
                            <p>{copy.latestUpdate}</p>
                        </article>
                        <article className="bulletin-stat-card">
                            <span>{isEn ? 'EN' : 'FR'}</span>
                            <p>{copy.activeLanguage}</p>
                        </article>
                    </div>
                </div>
            </section>

            <section className="section container bulletin-featured-section">
                {isLoading ? (
                    <div className="bulletin-skeleton bulletin-skeleton-featured" aria-hidden="true" />
                ) : featuredView ? (
                    <article className="bulletin-featured-card" key={featuredView.id}>
                        <div className="bulletin-featured-media">
                            {featuredView.imageUrl ? (
                                <img src={featuredView.imageUrl} alt={featuredView.title} />
                            ) : (
                                <div className="bulletin-featured-fallback">{copy.noImage}</div>
                            )}
                        </div>
                        <div className="bulletin-featured-content">
                            <div className="bulletin-featured-topline">
                                <span className="bulletin-pill">{copy.featured}</span>
                                <span className="bulletin-date">{featuredView.date}</span>
                            </div>
                            <h2>{featuredView.title}</h2>
                            <p>{featuredView.description}</p>
                            <div className="bulletin-chip">{featuredView.category}</div>
                        </div>
                    </article>
                ) : (
                    <div className="bulletin-empty-card">
                        <h3>{copy.empty}</h3>
                    </div>
                )}
            </section>

            <section id="dernieres-publications" className="section container bulletin-latest-section">
                <div className="bulletin-section-head">
                    <div>
                        <p className="bulletin-kicker bulletin-kicker-left">{copy.latest}</p>
                        <h2 className="bulletin-section-title">{copy.latestTitle}</h2>
                    </div>
                    <p className="bulletin-section-note">{copy.latestHint}</p>
                </div>

                {isLoading ? (
                    <div className="bulletin-grid">
                        <div className="bulletin-skeleton bulletin-skeleton-card" aria-hidden="true" />
                        <div className="bulletin-skeleton bulletin-skeleton-card" aria-hidden="true" />
                        <div className="bulletin-skeleton bulletin-skeleton-card" aria-hidden="true" />
                    </div>
                ) : autres.length === 0 ? (
                    <div className="bulletin-empty-card">
                        <h3>{copy.latestEmpty}</h3>
                    </div>
                ) : (
                    <div className="bulletin-grid" onMouseLeave={() => setHoveredPublication(null)}>
                        {autres.map((item) => {
                            const view = toPublicationView(item, isEn, locale, copy)

                            return (
                                <article 
                                    className="bulletin-card" 
                                    key={view.id || item.id}
                                    onMouseEnter={() => setHoveredPublication(item)}
                                >
                                    <div className="bulletin-card-media">
                                        {view.imageUrl ? (
                                            <img src={view.imageUrl} alt={view.title} />
                                        ) : (
                                            <div className="bulletin-card-fallback">{copy.noImage}</div>
                                        )}
                                    </div>
                                    <div className="bulletin-card-body">
                                        <div className="bulletin-card-meta">
                                            <span>{view.category}</span>
                                            <span>{view.date}</span>
                                        </div>
                                        <h3>{view.title}</h3>
                                        <p>{view.description}</p>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                )}
            </section>

            <section className="section bulletin-pulse-wrap">
                <div className="bulletin-pulse-content">
                    <div className="bulletin-pulse-circle"></div>
                    <p className="bulletin-pulse-text">
                        {isEn ? "Stay connected with us for more updates" : "Restez connectes pour ne rien manquer de nos actualites"}
                    </p>
                </div>
            </section>
        </main>
    )
}
