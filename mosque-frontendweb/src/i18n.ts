import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import HttpBackend from 'i18next-http-backend'

i18n
  .use(HttpBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    supportedLngs: ['en', 'bn'],
    fallbackLng: 'en',
    defaultNS: 'common',
    ns: ['common', 'donation', 'foodSchedule', 'monthlyDonor', 'finance', 'salary', 'announcement', 'committee', 'user', 'errors'],
    backend: {
      loadPath: '/locales/{{lng}}/{{ns}}.json',
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'mosque-language',
    },
    interpolation: {
      escapeValue: false,
    },
  })

export default i18n
