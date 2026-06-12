import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "../public/locales/en/en.json";
import id from "../public/locales/id/id.json";
import ch from "../public/locales/ch/ch.json";
import ar from "../public/locales/ar/ar.json";

if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      lng: "en",
      fallbackLng: "id",
      defaultNS: "common",
      resources: {
        en: { common: en },
        id: { common: id },
        ch: { common: ch },
        ar: { common: ar },
      },
      interpolation: {
        escapeValue: false,
      },
    });
}

export default i18n;