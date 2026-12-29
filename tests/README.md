# Contact form testing

From the project root:

```sh
npm ci
npm test
npx playwright install chromium
npm run test:browser
```

- **DOM tests** (Node, jsdom and axe-core): validation, required controls,
  accessible labels, linked errors, focus movement, success announcements,
  form reset and color-token contrast.
- **Browser tests** (Playwright and axe-core): desktop/mobile reference
  geometry, 320px reflow, keyboard-only submission, rendered colors, error
  styling, high-contrast controls and browser accessibility checks.

The browser tests open the local HTML directly, so a server is not required.
A real assistive-technology check is still necessary: automated tests cannot
verify exactly what a particular screen reader announces.

## Manual keyboard and screen reader checklist

1. From a freshly loaded page, press Tab to traverse First Name, Last Name,
   Email Address, Query Type, Message, Consent, Submit, and the author link.
   Every focused control must have a visible focus indicator.
2. In the query type radio group, use Space and the arrow keys. Verify that
   only one option is selected. Toggle consent using Space.
3. Submit an empty form with Enter. Focus should move to First Name, and
   its label, required/invalid state and error description should be announced.
4. Navigate through the rest of the form. Each invalid field should expose
   its own error. Correct fields and verify their errors clear.
5. Enter an invalid email and submit. Verify the format-specific error.
6. Complete all fields and submit. The success status should be announced
   without requiring a focus change, and the form should reset.
7. Repeat at 200% zoom and at a 320px CSS viewport. Check for horizontal
   overflow, clipped content, and obscured keyboard focus.
8. Enable Windows high contrast (or browser forced-colors emulation) and
   verify that selected radio and checkbox states and focus remain visible.

There is no backend: successful submission is a frontend demonstration.
