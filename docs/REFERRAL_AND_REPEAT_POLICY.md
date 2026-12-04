# BONVERA: referral attribution and repeat-offer policy

## One referral link, many people

A referral link is an attribution link for the inviter, not a single-use invitation. Any number of distinct Telegram users can open the same `https://t.me/<bot>?start=ref_<user_id>` link and receive their own BONVERA account. Each new user keeps their own applications and unique `subid` values; the inviter is recorded on the user's first eligible `/start` with that referral payload. Existing attribution is not overwritten by later referral links. Self-referrals are rejected.

This supports sharing one link with a group, family or audience. It does not create extra eligible customers when one person controls multiple Telegram accounts: partner eligibility, unique-customer rules and anti-fraud checks still apply. The service must not promise a reward for duplicate identities or artificial sign-ups.

## Repeat offer applications

Repeat limits are configured per exact offer, not globally per bank:

- `max_per_user = 1`: one live/successful application for this offer per BONVERA account or known verified phone (default and conservative setting).
- `max_per_user = N`: allow up to N applications when the partner's terms explicitly permit it.
- `max_per_user = 0`: no internal BONVERA cap; partner/network terms still apply.

Different offers from the same bank are independent. Rejected and expired applications do not consume the limit. The limit is checked both when an offer is displayed and when the application is created. The application stores a snapshot of the configured limit at creation.

## Text-only completion report

Users can submit a 10–2,000 character report without attaching files, in Mini App or Telegram. The report goes to the manual-review queue and is not an automatic conversion or payment. An administrator may request additional evidence; users can then attach it to the same application. Network postbacks remain the authoritative automated conversion signal.
