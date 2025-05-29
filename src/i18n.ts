import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Importe seus arquivos de tradução
import enTranslation from './locales/en/translation.json';
import ptTranslation from './locales/pt/translation.json';

const storedLanguage = localStorage.getItem('i18nextLng');

i18n
  .use(initReactI18next) // Passa i18n para react-i18next.
  .init({
    resources: {
      en: {
        translation: enTranslation,
      },
      pt: {
        translation: ptTranslation,
      },
    },
    lng: storedLanguage || 'pt', // Idioma padrão, ou o último selecionado
    fallbackLng: 'en', // Idioma de fallback caso a tradução não seja encontrada
    interpolation: {
      escapeValue: false, // React já escapa por padrão
    },
  });

export default i18n;