const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const axe = require("axe-core");

let browser;
const url = pathToFileURL(join(__dirname, "../../index.html")).href;
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });

async function open(t, options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1029 }, ...options });
  t.after(() => page.close());
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

test("desktop reference geometry", async t => {
  const page = await open(t);
  const card = await page.locator(".card").boundingBox();
  const first = await page.locator("#firstName").boundingBox();
  const button = await page.getByRole("button", { name: "Submit" }).boundingBox();
  for (const [actual, expected] of [[card.x, 352], [card.y, 128], [card.width, 736], [card.height, 773],
    [first.x, 392], [first.y, 264], [first.width, 320], [first.height, 51], [button.y, 802]]) {
    assert.ok(Math.abs(actual - expected) <= 2, `expected ${expected}px, got ${actual}px`);
  }
});

test("mobile reference geometry and 320px reflow", async t => {
  const page = await open(t, { viewport: { width: 375, height: 1138 } });
  const card = await page.locator(".card").boundingBox();
  const first = await page.locator("#firstName").boundingBox();
  const message = await page.locator("#message").boundingBox();
  for (const [actual, expected] of [[card.x, 16], [card.y, 32], [card.width, 343],
    [card.height, 1074], [first.x, 40], [first.y, 152], [first.width, 295], [message.height, 240]]) {
    assert.ok(Math.abs(actual - expected) <= 2, `expected ${expected}px, got ${actual}px`);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
});

test("complete the entire form with keyboard alone", async t => {
  const page = await open(t);
  const key = name => page.keyboard.press(name);
  const type = text => page.keyboard.type(text);
  const focused = selector => page.locator(selector).evaluate(el => el === document.activeElement);
  await key("Tab"); assert.equal(await focused("#firstName"), true); await type("John");
  // The focus state is visible and not merely represented by the cursor.
  const outline = await page.locator("#firstName").evaluate(el => getComputedStyle(el).outlineStyle);
  assert.notEqual(outline, "none");
  await key("Tab"); assert.equal(await focused("#lastName"), true); await type("Appleseed");
  await key("Tab"); assert.equal(await focused("#email"), true); await type("john@example.com");
  await key("Tab"); assert.equal(await focused('[value="general"]'), true);
  await key("Space"); await key("ArrowRight");
  assert.equal(await page.locator('[value="support"]').isChecked(), true);
  await key("Tab"); assert.equal(await focused("#message"), true); await type("Hello.");
  await key("Tab"); assert.equal(await focused('[name="consent"]'), true); await key("Space");
  await key("Tab"); assert.equal(await focused(".btn"), true);
  await key("Enter");
  assert.match(await page.locator(".success-message").innerText(), /Message Sent!/);
  assert.equal(await page.locator("#firstName").inputValue(), "");
});

test("invalid submission shows errors, focuses input and exposes accessible descriptions", async t => {
  const page = await open(t);
  await page.getByRole("button", { name: "Submit" }).click();
  assert.equal(await page.locator(".error:not([hidden])").count(), 6);
  assert.equal(await page.locator("#firstName").evaluate(el => el === document.activeElement), true);
  assert.equal(await page.locator("#firstName").getAttribute("aria-invalid"), "true");
  assert.match(await page.locator("#firstName").ariaSnapshot(), /First Name/);
  assert.equal(await page.locator("#firstName").getAttribute("aria-describedby"), "first-name-error");
  assert.equal(await page.locator("#firstName").evaluate(el => getComputedStyle(el).borderTopColor), "rgb(215, 60, 60)");
  await page.locator("#firstName").fill("John");
  assert.equal(await page.locator("#first-name-error").isHidden(), true);
  assert.equal(await page.locator("#firstName").getAttribute("aria-invalid"), null);
});

test("browser axe audit in initial and error states", async t => {
  const page = await open(t);
  await page.evaluate(axe.source);
  for (const state of ["initial", "invalid"]) {
    if (state === "invalid") await page.getByRole("button", { name: "Submit" }).click();
    const result = await page.evaluate(() => axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }));
    assert.deepEqual(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), [], state);
  }
});

test("forced colors restores native controls and an explicit keyboard focus outline", async t => {
  const page = await open(t, { forcedColors: "active" });
  await page.keyboard.press("Tab");
  assert.notEqual(await page.locator("#firstName").evaluate(el => getComputedStyle(el).outlineStyle), "none");
  assert.equal(await page.locator('[type="radio"]').first().evaluate(el => getComputedStyle(el).appearance), "auto");
  assert.equal(await page.locator('[type="checkbox"]').evaluate(el => getComputedStyle(el).appearance), "auto");
});

test("rendered components use the accessible colors and hover state", async t => {
  const page = await open(t);
  const style = (selector, property) => page.locator(selector).first().evaluate((el, key) => getComputedStyle(el)[key], property);
  const expectedBorder = "rgb(114, 142, 145)";
  for (const selector of ["#firstName", "#lastName", "#email", "#message", ".choice", '[type="radio"]', '[type="checkbox"]']) {
    assert.equal(await style(selector, "borderTopColor"), expectedBorder, selector);
  }
  assert.equal(await style(".title", "color"), "rgb(42, 65, 68)");
  assert.equal(await style(".btn", "backgroundColor"), "rgb(12, 125, 105)");
  assert.equal(await style(".btn", "color"), "rgb(255, 255, 255)");
  await page.locator(".btn").hover();
  assert.equal(await style(".btn", "backgroundColor"), "rgb(6, 63, 54)");
  await page.locator('[value="general"]').check();
  assert.equal(await style(".choice", "backgroundColor"), "rgb(224, 241, 232)");
  assert.equal(await style(".choice", "borderTopColor"), "rgb(12, 125, 105)");
  await page.getByRole("button", { name: "Submit" }).click();
  assert.equal(await style("#first-name-error", "color"), "rgb(215, 60, 60)");
});
