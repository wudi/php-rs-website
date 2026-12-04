import en from "./en.js";
import zhHans from "./zh-Hans.js";
import zhHant from "./zh-Hant.js";
import es from "./es.js";
import de from "./de.js";
import fr from "./fr.js";
import ja from "./ja.js";
import ko from "./ko.js";

export const translations = { en, "zh-Hans": zhHans, "zh-Hant": zhHant, es, de, fr, ja, ko };

export const languageNames = {
  en: "English",
  "zh-Hans": "简体中文",
  "zh-Hant": "繁體中文",
  es: "Español",
  de: "Deutsch",
  fr: "Français",
  ja: "日本語",
  ko: "한국어",
};

const preferenceKey = "php-rs.locale";

export function detectLanguage(preferredLanguages) {
  for (const tag of preferredLanguages) {
    if (!tag) continue;
    const [language, ...subtags] = tag.toLowerCase().split("-");
    if (!Object.hasOwn(translations, language) && language !== "zh") continue;
    if (language !== "zh") return language;

    if (subtags[0] === "hant") return "zh-Hant";
    if (subtags[0] === "hans") return "zh-Hans";
    const region = subtags[0];
    return ["tw", "hk", "mo"].includes(region) ? "zh-Hant" : "zh-Hans";
  }
  return "en";
}

export function browserLanguage() {
  return detectLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]);
}

export function readLanguagePreference() {
  try {
    const locale = localStorage.getItem(preferenceKey);
    if (Object.hasOwn(translations, locale)) return locale;
  } catch {
    // Browser privacy settings may disable storage.
  }
  return "auto";
}

export function saveLanguagePreference(locale) {
  try {
    if (locale === "auto") localStorage.removeItem(preferenceKey);
    else localStorage.setItem(preferenceKey, locale);
  } catch {
    // The current page can still use the selected language.
  }
}
