/* Pilot page: the sign-up form for "sign up and we help you set it up".
 * The pilot is free (Dec 2026); shops that want to try it themselves go
 * straight to the app and need no form.
 * Used by pilot.html and pilot-de.html. The page language comes
 * from <html lang>; the API base URL from <meta name="api-url">. For local
 * testing, ?api=http://localhost:3000 overrides it (localhost / 127.0.0.1 only).
 * Contract: app_starttofind/backend/src/server/registerPilotApplicationsRoutes.ts
 */
(function () {
  "use strict";

  var MAX_PRODUCTS = 1000000;
  var MAIL = "info@starttofind.com";

  var lang = (document.documentElement.getAttribute("lang") || "en").slice(0, 2).toLowerCase();
  if (lang !== "de") lang = "en";
  var LOCALE = { en: "en-GB", de: "de-AT" }[lang];

  var T = {
    en: {
      required: "This field is required.",
      too_long: "Please use at most {max} characters.",
      email_invalid: "Please enter a valid email address.",
      phone_invalid: "Please enter a valid phone number.",
      count_invalid: "Please enter a whole number between 0 and 1,000,000.",
      option_required: "Please choose one of the pilot options.",
      shop_type_required: "Please choose a type of business.",
      consent_required: "Please agree to the privacy note so we can contact you.",
      summary: "Please correct the highlighted fields.",
      sending: "Sending…",
      rate_limited: "Too many sign-ups from this network. Please try again later or email us.",
      network: "We could not send your sign-up. Please check your connection and try again, or email us.",
      server: "Something went wrong on our side. Please try again, or email us.",
      success_terms: "The pilot is free. We help you get your floor plan and your products into the app, and we come by your shop to speed it up.",
      mail_subject: "StartToFind pilot sign-up",
      mail_intro: "Hello StartToFind team, I would like to sign up for the pilot:",
      option_names: { self_encoding: "I set it up myself", encoding_by_us: "Please help me set it up" }
    },
    de: {
      required: "Dieses Feld ist erforderlich.",
      too_long: "Bitte verwenden Sie höchstens {max} Zeichen.",
      email_invalid: "Bitte geben Sie eine gültige E-Mail-Adresse ein.",
      phone_invalid: "Bitte geben Sie eine gültige Telefonnummer ein.",
      count_invalid: "Bitte geben Sie eine ganze Zahl zwischen 0 und 1.000.000 ein.",
      option_required: "Bitte wählen Sie eine der Pilot-Optionen.",
      shop_type_required: "Bitte wählen Sie die Art Ihres Betriebs.",
      consent_required: "Bitte stimmen Sie dem Datenschutzhinweis zu, damit wir Sie kontaktieren können.",
      summary: "Bitte korrigieren Sie die markierten Felder.",
      sending: "Wird gesendet …",
      rate_limited: "Zu viele Anmeldungen aus diesem Netzwerk. Bitte versuchen Sie es später erneut oder schreiben Sie uns eine E-Mail.",
      network: "Ihre Anmeldung konnte nicht gesendet werden. Bitte prüfen Sie Ihre Verbindung und versuchen Sie es erneut, oder schreiben Sie uns eine E-Mail.",
      server: "Bei uns ist etwas schiefgelaufen. Bitte versuchen Sie es erneut, oder schreiben Sie uns eine E-Mail.",
      success_terms: "Das Pilotprojekt ist kostenlos. Wir helfen Ihnen, Ihren Grundriss und Ihre Produkte in die App zu bringen, und kommen in Ihrem Geschäft vorbei, damit es schneller geht.",
      mail_subject: "StartToFind Pilotprojekt: Anmeldung",
      mail_intro: "Hallo StartToFind-Team, ich möchte mich für das Pilotprojekt anmelden:",
      option_names: { self_encoding: "Ich richte es selbst ein", encoding_by_us: "Bitte helfen Sie mir beim Einrichten" }
    }
  }[lang];

  var LIMITS = { shop_name: 120, contact_name: 120, email: 254, phone: 40, city: 80, address: 200, preferred_start: 100, message: 2000 };
  var EMAIL_RE = /^[^\s@"<>()[\]\\,;:]+@[^\s@"<>()[\]\\,;:]+\.[^\s@"<>()[\]\\,;:]{2,}$/;
  var PHONE_RE = /^\+?[0-9 ()./-]{5,40}$/;

  var count = new Intl.NumberFormat(LOCALE);
  function fill(tpl, vars) { return tpl.replace(/\{(\w+)\}/g, function (_, k) { return vars[k] == null ? "" : vars[k]; }); }

  /** "1.200", "1 200", "1,200" → 1200; "" → null; anything else → NaN. */
  function parseCount(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s) return null;
    s = s.replace(/[\s.,'’_  ]/g, "");
    if (!/^\d+$/.test(s)) return NaN;
    var n = Number(s);
    return n > MAX_PRODUCTS ? NaN : n;
  }

  function apiBase() {
    var meta = document.querySelector('meta[name="api-url"]');
    var base = meta ? meta.getAttribute("content") : "https://api.starttofind.com";
    try {
      var override = new URLSearchParams(location.search).get("api");
      if (override && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/i.test(override)) base = override;
    } catch (e) { /* old browser: keep meta value */ }
    return String(base).replace(/\/+$/, "");
  }

  document.addEventListener("DOMContentLoaded", initForm);

  // ── Form ──────────────────────────────────────────────────────────────────
  function initForm() {
    var form = document.getElementById("pilot-form");
    if (!form) return;
    var startedAt = form.querySelector('input[name="started_at"]');
    startedAt.value = String(Date.now());
    form.querySelector('input[name="language"]').value = lang;

    var submitBtn = form.querySelector('button[type="submit"]');
    var submitLabel = submitBtn.textContent;
    var formError = document.getElementById("pf-form-error");
    var formErrorText = document.getElementById("pf-form-error-text");
    var successBox = document.getElementById("pf-success");
    // Trying it yourself needs no form (shops sign up in the app), so the page
    // ships a fixed hidden pilot_option=encoding_by_us ("we help you set it up").
    // Radios still work if present.
    function option() {
      var r = form.querySelector('input[name="pilot_option"]:checked') ||
        form.querySelector('input[type="hidden"][name="pilot_option"]');
      return r ? r.value : "";
    }

    form.addEventListener("change", function (e) {
      if (e.target.name === "pilot_option") clearError("pilot_option");
      else if (e.target.name && e.target.getAttribute("aria-invalid")) clearError(e.target.name);
    });

    // Field errors: <p id="pf-err-FIELD" class="field-error">, referenced from aria-describedby.
    function controlsFor(field) {
      return Array.prototype.slice.call(form.querySelectorAll('[name="' + field + '"]'));
    }
    function setError(field, message) {
      var errEl = document.getElementById("pf-err-" + field);
      if (!errEl) return false;
      errEl.textContent = message;
      errEl.hidden = false;
      controlsFor(field).forEach(function (c) {
        c.setAttribute("aria-invalid", "true");
        var ids = (c.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
        if (ids.indexOf(errEl.id) === -1) { ids.push(errEl.id); c.setAttribute("aria-describedby", ids.join(" ")); }
      });
      var wrap = errEl.closest(".pf-field");
      if (wrap) wrap.classList.add("has-error");
      return true;
    }
    function clearError(field) {
      var errEl = document.getElementById("pf-err-" + field);
      if (!errEl) return;
      errEl.textContent = "";
      errEl.hidden = true;
      controlsFor(field).forEach(function (c) {
        c.removeAttribute("aria-invalid");
        var ids = (c.getAttribute("aria-describedby") || "").split(/\s+/).filter(function (id) { return id && id !== errEl.id; });
        if (ids.length) c.setAttribute("aria-describedby", ids.join(" ")); else c.removeAttribute("aria-describedby");
      });
      var wrap = errEl.closest(".pf-field");
      if (wrap) wrap.classList.remove("has-error");
    }
    function clearAll() {
      form.querySelectorAll(".field-error").forEach(function (el) { clearError(el.id.replace("pf-err-", "")); });
      showFormError(null);
    }
    form.addEventListener("input", function (e) { if (e.target.name && e.target.getAttribute("aria-invalid")) clearError(e.target.name); });

    function showFormError(message, withMail) {
      if (!message) { formError.hidden = true; formErrorText.textContent = ""; return; }
      formErrorText.textContent = message;
      formError.querySelector(".pf-mail").hidden = !withMail;
      formError.hidden = false;
    }
    function focusFirstError() {
      var first = form.querySelector('[aria-invalid="true"]');
      if (first) first.focus();
    }

    function val(name) {
      var el = form.elements[name];
      return el && typeof el.value === "string" ? el.value.trim() : "";
    }

    function validate() {
      var errors = {};
      ["shop_name", "contact_name", "email"].forEach(function (f) { if (!val(f)) errors[f] = T.required; });
      Object.keys(LIMITS).forEach(function (f) { if (!errors[f] && val(f).length > LIMITS[f]) errors[f] = fill(T.too_long, { max: LIMITS[f] }); });
      if (!errors.email && val("email") && !EMAIL_RE.test(val("email"))) errors.email = T.email_invalid;
      if (!errors.phone && val("phone") && !PHONE_RE.test(val("phone"))) errors.phone = T.phone_invalid;
      if (!val("shop_type")) errors.shop_type = T.shop_type_required;
      if (!option()) errors.pilot_option = T.option_required;
      var n = parseCount(val("approx_product_count"));
      if (n !== null && isNaN(n)) errors.approx_product_count = T.count_invalid;
      if (!form.elements.consent.checked) errors.consent = T.consent_required;
      return errors;
    }

    function payload() {
      var n = parseCount(val("approx_product_count"));
      return {
        shop_name: val("shop_name"),
        contact_name: val("contact_name"),
        email: val("email"),
        phone: val("phone"),
        city: val("city") || (lang === "de" ? "Wien" : "Vienna"),
        address: val("address"),
        shop_type: val("shop_type"),
        pilot_option: option(),
        approx_product_count: n === null || isNaN(n) ? null : n,
        preferred_start: val("preferred_start"),
        message: val("message"),
        language: lang,
        consent: form.elements.consent.checked,
        website: form.elements.website.value,
        started_at: Number(startedAt.value),
        submitted_at: Date.now()
      };
    }

    function mailtoHref(data) {
      var lines = [T.mail_intro, ""];
      if (data) {
        lines.push(data.shop_name, data.contact_name, data.email);
        if (data.phone) lines.push(data.phone);
        lines.push([data.address, data.city].filter(Boolean).join(", "));
        if (data.pilot_option) lines.push(T.option_names[data.pilot_option]);
        if (data.approx_product_count != null) lines.push("~" + count.format(data.approx_product_count));
        if (data.message) lines.push("", data.message);
      }
      return "mailto:" + MAIL + "?subject=" + encodeURIComponent(T.mail_subject) + "&body=" + encodeURIComponent(lines.join("\n"));
    }

    function setLoading(on) {
      submitBtn.disabled = on;
      form.setAttribute("aria-busy", on ? "true" : "false");
      submitBtn.textContent = on ? T.sending : submitLabel;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearAll();
      var errors = validate();
      if (Object.keys(errors).length) {
        Object.keys(errors).forEach(function (f) { setError(f, errors[f]); });
        showFormError(T.summary, false);
        focusFirstError();
        return;
      }
      var data = payload();
      formError.querySelector(".pf-mail a").href = mailtoHref(data);
      setLoading(true);
      fetch(apiBase() + "/api/pilot-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) { return { status: res.status, ok: res.ok, body: body }; });
      }).then(function (r) {
        setLoading(false);
        if (r.ok) return showSuccess(r.body || {}, data);
        var errs = (r.body && r.body.errors) || {};
        if (r.status === 429) {
          showFormError(errs.form || T.rate_limited, true);
          formError.focus();
          return;
        }
        if (r.status === 400 && Object.keys(errs).length) {
          var formMsg = errs.form || null;
          var mappedAny = false;
          Object.keys(errs).forEach(function (f) {
            if (f === "form") return;
            if (setError(f, errs[f])) mappedAny = true; else formMsg = formMsg || errs[f];
          });
          showFormError(formMsg || T.summary, false);
          if (mappedAny) focusFirstError(); else formError.focus();
          return;
        }
        showFormError(errs.form || T.server, true);
        formError.focus();
      }).catch(function () {
        setLoading(false);
        showFormError(T.network, true);
        formError.focus();
      });
    });

    function showSuccess() {
      var termsEl = document.getElementById("pf-success-terms");
      if (termsEl) {
        termsEl.textContent = T.success_terms;
        termsEl.hidden = false;
      }
      form.hidden = true;
      successBox.hidden = false;
      var h = successBox.querySelector("h3");
      (h || successBox).focus();
    }
  }
})();
