## Summary
<!-- Briefly explain what changes this PR introduces and why -->

## Module 8 Quality & Privacy Checklist
Please verify the following non-negotiable guarantees before requesting review:

- [ ] **Privacy Guarantee:** Camera video frames and face landmark coordinates NEVER leave the browser RAM (zero video transmission to backend or any external endpoint).
- [ ] **LLM Privacy:** No PII (names, emails, user IDs, raw questions, landmarks) is sent to external LLM providers.
- [ ] **Zero Third-Party Trackers:** No runtime CDNs, tracking pixels, or third-party analytics scripts included.
- [ ] **Security:** No secrets or private tokens checked into git or printed in server/client logs.
- [ ] **Performance:** Bundle size remains within performance budget (`node scripts/check_bundle_size.mjs` passes).
- [ ] **Testing:** All backend tests (`python manage.py test`) and frontend tests (`npm run test -- --run`) pass cleanly.
- [ ] **Legal / Compliance:** Legal placeholders sanity check passed (`node scripts/check_legal_placeholders.mjs`).

## How Has This Been Tested?
<!-- Describe the local test commands or manual testing performed -->
- Unit tests:
- E2E tests:
- Device / Browser tested:
