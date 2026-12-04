# BONVERA offer visuals — complete catalogue

All 183 catalogue offers have an individual 16:9 local visual asset. Each image is a self-contained SVG at 1800×1040 and is resolved by bot.services.offer_image_url() before legacy JPG fallbacks.

## Visual groups

- **Bookmakers (6):** the six custom brand compositions from webapp/public/offers/bk/ are mirrored into assets/offers/bk/, so the backend catalog and Mini App use the same bespoke artwork.
- **Bank cards (16):** verified official-product compositions remain untouched. Other offers use an original abstract brand tile; it does not depict a fabricated plastic card or claim to be an official bank logo.
- **MFO (52) and CPL (19):** individual provider-name compositions with distinct palette and geometry. No invented APR, loan terms, bonus amounts or product screenshots are baked into images.
- **Other categories (90):** deposits, investments, loans, mortgage, games, telecom and other services each have their own branded tile rather than one shared generic placeholder.

## Truth and rights

Newly authored SVGs are original BONVERA graphic compositions. They use partner/provider names as plain text, not copied logos or third-party product imagery. They do not imply endorsement or depict a verified product design. Existing official bank artwork is preserved and its source/rights status remains in docs/offer-image-asset-register.csv. The complete list, checksums and byte sizes of new assets are in docs/offer-image-generated-register.csv.

## Validation

Run python3 scripts/validate_offer_images.py and the normal backend/frontend CI. The catalog resolver prefers each offer's own SVG, then its legacy JPG, then category fallback.
