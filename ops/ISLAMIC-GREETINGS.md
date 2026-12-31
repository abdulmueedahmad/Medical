# Seasonal Islamic greetings
The original clinic New Year banner still appears January 1–7. Islamic banners are separate, bilingual, and dismissible per occasion and Hijri year. They run for three Pakistan civil dates, then disappear at midnight. Shab-e-Miraj and Shab-e-Barat begin on the civil date of their preceding evening. Ashura uses a respectful remembrance message; the 27th night of Ramadan is worded as blessed nights, not a claim about the exact Night of Qadr.

## Confirmation policy
Pakistan dates depend on the Central Ruet-e-Hilal Committee. No predicted Hijri date, Saudi calendar estimate or future hard-coded holiday activates a banner. The public same-origin calendar endpoint reads confirmed month-start records from two independent public registries:
- https://pakistan-hijri.github.io/hijri-api/hijri/overrides.json (documented sourced overrides, not predicted calendar)
- https://astro.sindhilanguage.org/api/explorer/?category=lunar (Pakistan registry, only confirmed_registry results)
- Confirmed Rajab 1448: https://www.app.com.pk/national/rajab-moon-sighted-first-rajab-on-friday/

These services are not the Government of Pakistan's official announcement API. Updates may lag, and if confirmation is unavailable or conflicting, the corresponding greeting stays hidden. A maintainer can add a source-verified month start to KNOWN_MONTH_STARTS after independent verification. No external request includes visitor details, cookies, credentials or data. The website periodically checks the same-origin endpoint and automatically expires results based on Pakistan time; no cron, paid service, database or patient-data modification is required.
