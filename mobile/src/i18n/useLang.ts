import { useTranslation } from "react-i18next";
import { getCurrentLanguage, type LanguageCode } from "./index";

/** Current language; re-renders the caller when the language changes. */
export function useLang(): LanguageCode {
  useTranslation();
  return getCurrentLanguage();
}
