# Project architecture

- Use i18next and react-i18next for app-authored copy, with the shared LanguageProvider saving the signed-in user's French/English preference to profiles.language; this keeps screens and language-dependent flows consistent.
- Translate only interface text and bundled catalogue descriptions, not user-authored messages, names, meal records, or sent broadcasts; this preserves original content.
- Keep language-aware assistant calls server-side through the Lovable AI Gateway SDK and generated model declarations; this protects credentials and checks request contracts.