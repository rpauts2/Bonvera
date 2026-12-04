# Bonvera — release checklist

This checklist is the release gate for the first public launch. Items that require partner credentials, legal decisions, production infrastructure or real bank transfers cannot be marked complete from code alone.

## 1. Application and infrastructure

- [ ] Production domain configured with valid HTTPS.
- [ ] Telegram Mini App URL and bot menu button point to the production domain.
- [ ] Production environment variables are configured outside the repository:
  - Telegram bot token and admin IDs
  - database URL
  - postback secret
  - phone encryption key
  - session/signing secrets
  - allowed web origins and public app URL
- [ ] Database backup is created and a restore is tested.
- [ ] Alembic upgrade to `0010_percentage_rewards` is tested on a production-like database copy.
- [ ] Health endpoint, error logging, uptime monitoring and alert delivery are verified.
- [ ] File/proof storage has a documented backup and retention policy.
- [ ] A rollback procedure exists for the application release and database changes.

## 2. Partner offers and tracking

- [ ] Every offer intended for launch has a current written partner agreement or approved program terms.
- [ ] Each live offer has a verified partner URL, correct tracking parameter and confirmed destination.
- [ ] Each partner's postback is tested end-to-end with a test lead and the correct `subid`.
- [ ] Postback status mapping, hold period, payout amount and currency are confirmed with the partner.
- [ ] Percentage CPS offers are tested with a real RUB-denominated payout; non-RUB or unknown currencies must remain blocked for automatic reward calculation.
- [ ] Fixed and percentage reward shares are checked against the actual partner payout and Bonvera margin.
- [ ] Bookmaker offers remain disabled until written network approval and local legal/geo checks are complete.
- [ ] Unverified, expired, linkless or geographically unavailable offers remain disabled.

## 3. Wallet, withdrawals and reconciliation

- [ ] Test fixed-reward confirmation, percentage CPS confirmation and manual reward override.
- [ ] Test referral commission creation and correction after reward adjustment.
- [ ] Test withdrawal reservation, cancellation, processing, paid and rejected states.
- [ ] Test network clawback before withdrawal processing and during processing.
- [ ] Verify `review_required` payouts cannot be refunded without an explicit bank-transfer-not-sent confirmation.
- [ ] Reconcile wallet ledger totals against available balance, reserved withdrawals and paid withdrawals.
- [ ] Run a small real payout with an administrator and confirm bank evidence and user notification.

## 4. Security and abuse checks

- [ ] Confirm non-admins cannot access admin endpoints or proof files.
- [ ] Verify secrets and phone numbers are not written to logs or exposed in API responses.
- [ ] Verify rate limits, upload limits, file-type checks and duplicate-proof detection.
- [ ] Test replayed and duplicate postbacks; no duplicate wallet credits may be created.
- [ ] Test invalid signatures, missing subids, unknown applications and malformed payout values.
- [ ] Confirm age acceptance and bookmaker restrictions are enforced server-side.

## 5. User-facing and legal readiness

- [ ] Review the user agreement, privacy notice, personal-data processing, retention and deletion procedures.
- [ ] Review offer descriptions and all reward/hold disclosures against current partner terms.
- [ ] Confirm required advertising disclosures and identifiers are present where applicable.
- [ ] Review gambling, lending and investment categories for jurisdiction, age, licensing and advertising restrictions.
- [ ] Verify support contact details, complaint handling and payout escalation procedures.
- [ ] Run the Mini App on real Telegram clients (Android, iOS and Desktop) and check navigation, safe areas and uploads.

## 6. Final release gate

- [ ] Latest backend tests pass.
- [ ] Latest frontend typecheck, unit tests and production build pass.
- [ ] Docker image build is run and passes (currently skipped in CI).
- [ ] Production-like smoke test passes from onboarding through offer, confirmation, wallet and withdrawal.
- [ ] Admins approve the exact offer list and reward table to be published.
- [ ] Explicit owner approval is recorded for merge and production deployment.

**Release rule:** do not enable or advertise an offer merely because it exists in the catalog. Only verified partner terms, working tracking and a tested payout path qualify it for launch.
