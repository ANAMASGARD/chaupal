/** English plus the 22 scheduled languages of India, as Sarvam `sarvam-translate:v1` codes. */
export const LANGUAGES = [
  { code: "en-IN", name: "English", native: "English" },
  { code: "hi-IN", name: "Hindi", native: "हिन्दी" },
  { code: "bn-IN", name: "Bengali", native: "বাংলা" },
  { code: "te-IN", name: "Telugu", native: "తెలుగు" },
  { code: "mr-IN", name: "Marathi", native: "मराठी" },
  { code: "ta-IN", name: "Tamil", native: "தமிழ்" },
  { code: "ur-IN", name: "Urdu", native: "اردو", rtl: true },
  { code: "gu-IN", name: "Gujarati", native: "ગુજરાતી" },
  { code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "od-IN", name: "Odia", native: "ଓଡ଼ିଆ" },
  { code: "ml-IN", name: "Malayalam", native: "മലയാളം" },
  { code: "pa-IN", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "as-IN", name: "Assamese", native: "অসমীয়া" },
  { code: "mai-IN", name: "Maithili", native: "मैथिली" },
  { code: "sat-IN", name: "Santali", native: "ᱥᱟᱱᱛᱟᱲᱤ" },
  { code: "ks-IN", name: "Kashmiri", native: "كٲشُر", rtl: true },
  { code: "ne-IN", name: "Nepali", native: "नेपाली" },
  { code: "sd-IN", name: "Sindhi", native: "سنڌي", rtl: true },
  { code: "kok-IN", name: "Konkani", native: "कोंकणी" },
  { code: "doi-IN", name: "Dogri", native: "डोगरी" },
  { code: "mni-IN", name: "Manipuri", native: "ꯃꯤꯇꯩꯂꯣꯟ" },
  { code: "brx-IN", name: "Bodo", native: "बड़ो" },
  { code: "sa-IN", name: "Sanskrit", native: "संस्कृतम्" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export function isLanguage(code: string): code is LanguageCode {
  return LANGUAGES.some((l) => l.code === code);
}
