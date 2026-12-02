> **Draft for legal review — not legal advice.** Replace all bracketed placeholders and have qualified counsel review before publication, particularly for DPDP Act 2023 obligations.

# Privacy Policy

**Effective date:** [DATE] · **Last updated:** [DATE]

## 1. Who we are and what this covers

This policy explains how [OPERATOR LEGAL NAME] ("we", "us") handles personal data when you use the Le Louvre Virtual Walkthrough Service. For users in India, this notice is given under the Digital Personal Data Protection Act, 2023 (DPDP Act). For the purposes of the DPDP Act, we are the Data Fiduciary. Contact: [PRIVACY EMAIL].

## 2. What we collect and why

| Purpose | Data | Source |
| --- | --- | --- |
| Account and authentication | Name, email, salted password hash, session cookie | You |
| Gallery and photo storage | Gallery documents, room settings, uploaded photos, captions | You |
| Public sharing when enabled | Gallery name, slug, published content | You |
| Billing | Stripe customer, subscription and item identifiers, plan, payment status; we do not store card numbers | You and Stripe |
| Consent records | Notice version, accepted purposes, timestamp, IP address, user agent, source screen | You and your device |
| Service logs and security | Request logs, error reports, rate-limit counters | Your device |

We do not collect precise location, contacts, or advertising identifiers. We do not sell personal data.

## 3. Legal basis and consent

For users in India, we process personal data only with your free, specific, informed, unconditional and unambiguous consent given by a clear affirmative action, or for legitimate purposes permitted by the DPDP Act such as performing a contract you entered into. At signup we present a notice describing the purposes, the categories of data, the processors, data retention and your rights. Acceptance of terms, privacy and data processing is required for an account; marketing consent is optional and off by default. Public sharing consent is requested separately when you publish a gallery.

Each consent is recorded with its notice version, the accepted purposes, timestamp, IP address, user agent and the screen on which it was given. We keep this record as evidence. Terms, privacy, processing, marketing and public sharing each carry their own version key under one notice version; public sharing consent is requested separately when you publish a gallery. A material change to any required document triggers fresh consent before the next write.

## 4. Who receives data

We use the following processors, all under contract or platform terms:

- **Vercel** — hosting, functions, HTTPS, logs.
- **Upstash** — Redis database holding accounts, galleries, entitlements, consent records and logs.
- **Stripe** — payments, subscriptions and billing notices. Card data goes directly to Stripe; we never receive it.
- **Google Fonts** — typography; your browser may request font files from Google when pages load.

We may also disclose data if required by law, to protect rights and safety, or in connection with a business transfer with notice to you.

## 5. Data residency and transfers

At launch, personal data is processed and stored in the **United States and India**. Providers may process data in other locations as part of their global infrastructure; transfers are subject to their safeguards and applicable law. If you are in India, using the Service means you are informed that your data may be processed outside India. This is a disclosure for v1; we do not promise that data is pinned to a specific region. See the Disclaimer for the accompanying residency notice.

## 6. Retention

Account data is kept while the account is active and for a reasonable period afterwards for legal and security purposes. Consent records are kept as evidence for as long as we rely on them and for limitation periods thereafter. Gallery content is kept until you delete it or close the account, subject to short-lived backups. Logs and rate-limit counters are kept briefly. Subscription records are kept as long as needed for billing and tax obligations.

## 7. Security

We use HTTPS, HttpOnly and SameSite cookies, server-side password hashing with scrypt, signed sessions, body-size and type validation, rate limiting, and access checks on gallery and photo delivery. No system is perfectly secure; we work to protect data and to notify you and regulators of breaches as required by law.

## 8. Your rights

Under the DPDP Act and other applicable law, you may:

- **Access** a summary of the personal data we hold about you.
- **Correct** inaccurate or incomplete data. Name and email can be corrected in account settings; other corrections are handled by email.
- **Erase** data, subject to legal retention and backup limits. On a confirmed erasure request we delete mutable records and photos, and replace personal identifiers inside retained append-only consent, audit and billing logs with an opaque token so the evidence trail remains without identifying you. Short-lived counters expire naturally and backups age out on their normal schedule.
- **Withdraw consent** at any time, as easily as it was given, from account settings. Withdrawal of optional consent stops that purpose; withdrawal of essential consent closes the account and stops billing, but does not by itself delete data. A separate confirmed erasure request is required for deletion. Withdrawal does not affect processing already carried out.
- **Nominate** another person to exercise these rights on your behalf where permitted; nominee requests are handled by email with identity verification.
- **Complain** to us first at [PRIVACY EMAIL], and to the Data Protection Board of India if unresolved.

To exercise a right, use the account settings page or email [PRIVACY EMAIL]. We may verify your identity before acting. Data export is a JSON file containing your account data, galleries, asset records, consent records and subscription status. Export and deletion requests are recorded and fulfilled within the time required by law.

## 9. Children

The Service is not intended for anyone under 18. We do not knowingly collect their data. If we learn we have, we will delete it.

## 10. Cookies

We set one session cookie, `louvre_session`, which is HttpOnly, SameSite=Lax and Secure in production. It is necessary for authentication and expires after 30 days. We do not use advertising or tracking cookies.

## 11. Changes

We will update this policy when our practices change and post the revised version with a new date. Material changes will be notified in the Service or by email, and may require fresh consent.

## 12. Contact and grievance

Privacy and grievance contact: [PRIVACY EMAIL] · General contact: [CONTACT EMAIL] · Data Protection Officer, if appointed: [DPO NAME / NOT APPLICABLE].
