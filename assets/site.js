/* unknown band: frames develop once as they come into view; the booking form checks itself on submit.
   Everything is already visible without this file. */
(function () {
  var root = document.documentElement;
  root.classList.add('js-ready'); /* tells the page's own fallback that this file arrived */
  if (/[?&]still\b/.test(location.search)) root.classList.add('still');

  /* ---- frames come up from black, once ---- */
  var frames = Array.prototype.slice.call(document.querySelectorAll('.frame'));
  var showAll = function () { frames.forEach(function (f) { f.classList.add('is-in'); }); };
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm || root.classList.contains('still') || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    frames.forEach(function (f) { io.observe(f); });
  }

  /* ---- the booking form: checked on submit, never while typing ---- */
  document.querySelectorAll('form.form').forEach(function (form) {
    form.noValidate = true;
    var status = form.querySelector('[data-form-status]');
    var say = function (text) { if (status) status.textContent = text || ''; };
    var fields = Array.prototype.filter.call(form.elements, function (el) {
      return el.matches('input, select, textarea') && !/^(hidden|submit|button|reset|image)$/.test(el.type);
    });
    var errOf = function (el) {
      var id = (el.getAttribute('aria-describedby') || '').split(/\s+/)[0];
      var err = id && document.getElementById(id);
      if (err && !('text' in err.dataset)) err.dataset.text = err.textContent.trim();
      return err;
    };
    var check = function (el) {
      var ok = el.checkValidity();
      var err = errOf(el);
      if (ok) {
        el.removeAttribute('aria-invalid');
        if (err) err.hidden = true;
        return true;
      }
      el.setAttribute('aria-invalid', 'true');
      if (err) { err.textContent = err.dataset.text || el.validationMessage; err.hidden = false; }
      return false;
    };
    fields.forEach(function (el) {
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') check(el); });
    });
    form.addEventListener('submit', function (e) {
      var bad = fields.filter(function (el) { return !check(el); });
      if (bad.length) {
        e.preventDefault();
        say(bad.length === 1 ? '1 field to fix.' : bad.length + ' fields to fix.');
        bad[0].focus();
        return;
      }
      say('');
      var endpoint = (form.dataset.endpoint || '').trim();
      if (!/^https?:\/\//.test(endpoint)) return; /* no form service yet: the browser sends it by mailto: */
      e.preventDefault();
      var button = form.querySelector('[type="submit"]');
      var wait = setTimeout(function () { say('Sending'); }, 300);
      if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
      fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (res) {
          if (!res.ok) throw new Error(String(res.status));
          clearTimeout(wait); form.reset(); say(form.dataset.sent || 'Sent.');
        })
        .catch(function () {
          clearTimeout(wait); say('Not sent: the connection failed. Your words are still here; try again.');
        })
        .then(function () {
          if (button) { button.disabled = false; button.removeAttribute('aria-busy'); }
        });
    });
  });
})();
