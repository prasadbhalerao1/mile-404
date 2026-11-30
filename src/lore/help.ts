// "Lost in three languages": the help bar's plain message for visitors whose browser prefers one
// of these. The English line stays; this one is added beside it.

export const HELP_TRANSLATIONS: Record<string, { readonly text: string; readonly home: string }> = {
  es: { text: 'Esta página no existe (error 404).', home: 'Volver al inicio' },
  hi: { text: 'यह पेज मौजूद नहीं है (त्रुटि 404)।', home: 'मुखपृष्ठ पर लौटें' },
  ja: { text: 'このページは存在しません（エラー404）。', home: 'ホームに戻る' },
  fr: { text: "Cette page n'existe pas (erreur 404).", home: "Retour à l'accueil" },
  de: { text: 'Diese Seite existiert nicht (Fehler 404).', home: 'Zur Startseite' },
  pt: { text: 'Esta página não existe (erro 404).', home: 'Voltar ao início' },
}

/** The first of the visitor's preferred languages we have a line for (English needs none). */
export function helpLanguage(languages: readonly string[]): string | null {
  for (const tag of languages) {
    const base = tag.toLowerCase().split('-')[0]!
    if (base === 'en') return null
    if (base in HELP_TRANSLATIONS) return base
  }
  return null
}
