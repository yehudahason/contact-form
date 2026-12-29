const form = document.querySelector(".form");
const successMessage = document.querySelector(".success-message");
const successContent = document.getElementById("success-content");
const feedback = document.getElementById("form-feedback");
const firstName = document.getElementById("firstName");
const lastName = document.getElementById("lastName");
const email = document.getElementById("email");
const message = document.getElementById("message");
const queryRadios = Array.from(form.elements.queryType);
const consent = form.elements.consent;

const requiredMessage = "This field is required";
const fields = [
  {
    controls: [firstName],
    error: document.getElementById("first-name-error"),
    validate: () => firstName.value.trim() ? "" : requiredMessage,
  },
  {
    controls: [lastName],
    error: document.getElementById("last-name-error"),
    validate: () => lastName.value.trim() ? "" : requiredMessage,
  },
  {
    controls: [email],
    error: document.getElementById("email-err"),
    validate: () => {
      if (!email.value.trim()) return requiredMessage;
      return email.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())
        ? "Please enter a valid email address"
        : "";
    },
  },
  {
    controls: queryRadios,
    error: document.getElementById("query-error"),
    validate: () => queryRadios.some(radio => radio.checked) ? "" : "Please select a query type",
  },
  {
    controls: [message],
    error: document.getElementById("message-error"),
    validate: () => message.value.trim() ? "" : requiredMessage,
  },
  {
    controls: [consent],
    error: document.getElementById("consent-error"),
    validate: () => consent.checked ? "" : "To submit this form, please consent to being contacted",
  },
];

let submitted = false;
let toastTimer;

function setError(field, errorMessage) {
  field.error.hidden = !errorMessage;
  if (errorMessage) field.error.textContent = errorMessage;

  for (const control of field.controls) {
    if (errorMessage) {
      control.setAttribute("aria-invalid", "true");
      control.setAttribute("aria-describedby", field.error.id);
    } else {
      control.removeAttribute("aria-invalid");
      control.removeAttribute("aria-describedby");
    }
  }
}

function hideSuccess() {
  clearTimeout(toastTimer);
  successMessage.replaceChildren();
}

function showSuccess() {
  hideSuccess();
  successMessage.append(successContent.content.cloneNode(true));
  toastTimer = setTimeout(hideSuccess, 10000);
}

for (const field of fields) {
  for (const control of field.controls) {
    const event = control.type === "radio" || control.type === "checkbox" ? "change" : "input";
    control.addEventListener(event, () => {
      hideSuccess();
      feedback.textContent = "";
      // Only reveal validation errors after the user tries to submit.
      if (submitted) setError(field, field.validate());
    });
  }
}

// Dismiss the toast when the next interaction moves focus into the form;
// it must not cover a keyboard user's focused control.
form.addEventListener("focusin", () => {
  if (successMessage.hasChildNodes()) hideSuccess();
});

form.addEventListener("submit", event => {
  event.preventDefault();
  hideSuccess();
  submitted = true;
  const invalidFields = [];

  for (const field of fields) {
    const errorMessage = field.validate();
    setError(field, errorMessage);
    if (errorMessage) invalidFields.push(field);
  }

  if (invalidFields.length) {
    const count = invalidFields.length;
    feedback.textContent = `Please correct ${count} ${count === 1 ? "field" : "fields"} before submitting.`;
    invalidFields[0].controls[0].focus();
    return;
  }

  feedback.textContent = "";
  form.reset();
  for (const field of fields) setError(field, "");
  submitted = false;
  showSuccess();
});
