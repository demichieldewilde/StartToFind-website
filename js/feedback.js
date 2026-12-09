/* Feedback button on every page: report a problem or share an idea.
 * Adds a small "Feedback" button (bottom right) that opens a dialog with: type (problem / idea),
 * description, optional email. The page address is sent along automatically (without query
 * string or fragment). Posts to <meta name="api-url"> + /api/site-feedback, like js/waitlist.js
 * (?api=http://localhost:3000 overrides it for local testing, localhost / 127.0.0.1 only).
 * Contract: app_starttofind/backend/src/server/registerSiteFeedbackRoutes.ts
 * Everything is built with DOM methods and textContent: no HTML strings, nothing from the server
 * is ever rendered as HTML.
 */
(function () {
  "use strict";

  var lang = (document.documentElement.getAttribute("lang") || "en").slice(0, 2).toLowerCase() === "de" ? "de" : "en";
  var MAIL = "info@starttofind.com";
  var MAX = 2000;
  var EMAIL_RE = /^[^\s@"<>()[\]\\,;:]+@[^\s@"<>()[\]\\,;:]+\.[^\s@"<>()[\]\\,;:]{2,}$/;
  var T = {
    en: {
      open: "Feedback",
      title: "Problem or idea?",
      intro: "Something on this website or in the app doesn't work, or you have an idea? We read every message.",
      legend: "What is it?",
      problem: "Something doesn't work",
      problemHint: "A bug, an error, something unclear",
      idea: "I have an idea",
      ideaHint: "A wish or a suggestion",
      description: "Describe it",
      placeholderProblem: "What happened, and what did you expect?",
      placeholderIdea: "What would make StartToFind better for you?",
      email: "Your email (optional)",
      emailHint: "We only use this address to answer you, and delete it 6 months after our last message.",
      page: "The address of this page is sent along: ",
      privacy: "Stored in the EU and only used to improve StartToFind. Please don't include passwords or other sensitive information.",
      privacyLink: "Privacy policy",
      website: "Website (leave this empty)",
      send: "Send",
      close: "Close",
      sending: "Sending…",
      done: "Thank you! Your message has arrived.",
      doneEmail: "If you left your email, we will get back to you.",
      chooseType: "Please choose: a problem or an idea.",
      tooShort: "Please describe it in a few words.",
      tooLong: "Please keep it under " + MAX + " characters.",
      invalidEmail: "Please enter a valid email address, or leave it empty.",
      counter: "{n} of " + MAX + " characters",
      rate_limited: "Too many messages from this network. Please try again later.",
      failed: "We couldn't send your message right now. Please try again, or email " + MAIL + "."
    },
    de: {
      open: "Feedback",
      title: "Problem oder Idee?",
      intro: "Etwas auf dieser Website oder in der App funktioniert nicht, oder Sie haben eine Idee? Wir lesen jede Nachricht.",
      legend: "Worum geht es?",
      problem: "Etwas funktioniert nicht",
      problemHint: "Ein Fehler oder etwas Unklares",
      idea: "Ich habe eine Idee",
      ideaHint: "Ein Wunsch oder ein Vorschlag",
      description: "Beschreibung",
      placeholderProblem: "Was ist passiert, und was haben Sie erwartet?",
      placeholderIdea: "Was würde StartToFind für Sie besser machen?",
      email: "Ihre E-Mail-Adresse (optional)",
      emailHint: "Wir verwenden diese Adresse nur, um Ihnen zu antworten, und löschen sie 6 Monate nach unserer letzten Nachricht.",
      page: "Die Adresse dieser Seite wird mitgeschickt: ",
      privacy: "Gespeichert in der EU und nur verwendet, um StartToFind zu verbessern. Bitte keine Passwörter oder andere sensible Daten angeben.",
      privacyLink: "Datenschutzerklärung",
      website: "Website (bitte leer lassen)",
      send: "Senden",
      close: "Schließen",
      sending: "Wird gesendet …",
      done: "Danke! Ihre Nachricht ist angekommen.",
      doneEmail: "Wenn Sie Ihre E-Mail-Adresse angegeben haben, melden wir uns.",
      chooseType: "Bitte wählen Sie: ein Problem oder eine Idee.",
      tooShort: "Bitte beschreiben Sie es in ein paar Worten.",
      tooLong: "Bitte bleiben Sie unter " + MAX + " Zeichen.",
      invalidEmail: "Bitte eine gültige E-Mail-Adresse eingeben oder das Feld leer lassen.",
      counter: "{n} von " + MAX + " Zeichen",
      rate_limited: "Zu viele Nachrichten aus diesem Netzwerk. Bitte später erneut versuchen.",
      failed: "Das hat gerade nicht geklappt. Bitte erneut versuchen oder an " + MAIL + " schreiben."
    }
  }[lang];

  function apiBase() {
    var meta = document.querySelector('meta[name="api-url"]');
    var base = meta ? meta.getAttribute("content") : "https://api.starttofind.com";
    try {
      var override = new URLSearchParams(location.search).get("api");
      if (override && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/i.test(override)) base = override;
    } catch (e) { /* keep meta value */ }
    return String(base).replace(/\/+$/, "");
  }
  function pageUrl() { return (location.origin + location.pathname).slice(0, 300); }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "className") node.className = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return node;
  }

  function radio(value, title, hint) {
    var input = el("input", { type: "radio", name: "type", value: value, required: "" });
    return el("label", { className: "pf-radio" }, [input, el("span", null, [el("strong", { text: title }), hint])]);
  }

  function build() {
    var opener = el("button", { type: "button", className: "sf-open", "aria-haspopup": "dialog" }, [
      el("span", { className: "sf-open-icon", "aria-hidden": "true", text: "!" }), T.open
    ]);

    var titleId = "sf-title", introId = "sf-intro";
    var dialog = el("dialog", { className: "sf-dialog", "aria-labelledby": titleId, "aria-describedby": introId });
    var closeX = el("button", { type: "button", className: "sf-x", "aria-label": T.close, text: "×" });

    var typeError = el("p", { className: "field-error", id: "sf-type-err", hidden: "" });
    var typeSet = el("fieldset", { className: "pf-field sf-field", "aria-describedby": "sf-type-err" }, [
      el("legend", { className: "pf-legend", text: T.legend }),
      el("div", { className: "pf-radios" }, [radio("problem", T.problem, T.problemHint), radio("idea", T.idea, T.ideaHint)]),
      typeError
    ]);

    var desc = el("textarea", { id: "sf-desc", name: "description", rows: "5", maxlength: String(MAX), required: "", "aria-describedby": "sf-desc-count sf-desc-err", placeholder: T.placeholderProblem });
    var count = el("p", { className: "pf-hint", id: "sf-desc-count", "aria-live": "polite" });
    var descError = el("p", { className: "field-error", id: "sf-desc-err", hidden: "" });
    var descField = el("div", { className: "pf-field sf-field" }, [el("label", { "for": "sf-desc", text: T.description }), desc, count, descError]);

    var email = el("input", { id: "sf-email", name: "email", type: "email", autocomplete: "email", maxlength: "254", placeholder: lang === "de" ? "sie@beispiel.at" : "you@example.com", "aria-describedby": "sf-email-hint sf-email-err" });
    var emailError = el("p", { className: "field-error", id: "sf-email-err", hidden: "" });
    var emailField = el("div", { className: "pf-field sf-field" }, [
      el("label", { "for": "sf-email", text: T.email }), email, el("p", { className: "pf-hint", id: "sf-email-hint", text: T.emailHint }), emailError
    ]);

    var hp = el("div", { className: "pf-hp", "aria-hidden": "true" }, [
      el("label", { "for": "sf-website", text: T.website }), el("input", { id: "sf-website", name: "website", type: "text", tabindex: "-1", autocomplete: "off" })
    ]);
    var pageNote = el("p", { className: "sf-note" }, [T.page, el("span", { className: "sf-url", text: pageUrl() })]);
    var privacy = el("p", { className: "sf-note" }, [T.privacy + " ", el("a", { href: "https://app.starttofind.com/?lang=" + lang + "#/privacy", target: "_blank", rel: "noopener", text: T.privacyLink })]);
    var alertBox = el("p", { className: "pf-alert sf-alert", role: "alert", hidden: "" });
    var send = el("button", { type: "submit", className: "btn btn-primary", text: T.send });
    var cancel = el("button", { type: "button", className: "btn btn-ghost", text: T.close });
    var form = el("form", { className: "sf-form pilot-form", novalidate: "" }, [
      typeSet, descField, emailField, hp, pageNote, privacy, alertBox, el("div", { className: "sf-actions" }, [send, cancel])
    ]);
    var success = el("div", { className: "sf-success", hidden: "" }, [
      el("div", { className: "pf-success-icon", "aria-hidden": "true", text: "✓" }),
      el("p", { className: "sf-success-title", tabindex: "-1", text: T.done }),
      el("p", { className: "sf-success-sub", text: "" }),
      el("button", { type: "button", className: "btn btn-primary sf-success-close", text: T.close })
    ]);

    dialog.appendChild(el("div", { className: "sf-head" }, [el("h2", { id: titleId, text: T.title }), closeX]));
    dialog.appendChild(el("p", { id: introId, className: "sf-intro", text: T.intro }));
    dialog.appendChild(form);
    dialog.appendChild(success);
    document.body.appendChild(opener);
    document.body.appendChild(dialog);

    var startedAt = 0;
    function setCount() {
      var n = desc.value.length;
      count.textContent = T.counter.replace("{n}", String(n));
    }
    function fieldError(node, field, text) {
      node.textContent = text || "";
      node.hidden = !text;
      field.classList.toggle("has-error", !!text);
    }
    function clearErrors() {
      fieldError(typeError, typeSet, ""); fieldError(descError, descField, ""); fieldError(emailError, emailField, "");
      desc.removeAttribute("aria-invalid"); email.removeAttribute("aria-invalid");
      alertBox.hidden = true; alertBox.textContent = "";
    }
    function reset() {
      form.reset(); clearErrors(); setCount();
      desc.setAttribute("placeholder", T.placeholderProblem);
      form.hidden = false; success.hidden = true;
      send.disabled = false; send.textContent = T.send;
      pageNote.lastChild.textContent = pageUrl();
    }
    function open() {
      if (!success.hidden) reset();
      startedAt = Date.now();
      if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
      var checked = form.querySelector('input[name="type"]:checked');
      (checked || form.querySelector('input[name="type"]')).focus();
    }
    function close() {
      if (typeof dialog.close === "function" && dialog.open) dialog.close(); else dialog.removeAttribute("open");
      opener.focus();
    }

    opener.addEventListener("click", open);
    closeX.addEventListener("click", close);
    cancel.addEventListener("click", close);
    success.querySelector(".sf-success-close").addEventListener("click", function () { close(); reset(); });
    dialog.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    // A click on the backdrop (outside the dialog box) closes it, like Esc.
    dialog.addEventListener("click", function (e) {
      if (e.target !== dialog) return;
      var r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
    });
    form.addEventListener("change", function (e) {
      if (e.target && e.target.name === "type") {
        fieldError(typeError, typeSet, "");
        desc.setAttribute("placeholder", e.target.value === "idea" ? T.placeholderIdea : T.placeholderProblem);
      }
    });
    desc.addEventListener("input", function () { setCount(); if (desc.getAttribute("aria-invalid")) { fieldError(descError, descField, ""); desc.removeAttribute("aria-invalid"); } });
    email.addEventListener("input", function () { if (email.getAttribute("aria-invalid")) { fieldError(emailError, emailField, ""); email.removeAttribute("aria-invalid"); } });
    setCount();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearErrors();
      var checked = form.querySelector('input[name="type"]:checked');
      var text = desc.value.trim();
      var mail = email.value.trim();
      var first = null;
      if (!checked) { fieldError(typeError, typeSet, T.chooseType); first = first || form.querySelector('input[name="type"]'); }
      if (text.length < 5) { fieldError(descError, descField, T.tooShort); desc.setAttribute("aria-invalid", "true"); first = first || desc; }
      else if (text.length > MAX) { fieldError(descError, descField, T.tooLong); desc.setAttribute("aria-invalid", "true"); first = first || desc; }
      if (mail && (mail.length > 254 || !EMAIL_RE.test(mail))) { fieldError(emailError, emailField, T.invalidEmail); email.setAttribute("aria-invalid", "true"); first = first || email; }
      if (first) { first.focus(); return; }

      send.disabled = true;
      send.textContent = T.sending;
      fetch(apiBase() + "/api/site-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: checked.value,
          description: text,
          email: mail,
          page_url: pageUrl(),
          language: lang,
          website: form.elements.website ? form.elements.website.value : "",
          started_at: startedAt,
          submitted_at: Date.now()
        })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) { return { status: res.status, ok: res.ok, body: body }; });
      }).then(function (r) {
        send.disabled = false;
        send.textContent = T.send;
        if (r.ok) {
          form.hidden = true;
          success.hidden = false;
          success.querySelector(".sf-success-sub").textContent = mail ? T.doneEmail : "";
          success.querySelector(".sf-success-title").focus();
          return;
        }
        var errs = (r.body && r.body.errors) || {};
        if (r.status === 400 && (errs.type || errs.description || errs.email)) {
          if (errs.type) fieldError(typeError, typeSet, String(errs.type));
          if (errs.description) { fieldError(descError, descField, String(errs.description)); desc.setAttribute("aria-invalid", "true"); }
          if (errs.email) { fieldError(emailError, emailField, String(errs.email)); email.setAttribute("aria-invalid", "true"); }
          return;
        }
        alertBox.textContent = r.status === 429 ? T.rate_limited : (errs.form ? String(errs.form) : T.failed);
        alertBox.hidden = false;
      }).catch(function () {
        send.disabled = false;
        send.textContent = T.send;
        alertBox.textContent = T.failed;
        alertBox.hidden = false;
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
