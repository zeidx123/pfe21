import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import {
  DEFAULT_SINISTRE_TYPES,
  getDeclarationRoute,
  getSinistreDisplayLabel,
  getSinistreRoute,
  matchContractToSinistreType,
  normalizeSinistreTypes,
  normalizeTypeCode,
  normalizeTypeToken
} from '../utils/sinistreTypeMeta'

const IMAGE_BY_CODE = {
  AUTO: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=80',
  HABITATION: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1400&q=80',
  VOYAGE: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1400&q=80',
  PREVOYANCE: 'https://images.unsplash.com/photo-1475503572774-15a45e5d60b9?auto=format&fit=crop&w=1400&q=80'
}

const HERO_TITLE_BY_CODE = {
  fr: {
    AUTO: 'Assurance auto simple, rapide et complete',
    HABITATION: 'Assurance habitation simple, rapide et complete',
    VOYAGE: 'Assurance voyage simple, rapide et complete',
    PREVOYANCE: 'Assurance prevoyance simple, rapide et complete'
  },
  en: {
    AUTO: 'Simple, fast, and complete car insurance',
    HABITATION: 'Simple, fast, and complete home insurance',
    VOYAGE: 'Simple, fast, and complete travel insurance',
    PREVOYANCE: 'Simple, fast, and complete life coverage'
  }
}

const HERO_TAG_BY_CODE = {
  fr: {
    AUTO: 'Protection automobile',
    HABITATION: 'Protection habitation',
    VOYAGE: 'Protection voyage',
    PREVOYANCE: 'Protection prevoyance'
  },
  en: {
    AUTO: 'Car protection',
    HABITATION: 'Home protection',
    VOYAGE: 'Travel protection',
    PREVOYANCE: 'Life protection'
  }
}

const HERO_SUBTITLE_BY_CODE = {
  fr: {
    AUTO: 'Roulez en toute tranquillite avec AssurGo',
    HABITATION: 'Vivez en toute tranquillite avec AssurGo',
    VOYAGE: 'Voyagez en toute tranquillite avec AssurGo',
    PREVOYANCE: 'Preparez l avenir en toute tranquillite avec AssurGo'
  },
  en: {
    AUTO: 'Drive with peace of mind with AssurGo',
    HABITATION: 'Live with peace of mind with AssurGo',
    VOYAGE: 'Travel with peace of mind with AssurGo',
    PREVOYANCE: 'Prepare your future with peace of mind with AssurGo'
  }
}

const DEFAULT_GARANTIES_BY_LANG = {
  fr: [
    {
      icon: '🛡️',
      title: 'Responsabilite civile',
      desc: 'Protection essentielle pour couvrir les dommages causes a des tiers.'
    },
    {
      icon: '🚘',
      title: 'Tous risques',
      desc: 'Une couverture complete pour proteger votre contrat au quotidien.'
    },
    {
      icon: '🛠️',
      title: 'Assistance 24/7',
      desc: 'Une aide rapide partout en Tunisie en cas de panne ou d accident.'
    }
  ],
  en: [
    {
      icon: '🛡️',
      title: 'Third-party liability',
      desc: 'Essential protection to cover damages caused to third parties.'
    },
    {
      icon: '🚘',
      title: 'Comprehensive cover',
      desc: 'Complete coverage to protect your policy every day.'
    },
    {
      icon: '🛠️',
      title: '24/7 assistance',
      desc: 'Fast support anywhere in Tunisia in case of breakdown or accident.'
    }
  ]
}

const DEFAULT_SERVICES_BY_LANG = {
  fr: [
    {
      title: 'Declaration rapide',
      desc: 'Declarez votre sinistre en quelques minutes depuis votre espace client.',
      img: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80'
    },
    {
      title: 'Remorquage & assistance',
      desc: 'Beneficiez d une assistance 24/7 en cas de panne, accident ou immobilisation.',
      img: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'
    },
    {
      title: 'Suivi du dossier',
      desc: 'Suivez chaque etape du traitement de votre dossier avec une visibilite claire.',
      img: 'https://images.unsplash.com/photo-1549924231-f129b911e442?auto=format&fit=crop&w=1200&q=80'
    }
  ],
  en: [
    {
      title: 'Quick declaration',
      desc: 'Report your claim in a few minutes from your customer area.',
      img: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80'
    },
    {
      title: 'Towing & roadside assistance',
      desc: 'Get 24/7 support in case of breakdown, accident, or immobilization.',
      img: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'
    },
    {
      title: 'Case tracking',
      desc: 'Follow every processing step of your claim with clear visibility.',
      img: 'https://images.unsplash.com/photo-1549924231-f129b911e442?auto=format&fit=crop&w=1200&q=80'
    }
  ]
}

const DEFAULT_STEPS_BY_LANG = {
  fr: [
    {
      step: '01',
      title: 'Declarer en ligne',
      desc: 'Remplissez le formulaire sinistre et ajoutez les photos de l accident.'
    },
    {
      step: '02',
      title: 'Analyse du dossier',
      desc: 'Le dossier est analyse automatiquement puis oriente vers validation si besoin.'
    },
    {
      step: '03',
      title: 'Decision & indemnisation',
      desc: 'Vous suivez la decision et le montant directement depuis votre espace client.'
    }
  ],
  en: [
    {
      step: '01',
      title: 'Declare online',
      desc: 'Fill in the claim form and attach photos of the accident.'
    },
    {
      step: '02',
      title: 'Case analysis',
      desc: 'Your file is analyzed automatically and routed for validation when needed.'
    },
    {
      step: '03',
      title: 'Decision & compensation',
      desc: 'Track the decision and compensation amount directly from your customer area.'
    }
  ]
}

const DEFAULT_STATS_BY_LANG = {
  fr: [
    { value: '24/7', label: 'Assistance routiere' },
    { value: '48h', label: 'Prise en charge initiale' },
    { value: '160', label: 'Agences partenaires' },
    { value: '95%', label: 'Clients satisfaits' }
  ],
  en: [
    { value: '24/7', label: 'Roadside assistance' },
    { value: '48h', label: 'Initial handling' },
    { value: '160', label: 'Partner agencies' },
    { value: '95%', label: 'Satisfied clients' }
  ]
}

const DEFAULT_COPY_BY_LANG = {
  fr: {
    guaranteesTitle: 'Nos garanties',
    servicesKickerPrefix: 'Services',
    servicesTitle: 'Des services penses pour votre mobilite',
    flowKicker: 'Parcours sinistre',
    flowTitle: 'Comment traiter votre dossier automobile',
    statsTitle: 'Declarer un sinistre automobile',
    statsDescription: 'Declarez votre sinistre en ligne puis suivez chaque etape du traitement en temps reel.',
    heroDescription: 'Choisissez une formule adaptee a votre profil et profitez d un accompagnement humain a chaque etape.',
    declareButton: 'Declarer un sinistre',
    loadingText: 'Chargement du type de sinistre...',
    contractRequiredTitle: 'Vous devez posseder un contrat actif pour ce type de sinistre.',
    checkingText: 'Verification...'
  },
  en: {
    guaranteesTitle: 'Our coverages',
    servicesKickerPrefix: 'Services',
    servicesTitle: 'Services designed for your mobility',
    flowKicker: 'Claim journey',
    flowTitle: 'How your car claim is handled',
    statsTitle: 'Declare a car claim',
    statsDescription: 'Report your claim online and track every processing step in real time.',
    heroDescription: 'Choose a plan tailored to your profile and get human support at every step.',
    declareButton: 'Declare a claim',
    loadingText: 'Loading claim type...',
    contractRequiredTitle: 'You need an active contract for this claim type.',
    checkingText: 'Checking...'
  }
}

const normalizeText = (value) => String(value || '').trim()

const getUiLanguage = (value) => (String(value || 'fr').toLowerCase().startsWith('en') ? 'en' : 'fr')

const getLocalizedValue = (typeItem, frKey, enKey, language) => {
  const useEn = language === 'en'
  return normalizeText(typeItem?.[useEn ? enKey : frKey])
}

const parseTripleRaw = (rawValue, mapKeys) => {
  const lines = String(rawValue || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  return lines
    .map((line) => {
      const [first = '', second = '', ...rest] = line.split('|')
      const third = rest.join('|')
      return {
        [mapKeys[0]]: first.trim(),
        [mapKeys[1]]: second.trim(),
        [mapKeys[2]]: third.trim()
      }
    })
    .filter((item) => normalizeText(item[mapKeys[0]]) || normalizeText(item[mapKeys[1]]) || normalizeText(item[mapKeys[2]]))
}

const parseDoubleRaw = (rawValue, mapKeys) => {
  const lines = String(rawValue || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  return lines
    .map((line) => {
      const [first = '', ...rest] = line.split('|')
      const second = rest.join('|')
      return {
        [mapKeys[0]]: first.trim(),
        [mapKeys[1]]: second.trim()
      }
    })
    .filter((item) => normalizeText(item[mapKeys[0]]) || normalizeText(item[mapKeys[1]]))
}

const getTopicWord = (typeItem, language) => {
  const code = normalizeTypeCode(typeItem?.code)
  const topicByCode = {
    fr: {
      AUTO: 'automobile',
      HABITATION: 'habitation',
      VOYAGE: 'voyage',
      PREVOYANCE: 'prevoyance'
    },
    en: {
      AUTO: 'car',
      HABITATION: 'home',
      VOYAGE: 'travel',
      PREVOYANCE: 'life'
    }
  }

  if (topicByCode[language]?.[code]) {
    return topicByCode[language][code]
  }

  const label = normalizeTypeToken(getLocalizedValue(typeItem, 'label', 'labelEn', language))
  if (label) {
    return label
  }

  return language === 'en' ? 'insurance' : 'assurance'
}

const getHeroTitle = (typeItem, language) => {
  const code = normalizeTypeCode(typeItem?.code)
  if (HERO_TITLE_BY_CODE[language]?.[code]) {
    return HERO_TITLE_BY_CODE[language][code]
  }

  const topic = getTopicWord(typeItem, language)
  return language === 'en'
    ? `Simple, fast, and complete ${topic} insurance`
    : `Assurance ${topic} simple, rapide et complete`
}

const getHeroTag = (typeItem, language) => {
  const code = normalizeTypeCode(typeItem?.code)
  if (HERO_TAG_BY_CODE[language]?.[code]) {
    return HERO_TAG_BY_CODE[language][code]
  }

  return language === 'en'
    ? `${getTopicWord(typeItem, language)} protection`
    : `Protection ${getTopicWord(typeItem, language)}`
}

const getHeroSubtitle = (typeItem, language) => {
  const code = normalizeTypeCode(typeItem?.code)
  if (HERO_SUBTITLE_BY_CODE[language]?.[code]) {
    return HERO_SUBTITLE_BY_CODE[language][code]
  }

  return language === 'en'
    ? 'Move forward with peace of mind with AssurGo'
    : 'Avancez en toute tranquillite avec AssurGo'
}

export default function SinistreTypePage() {
  const navigate = useNavigate()
  const { code } = useParams()
  const { i18n } = useTranslation()
  const requestedCode = normalizeTypeCode(code)
  const language = getUiLanguage(i18n.resolvedLanguage || i18n.language)
  const copy = DEFAULT_COPY_BY_LANG[language]

  const [sinistreTypes, setSinistreTypes] = useState(DEFAULT_SINISTRE_TYPES)
  const [isTypesLoading, setIsTypesLoading] = useState(true)
  const [hasContract, setHasContract] = useState(false)
  const [isContractLoading, setIsContractLoading] = useState(true)

  useEffect(() => {
    const fetchTypes = async () => {
      try {
        const response = await fetch('/api/sinistre-types')
        const data = response.ok ? await response.json() : []
        setSinistreTypes(normalizeSinistreTypes(data))
      } catch {
        setSinistreTypes(DEFAULT_SINISTRE_TYPES)
      } finally {
        setIsTypesLoading(false)
      }
    }

    fetchTypes()
  }, [])

  const activeType = useMemo(() => {
    const normalized = normalizeSinistreTypes(sinistreTypes)
    if (!requestedCode) {
      return normalized[0] || null
    }

    return normalized.find((item) => normalizeTypeCode(item.code) === requestedCode) || normalized[0] || null
  }, [sinistreTypes, requestedCode])

  useEffect(() => {
    if (isTypesLoading || !activeType) {
      return
    }

    const activeCode = normalizeTypeCode(activeType.code)
    if (!requestedCode || requestedCode !== activeCode) {
      navigate(getSinistreRoute(activeCode), { replace: true })
    }
  }, [isTypesLoading, activeType, requestedCode, navigate])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token || !activeType) {
      setHasContract(false)
      setIsContractLoading(false)
      return
    }

    const checkContract = async () => {
      setIsContractLoading(true)
      try {
        const response = await fetch('/api/utilisateurs/me', {
          headers: { Authorization: `Bearer ${token}` }
        })

        if (!response.ok) {
          setHasContract(false)
          return
        }

        const data = await response.json()
        const contracts = Array.isArray(data?.contrats) ? data.contrats : []
        const exists = contracts.some((contract) => matchContractToSinistreType(contract?.typeContrat, activeType))
        setHasContract(exists)
      } catch {
        setHasContract(false)
      } finally {
        setIsContractLoading(false)
      }
    }

    checkContract()
  }, [activeType])

  const displayLabel = getSinistreDisplayLabel(activeType, language)
  const heroImage = normalizeText(activeType?.heroImageUrl) || IMAGE_BY_CODE[normalizeTypeCode(activeType?.code)] || IMAGE_BY_CODE.AUTO
  const heroKicker = getLocalizedValue(activeType, 'pageKicker', 'pageKickerEn', language) || displayLabel
  const heroTitle = getLocalizedValue(activeType, 'heroTitle', 'heroTitleEn', language) || getHeroTitle(activeType, language)
  const heroTag = getLocalizedValue(activeType, 'heroTag', 'heroTagEn', language) || getHeroTag(activeType, language)
  const heroHeadline = getLocalizedValue(activeType, 'heroHeadline', 'heroHeadlineEn', language) || getHeroSubtitle(activeType, language)
  const heroDescription = getLocalizedValue(activeType, 'heroDescription', 'heroDescriptionEn', language) || copy.heroDescription

  const guaranteesTitle = getLocalizedValue(activeType, 'guaranteesTitle', 'guaranteesTitleEn', language) || copy.guaranteesTitle
  const customGuarantees = parseTripleRaw(
    getLocalizedValue(activeType, 'guaranteesRaw', 'guaranteesRawEn', language),
    ['icon', 'title', 'desc']
  )
  const guarantees = customGuarantees.length > 0 ? customGuarantees : DEFAULT_GARANTIES_BY_LANG[language]

  const servicesKicker = getLocalizedValue(activeType, 'servicesKicker', 'servicesKickerEn', language)
    || `${copy.servicesKickerPrefix} ${getTopicWord(activeType, language)}`
  const servicesTitle = getLocalizedValue(activeType, 'servicesTitle', 'servicesTitleEn', language) || copy.servicesTitle
  const customServices = parseTripleRaw(
    getLocalizedValue(activeType, 'servicesRaw', 'servicesRawEn', language),
    ['title', 'desc', 'img']
  )
  const defaultServices = DEFAULT_SERVICES_BY_LANG[language]
  const services = (customServices.length > 0 ? customServices : defaultServices)
    .map((item, index) => ({
      ...item,
      img: normalizeText(item.img) || defaultServices[index % defaultServices.length].img
    }))

  const flowKicker = getLocalizedValue(activeType, 'flowKicker', 'flowKickerEn', language) || copy.flowKicker
  const flowTitle = getLocalizedValue(activeType, 'flowTitle', 'flowTitleEn', language) || copy.flowTitle
  const customSteps = parseTripleRaw(
    getLocalizedValue(activeType, 'stepsRaw', 'stepsRawEn', language),
    ['step', 'title', 'desc']
  )
  const steps = customSteps.length > 0 ? customSteps : DEFAULT_STEPS_BY_LANG[language]

  const statsTitle = getLocalizedValue(activeType, 'statsTitle', 'statsTitleEn', language) || copy.statsTitle
  const statsDescription = getLocalizedValue(activeType, 'statsDescription', 'statsDescriptionEn', language) || copy.statsDescription
  const customStats = parseDoubleRaw(
    getLocalizedValue(activeType, 'statsRaw', 'statsRawEn', language),
    ['value', 'label']
  )
  const stats = customStats.length > 0 ? customStats : DEFAULT_STATS_BY_LANG[language]

  const renderDeclareBtn = (className = 'nav-btn primary-btn devis-btn') => {
    const token = localStorage.getItem('token')

    if (!token) {
      return <Link to="/se-connecter" className={className}>{copy.declareButton}</Link>
    }

    if (isContractLoading) {
      return <button className={className} disabled>{copy.checkingText}</button>
    }

    if (!hasContract) {
      return (
        <Link
          to={getDeclarationRoute(activeType?.code)}
          className={className}
          title={copy.contractRequiredTitle}
        >
          {copy.declareButton}
        </Link>
      )
    }

    return (
      <Link to={getDeclarationRoute(activeType?.code)} className={className}>
        {copy.declareButton}
      </Link>
    )
  }

  if (isTypesLoading || !activeType) {
    return (
      <main>
        <section className="section container products-section">
          <p className="auth-switch">{copy.loadingText}</p>
        </section>
      </main>
    )
  }

  return (
    <main>
      <section className="section container products-section">
        <p className="section-kicker">{heroKicker}</p>
        <h1 className="section-title">{heroTitle}</h1>
        <div className="news-block">
          <img src={heroImage} alt={heroKicker} />
          <div>
            <p className="news-tag">{heroTag}</p>
            <h4>{heroHeadline}</h4>
            <p>{heroDescription}</p>
            {renderDeclareBtn()}
          </div>
        </div>
      </section>

      <section className="section container">
        <p className="section-kicker">{guaranteesTitle}</p>
        <h2 className="section-title">
          {language === 'en' ? 'A coverage tailored to your needs' : 'Une couverture adaptee a vos besoins'}
        </h2>
        <div className="guarantees-grid">
          {guarantees.map((item) => (
            <article className="guarantees-card" key={`${item.icon}-${item.title}`}>
              <span className="product-icon">{item.icon || '🛡️'}</span>
              <h4>{item.title}</h4>
              <p>{item.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section container">
        <p className="section-kicker">{servicesKicker}</p>
        <h2 className="section-title">{servicesTitle}</h2>
        <div className="demarche-grid">
          {services.map((item) => (
            <article className="demarche-card" key={item.title}>
              <img src={item.img} alt={item.title} />
              <div className="demarche-body">
                <h4>{item.title}</h4>
                <p>{item.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section container offer-flow-section">
        <p className="section-kicker">{flowKicker}</p>
        <h2 className="section-title">{flowTitle}</h2>
        <div className="offer-flow-grid">
          {steps.map((item) => (
            <article className="offer-flow-card" key={`${item.step}-${item.title}`}>
              <span className="offer-flow-step">{item.step}</span>
              <h4>{item.title}</h4>
              <p>{item.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container stats-layout">
          <div>
            <h2 className="section-title left">{statsTitle}</h2>
            <p className="text-muted">{statsDescription}</p>
            {renderDeclareBtn('nav-btn primary-btn')}
          </div>
          <div className="stats-grid-2">
            {stats.map((item) => (
              <article className="stat-box" key={`${item.value}-${item.label}`}>
                <h4>{item.value}</h4>
                <p>{item.label}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
