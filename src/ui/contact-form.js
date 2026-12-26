import { validPhone } from '../domain/phone.js';
import { ProductApiClient, ProductApiError } from '../services/api-client.js';

const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim() : '');
const validEmail = (value) =>
  !value || (/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value) && value.length <= 254);

/**
 * Sends only the fields visitors explicitly submit. The shared lead endpoint
 * reports success after server-side delivery reaches at least one channel.
 */
export const initContactForm = ({ config = {} } = {}) => {
  const form = document.querySelector('[data-contact-form]');
  if (!form) return null;

  const name = form.elements.namedItem('name');
  const phone = form.elements.namedItem('phone');
  const email = form.elements.namedItem('email');
  const topic = form.elements.namedItem('topic');
  const message = form.elements.namedItem('message');
  const equipment = new URLSearchParams(window.location.search).get('equipment');
  if (message && !message.value && equipment && /^[\p{L}\d .()-]{2,90}$/u.test(equipment)) {
    const intro = { hy: 'Խնդրում եմ հայտնել գինը', ru: 'Прошу уточнить цену', en: 'Please quote' }[
      document.documentElement.lang
    ];
    message.value = intro + ' — ' + equipment;
  }
  const consent = form.elements.namedItem('consent');
  const submit = form.querySelector('[data-contact-submit]');
  const status = form.querySelector('[data-contact-status]');
  const preSubmit = form.closest('[data-contact-pre-submit]');
  const success = preSubmit?.parentElement?.querySelector('[data-contact-success]');
  const successClose = preSubmit?.parentElement?.querySelector('[data-contact-success-close]');
  const copy = config.copy ?? {};
  const api = new ProductApiClient();
  let request = null;
  let complete = false;

  const setStatus = (text = '', error = false) => {
    if (!status) return;
    status.textContent = text;
    status.classList.toggle('is-error', error);
  };
  const invalid = (field, state) => field?.setAttribute('aria-invalid', String(state));
  const clearInvalid = (field) => field?.removeAttribute('aria-invalid');
  const reset = () => {
    request?.abort();
    request = null;
    complete = false;
    form.reset();
    [name, phone, email, message, consent].forEach(clearInvalid);
    submit.disabled = false;
    form.removeAttribute('aria-busy');
    setStatus('');
    if (success) success.hidden = true;
    if (preSubmit) preSubmit.hidden = false;
  };

  [name, phone, email, message].forEach((field) =>
    field?.addEventListener('input', () => clearInvalid(field))
  );
  consent?.addEventListener('change', () => clearInvalid(consent));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (request || complete) return;

    const values = {
      name: clean(name?.value),
      phone: clean(phone?.value),
      email: clean(email?.value),
      topic: clean(topic?.value),
      message: clean(message?.value)
    };
    const invalidField =
      values.name.length < 2 || values.name.length > 100
        ? name
        : !validPhone(values.phone)
          ? phone
          : !validEmail(values.email)
            ? email
            : !consent?.checked
              ? consent
              : null;

    if (invalidField) {
      invalid(invalidField, true);
      invalidField.focus?.();
      setStatus(copy.invalid, true);
      return;
    }

    request = new AbortController();
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    setStatus(copy.sending);
    try {
      const leadMessage = [values.topic, values.message].filter(Boolean).join(': ');
      await api.submitLead(
        {
          name: values.name,
          phone: values.phone,
          ...(values.email ? { email: values.email } : {}),
          ...(leadMessage ? { message: leadMessage } : {}),
          locale: config.locale ?? document.documentElement.lang
        },
        { signal: request.signal }
      );
      if (request.signal.aborted) return;
      complete = true;
      form.reset();
      setStatus('');
      if (preSubmit) preSubmit.hidden = true;
      if (success) {
        success.hidden = false;
        success.focus();
      }
    } catch (error) {
      if (error instanceof ProductApiError && error.code === 'ABORTED') return;
      setStatus(copy.unavailable, true);
      submit.disabled = false;
    } finally {
      form.removeAttribute('aria-busy');
      request = null;
    }
  });

  successClose?.addEventListener('click', reset);

  return { form, reset };
};
