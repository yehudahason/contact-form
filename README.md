# Frontend Mentor - Contact form solution

A responsive and accessible contact form built with HTML, CSS, and JavaScript for the [Contact form challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/contact-form--G-hYlqKJj).

## Table of contents

- [Overview](#overview)
  - [The challenge](#the-challenge)
  - [Screenshot](#screenshot)
  - [Links](#links)
- [Getting started](#getting-started)
- [My process](#my-process)
  - [Built with](#built-with)
  - [Accessibility](#accessibility)
  - [Implementation notes](#implementation-notes)
  - [Testing](#testing)
  - [Continued development](#continued-development)
  - [Useful resources](#useful-resources)
  - [AI collaboration](#ai-collaboration)
- [Author](#author)

## Overview

### The challenge

Users should be able to:

- Complete the contact form and receive a success message after submitting.
- Receive helpful validation messages for missing required fields and incorrectly formatted email addresses.
- Complete the entire form using only a keyboard.
- Have form labels, validation errors, and the success message announced by a screen reader.
- View a responsive layout adapted to their screen size.
- See hover, focus, and selected states for interactive controls.

This is a frontend-only demonstration. The form validates input and displays a success notification without sending data to a backend.

### Screenshot

![Contact form screenshot](./screenshot.png)

The layout is based on the supplied Figma design and desktop and mobile reference images.

### Links

- [Live site](https://yehudahason.github.io/contact-form/)
- [GitHub repository](https://github.com/yehudahason/contact-form)
- [Frontend Mentor challenge](https://www.frontendmentor.io/challenges/contact-form--G-hYlqKJj)

## Getting started

Clone the repository:

```bash
git clone https://github.com/yehudahason/contact-form.git
cd contact-form
```

Open `index.html` in a browser or use a local development server. The application requires no build step.

## My process

### Built with

- Semantic HTML5
- CSS custom properties
- CSS Grid and Flexbox
- Mobile-first responsive design
- Vanilla JavaScript
- Locally hosted Karla font
- Node.js test runner, jsdom, axe-core, and Playwright

### Accessibility

The form uses:

- Native form controls with associated labels and required attributes.
- A fieldset and legend for the query type radio group.
- Dynamic `aria-invalid` and `aria-describedby` attributes to associate invalid fields with their error messages.
- Accessible live regions for validation feedback and submission confirmation.
- Automatic focus management when submission fails.
- Visible keyboard focus indicators and native radio and checkbox keyboard interactions.
- Accessible color contrast and forced-colors support for high-contrast environments.

### Implementation notes

The project uses custom JavaScript validation together with semantic HTML form controls. Errors appear after the first unsuccessful submission and are updated as the user corrects each field. A successful submission resets the form and displays a status message.

The layout uses CSS Grid for the form and Flexbox for radio options and consent. On narrow screens, the two-column fields stack into a single column.

### Testing

Install the development dependencies and run the automated tests:

```bash
npm ci
npm test
```

Run the browser tests with Playwright:

```bash
npx playwright install chromium
npm run test:browser
```

The tests cover:

- Required fields, email validation, query type and consent.
- Validation error visibility and correction.
- Accessible labels, error descriptions and focus management.
- Success notification and form reset.
- Color contrast and automated accessibility checks.
- Responsive layout, keyboard-only submission, rendered styles and forced-colors behavior in browser tests.

All 15 DOM and contrast tests passed. The seven browser tests are included but could not be executed in the restricted development environment. See the [testing guide](./tests/README.md) for a manual keyboard and screen reader checklist.

### Continued development

- Verify the implementation with real screen readers and across different browsers.
- Run the browser tests to confirm the responsive design and keyboard interactions.
- Explore connecting the form to a backend with server-side validation.

### Useful resources

- [MDN Web Docs - Client-side form validation](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation)
- [W3C Web Accessibility Initiative - Forms tutorial](https://www.w3.org/WAI/tutorials/forms/)
- [Playwright documentation](https://playwright.dev/)

### AI collaboration

ChatGPT assisted with comparing the implementation to the design references, improving accessibility and validation, and creating automated tests. The browser testing limitation is documented above; real screen reader verification remains necessary.

## Author

- Yehuda Hason
- GitHub - [@yehudahason](https://github.com/yehudahason)
- Frontend Mentor - [@yehudahason](https://www.frontendmentor.io/profile/yehudahason)
