import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import assurgoLogo from '../assets/assurgo-logo_Version2.svg'
import './AgencesPage.css'

const HERO_IMAGE_URL = 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80'

export default function AgencesPage() {
    const { i18n } = useTranslation()
    const isEn = String(i18n.resolvedLanguage || i18n.language || 'fr').toLowerCase().startsWith('en')
    const copy = isEn
        ? {
            kicker: 'Agency network',
            title: 'Find the nearest AssurGo agency',
            subtitle: 'Meet our advisors in person and get support tailored to your profile in every region of Tunisia.',
            imageAlt: 'Our agencies',
            imageFallbackTitle: 'Our agency network',
            imageFallbackDesc: 'Map preview unavailable',
            heroContact: 'Contact us',
            agencyCountLabel: 'Agencies',
            cityCountLabel: 'Cities covered',
            supportLabel: 'Advisor support',
            networkKicker: 'Nearby agencies',
            networkTitle: 'Choose your city and contact an agency',
            filterLabel: 'City',
            allCities: 'All cities',
            loading: 'Loading...',
            empty: 'No agency available.',
            noResults: 'No agency matches this city yet.',
            appointment: 'Book an appointment',
            address: 'Address',
            phone: 'Phone',
            openingHours: 'Opening hours',
            partnerTitle: 'Do you want to become a partner?',
            partnerDesc: 'Join the AssurGo network and benefit from our expertise and digital tools to grow your business.',
            learnMore: 'Learn more',
            salesPoints: 'Sales points',
            partnerSupport: 'Partner support'
        }
        : {
            kicker: 'Reseau d agences',
            title: 'Trouvez l\'agence AssurGo la plus proche',
            subtitle: 'Rencontrez nos conseillers en agence et profitez d un accompagnement adapte a votre profil dans chaque region de Tunisie.',
            imageAlt: 'Nos agences',
            imageFallbackTitle: 'Notre reseau d agences',
            imageFallbackDesc: 'Apercu carte indisponible',
            heroContact: 'Nous contacter',
            agencyCountLabel: 'Agences',
            cityCountLabel: 'Villes couvertes',
            supportLabel: 'Support conseiller',
            networkKicker: 'Agences proches',
            networkTitle: 'Choisissez votre ville et contactez une agence',
            filterLabel: 'Ville',
            allCities: 'Toutes les villes',
            loading: 'Chargement...',
            empty: 'Aucune agence disponible.',
            noResults: 'Aucune agence ne correspond a cette ville pour le moment.',
            appointment: 'Prendre rendez-vous',
            address: 'Adresse',
            phone: 'Telephone',
            openingHours: 'Horaires',
            partnerTitle: 'Vous souhaitez devenir partenaire ?',
            partnerDesc: 'Rejoignez le reseau AssurGo et beneficiez de notre expertise et de nos outils digitaux pour developper votre activite.',
            learnMore: 'En savoir plus',
            salesPoints: 'Points de vente',
            partnerSupport: 'Support partenaire'
        }

    const [agences, setAgences] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [selectedCity, setSelectedCity] = useState('all')
    const [isHeroImageBroken, setIsHeroImageBroken] = useState(false)

    useEffect(() => {
        fetch('/api/agences')
            .then((res) => res.json())
            .then((data) => setAgences(Array.isArray(data) ? data : []))
            .catch(() => setAgences([]))
            .finally(() => setIsLoading(false))
    }, [])

    const cityOptions = useMemo(() => {
        return [...new Set(
            agences
                .map((item) => String(item.ville || '').trim())
                .filter(Boolean)
        )].sort((a, b) => a.localeCompare(b, isEn ? 'en' : 'fr'))
    }, [agences, isEn])

    const filteredAgences = useMemo(() => {
        if (selectedCity === 'all') {
            return agences
        }
        return agences.filter((item) => String(item.ville || '').trim() === selectedCity)
    }, [agences, selectedCity])

    return (
        <main className="agences-page">
            <section className="agences-hero-section">
                <div className="container">
                    <div className="agences-hero-card">
                        <div className="agences-hero-copy">
                            <p className="agences-kicker">{copy.kicker}</p>
                            <h1>{copy.title}</h1>
                            <p className="agences-hero-subtitle">{copy.subtitle}</p>

                            <div className="agences-hero-actions">
                                <Link to="/contact" className="agences-btn agences-btn-primary">
                                    {copy.heroContact}
                                </Link>
                            </div>

                            <div className="agences-hero-metrics">
                                <article>
                                    <strong>{agences.length || 0}</strong>
                                    <span>{copy.agencyCountLabel}</span>
                                </article>
                                <article>
                                    <strong>{cityOptions.length || 0}</strong>
                                    <span>{copy.cityCountLabel}</span>
                                </article>
                                <article>
                                    <strong>24/7</strong>
                                    <span>{copy.supportLabel}</span>
                                </article>
                            </div>
                        </div>

                        <div className="agences-hero-media">
                            {!isHeroImageBroken ? (
                                <img
                                    src={HERO_IMAGE_URL}
                                    alt={copy.imageAlt}
                                    onError={() => setIsHeroImageBroken(true)}
                                    loading="lazy"
                                />
                            ) : (
                                <div className="agences-hero-fallback">
                                    <img src={assurgoLogo} alt="AssurGo" />
                                    <h3>{copy.imageFallbackTitle}</h3>
                                    <p>{copy.imageFallbackDesc}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            <section className="section container agences-list-section">
                <div className="agences-list-header">
                    <div>
                        <p className="agences-kicker agences-kicker-left">{copy.networkKicker}</p>
                        <h2>{copy.networkTitle}</h2>
                    </div>

                    <label className="agences-filter" htmlFor="agences-city-filter">
                        <span>{copy.filterLabel}</span>
                        <select
                            id="agences-city-filter"
                            value={selectedCity}
                            onChange={(event) => setSelectedCity(event.target.value)}
                        >
                            <option value="all">{copy.allCities}</option>
                            {cityOptions.map((city) => (
                                <option key={city} value={city}>{city}</option>
                            ))}
                        </select>
                    </label>
                </div>

                {isLoading ? (
                    <p className="text-muted agences-loading-text">{copy.loading}</p>
                ) : agences.length === 0 ? (
                    <p className="text-muted agences-loading-text">{copy.empty}</p>
                ) : filteredAgences.length === 0 ? (
                    <p className="text-muted agences-loading-text">{copy.noResults}</p>
                ) : (
                    <div className="agences-grid">
                        {filteredAgences.map((item) => {
                            const phoneHref = item.telephone ? `tel:${String(item.telephone).replace(/\s+/g, '')}` : null

                            return (
                                <article className="agence-card" key={item.id || `${item.nomAgence}-${item.ville}`}>
                                    <header>
                                        <h3>{item.nomAgence || 'AssurGo'}</h3>
                                        <span>{item.ville || '-'}</span>
                                    </header>

                                    <div className="agence-card-content">
                                        <p>
                                            <strong>{copy.address}:</strong> {item.adresse || '-'}
                                        </p>
                                        <p>
                                            <strong>{copy.phone}:</strong>{' '}
                                            {phoneHref ? (
                                                <a href={phoneHref}>{item.telephone}</a>
                                            ) : '-'}
                                        </p>
                                        <p>
                                            <strong>{copy.openingHours}:</strong> {item.horaires || '-'}
                                        </p>
                                    </div>

                                    {/* <div className="agence-card-actions">
                                        <Link to="/contact">{copy.appointment}</Link>
                                    </div> */}
                                </article>
                            )
                        })}
                    </div>
                )}
            </section>

            <section className="section agences-pulse-wrap">
                <div className="agences-pulse-content">
                    <div className="agences-pulse-circle"></div>
                    <p className="agences-pulse-text">
                        {isEn ? "Our agency network is continuously expanding" : "Notre reseau d'agences est en expansion continue"}
                    </p>
                </div>
            </section>
        </main>
    )
}
