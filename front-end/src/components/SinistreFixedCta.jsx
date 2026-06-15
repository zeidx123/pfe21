import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function SinistreFixedCta() {
  const { i18n } = useTranslation()
  const isEn = String(i18n.resolvedLanguage || i18n.language || 'fr').toLowerCase().startsWith('en')

  return (
    <Link to="/declaration-sinistre" className="sinistre-fixed-cta">
      {isEn ? 'Declare a claim' : 'Declarer un sinistre'}
    </Link>
  )
}
