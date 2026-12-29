const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { JSDOM } = require("jsdom");
const axe = require("axe-core");

const root = join(__dirname, "..");
const html = readFileSync(join(root, "index.html"), "utf8");
const script = readFileSync(join(root, "js/script.js"), "utf8");
const css = readFileSync(join(root, "css/style.css"), "utf8");

function setup(t) {
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true });
  t.after(() => dom.window.close());
  const { window } = dom;
  const { document } = window;
  const form = document.querySelector("form");
  window.eval(script);

  return {
    window, document, form,
    field: id => document.getElementById(id),
    submit: () => form.querySelector("button").click(),
    errors: () => Array.from(form.querySelectorAll(".error:not([hidden])")),
    success: () => document.querySelector(".success-message").textContent.trim(),
    input(id, value) {
      const control = document.getElementById(id);
      control.value = value;
      control.dispatchEvent(new window.Event("input", { bubbles: true }));
    },
    fill() {
      this.input("firstName", "John");
      this.input("lastName", "Appleseed");
      this.input("email", "john@example.com");
      this.input("message", "Hello, I have a question.");
      form.querySelector('[value="general"]').click();
      form.elements.consent.click();
    },
  };
}

test("form initially exposes native required controls with accessible labels", t => {
  const app = setup(t);
  assert.equal(app.form.noValidate, true);
  assert.equal(app.form.querySelectorAll("[required]").length, 7);
  for (const control of app.form.querySelectorAll("[required]")) {
    assert.ok(control.labels.length, `${control.name} has a label`);
    assert.equal(control.hasAttribute("aria-invalid"), false);
  }
  assert.equal(app.form.querySelector("legend").textContent.trim(), "Query Type *");
  assert.equal(app.errors().length, 0);
  assert.equal(app.success(), "");
});

test("typing before the first submission does not reveal unrelated errors", t => {
  const app = setup(t);
  app.input("firstName", "John");
  app.input("email", "invalid");
  assert.equal(app.errors().length, 0);
  assert.equal(app.field("email").hasAttribute("aria-invalid"), false);
});

test("empty submission reveals six errors and focuses the first invalid field", t => {
  const app = setup(t);
  app.submit();
  assert.equal(app.errors().length, 6);
  assert.equal(app.document.activeElement, app.field("firstName"));
  assert.match(app.field("form-feedback").textContent, /6 fields/);
  assert.equal(app.success(), "");
});

test("each invalid control references its own visible error description", t => {
  const app = setup(t);
  app.submit();
  for (const control of app.form.querySelectorAll("[required]")) {
    assert.equal(control.getAttribute("aria-invalid"), "true");
    const error = app.field(control.getAttribute("aria-describedby"));
    assert.ok(error);
    assert.equal(error.hidden, false);
    assert.ok(error.textContent.trim());
  }
});

test("correcting a field clears its error without clearing other errors", t => {
  const app = setup(t);
  app.submit();
  app.input("firstName", "John");
  assert.equal(app.field("first-name-error").hidden, true);
  assert.equal(app.field("firstName").hasAttribute("aria-invalid"), false);
  assert.equal(app.field("firstName").hasAttribute("aria-describedby"), false);
  assert.equal(app.field("last-name-error").hidden, false);
  app.input("firstName", "   ");
  assert.equal(app.field("first-name-error").hidden, false);
});

test("whitespace-only names and message are rejected", t => {
  const app = setup(t);
  app.fill();
  for (const id of ["firstName", "lastName", "message"]) app.input(id, "   ");
  app.submit();
  assert.equal(app.errors().length, 3);
  assert.equal(app.success(), "");
});

test("malformed email gets the format-specific error", t => {
  const app = setup(t);
  app.fill();
  app.input("email", "email#example.com");
  app.submit();
  assert.equal(app.errors().length, 1);
  assert.equal(app.field("email-err").textContent, "Please enter a valid email address");
  assert.equal(app.document.activeElement, app.field("email"));
});

test("changing an invalid email to empty restores the required message", t => {
  const app = setup(t);
  app.input("email", "bad");
  app.submit();
  assert.match(app.field("email-err").textContent, /valid email/);
  app.input("email", "");
  assert.equal(app.field("email-err").textContent, "This field is required");
  app.input("email", "john@example.com");
  assert.equal(app.field("email-err").hidden, true);
});

test("radio selection clears the error on both options and remains exclusive", t => {
  const app = setup(t);
  const [general, support] = Array.from(app.form.elements.queryType);
  app.submit();
  support.click();
  assert.equal(app.field("query-error").hidden, true);
  assert.equal(general.hasAttribute("aria-invalid"), false);
  assert.equal(support.hasAttribute("aria-describedby"), false);
  general.click();
  assert.equal(general.checked, true);
  assert.equal(support.checked, false);
});

test("consent is required, and correcting it clears its accessible error", t => {
  const app = setup(t);
  app.fill();
  app.form.elements.consent.click();
  app.submit();
  assert.equal(app.errors().length, 1);
  assert.equal(app.document.activeElement, app.form.elements.consent);
  assert.match(app.field("consent-error").textContent, /consent/);
  app.form.elements.consent.click();
  assert.equal(app.field("consent-error").hidden, true);
  assert.equal(app.form.elements.consent.hasAttribute("aria-describedby"), false);
});

test("successful submission resets the form and updates a persistent status region", t => {
  const app = setup(t);
  const region = app.document.querySelector(".success-message");
  assert.equal(region.getAttribute("role"), "status");
  app.fill();
  app.submit();
  assert.match(app.success(), /Message Sent!/);
  assert.match(app.success(), /We'll be in touch soon!/);
  assert.equal(app.errors().length, 0);
  assert.equal(app.field("form-feedback").textContent, "");
  for (const control of app.form.querySelectorAll("[required]")) {
    assert.equal(control.hasAttribute("aria-invalid"), false);
    if (["radio", "checkbox"].includes(control.type)) assert.equal(control.checked, false);
    else assert.equal(control.value, "");
  }
});

test("new input dismisses the success toast without showing premature errors", t => {
  const app = setup(t);
  app.fill();
  app.submit();
  app.input("firstName", "Another");
  assert.equal(app.success(), "");
  assert.equal(app.errors().length, 0);
});

test("subsequent failed submission removes a previous success message", t => {
  const app = setup(t);
  app.fill();
  app.submit();
  app.submit();
  assert.equal(app.success(), "");
  assert.equal(app.errors().length, 6);
});

test("axe reports no structural violations before or after invalid submission", async t => {
  const app = setup(t);
  app.window.eval(axe.source);
  const options = { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } } };
  for (const state of ["initial", "invalid"]) {
    if (state === "invalid") app.submit();
    const result = await app.window.axe.run(app.document, options);
    assert.deepEqual(Array.from(result.violations, v => v.id), [], state);
  }
});

function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map(c => parseInt(c, 16) / 255);
  return channels.reduce((total, c, i) => total + (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i], 0);
}
function contrast(first, second) {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}
function token(name) {
  const value = css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6}|#[0-9a-f]{3})(?=;)`, "i"))[1];
  return value.length === 4 ? "#" + value.slice(1).split("").map(c => c + c).join("") : value;
}
test("design colors satisfy text and non-text contrast targets", () => {
  const checks = [
    ["grey-900", "white", 4.5],
    ["red-500", "white", 4.5],
    ["white", "green-600", 4.5],
    ["control-border", "white", 3],
    ["green-900", "white", 3],
    ["green-900", "green-200", 3],
    ["green-200", "grey-900", 4.5],
  ];
  for (const [a,b,min] of checks) assert.ok(contrast(token(a), token(b)) >= min, `${a} vs ${b}`);
});
