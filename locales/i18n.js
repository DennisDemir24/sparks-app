import * as Localization from 'expo-localization'
import { I18n } from 'i18n-js'
import en from './en.json'
import sv from './sv.json'

const translations = {
  sv: sv,
  en: en,
}

function createLocale(language) {
  const instance = new I18n(translations)
  instance.enableFallback = true
  instance.defaultLocale = 'sv'
  instance.locale = language
  return instance
}

export const languages = { en: createLocale('en'), sv: createLocale('sv') }
export default Localization.getLocales()[0]?.languageCode === 'en' ? languages.en : languages.sv
