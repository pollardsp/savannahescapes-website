// Savannah Escapes website: phone menu, review carousel, suburb finder and enquiry form.
(function () {
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Review carousel: left and right buttons move one review at a time.
  Array.prototype.forEach.call(document.querySelectorAll('.reviews'), function (box) {
    var track = box.querySelector('.review-track');
    var prev = box.querySelector('.review-prev'), next = box.querySelector('.review-next');
    if (!track || !prev || !next) return;
    function step(dir) {
      var w = track.clientWidth + 32, max = track.scrollWidth - track.clientWidth;
      var to = track.scrollLeft + dir * w;
      if (to > max + 4) to = 0; else if (to < -4) to = max;
      track.scrollTo({ left: to, behavior: 'smooth' });
    }
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
  });

  // Suburb finder: type a suburb or postcode, pick from the list.
  var sub = document.getElementById('f-suburb'), list = document.getElementById('f-suburb-list');
  if (sub && list) {
    var data = null, items = [], active = -1;
    function load() {
      if (data) return Promise.resolve(data);
      return fetch('/suburbs.json').then(function (r) { return r.json(); }).then(function (d) { data = d; return d; }).catch(function () { data = []; return data; });
    }
    function close() { list.hidden = true; sub.setAttribute('aria-expanded', 'false'); sub.removeAttribute('aria-activedescendant'); active = -1; }
    function choose(i) { if (items[i]) { sub.value = items[i]; } close(); }
    function render(q) {
      q = q.trim().toLowerCase();
      if (q.length < 2 || !data) { close(); return; }
      var digits = /^\d+$/.test(q), starts = [], within = [];
      for (var i = 0; i < data.length && starts.length < 8; i++) {
        var name = data[i][0], pc = data[i][1], label = name + ' ' + pc, n = name.toLowerCase();
        if (digits ? pc.indexOf(q) === 0 : n.indexOf(q) === 0) starts.push(label);
        else if (!digits && within.length < 8 && n.indexOf(q) > 0) within.push(label);
      }
      items = starts.concat(within).slice(0, 8);
      list.innerHTML = '';
      items.forEach(function (label, i) {
        var li = document.createElement('li');
        li.id = 'f-suburb-opt-' + i; li.setAttribute('role', 'option'); li.textContent = label;
        li.addEventListener('mousedown', function (e) { e.preventDefault(); choose(i); });
        list.appendChild(li);
      });
      if (items.length) { list.hidden = false; sub.setAttribute('aria-expanded', 'true'); } else close();
    }
    function highlight(i) {
      var opts = list.querySelectorAll('li');
      Array.prototype.forEach.call(opts, function (o, j) { o.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
      active = i;
      if (opts[i]) { sub.setAttribute('aria-activedescendant', opts[i].id); opts[i].scrollIntoView({ block: 'nearest' }); }
    }
    sub.addEventListener('focus', load);
    sub.addEventListener('input', function () { load().then(function () { render(sub.value); }); });
    sub.addEventListener('keydown', function (e) {
      if (list.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); highlight(Math.min(active + 1, items.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(Math.max(active - 1, 0)); }
      else if (e.key === 'Enter' && active > -1) { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape') { close(); }
    });
    sub.addEventListener('blur', close);
  }

  var form = document.getElementById('enquiry');
  if (!form) return;
  var status = document.getElementById('form-status');

  function setError(field, on) {
    var wrap = field.closest('.field'); if (!wrap) return;
    var msg = wrap.querySelector('.msg');
    if (on) {
      wrap.classList.add('error'); field.setAttribute('aria-invalid', 'true');
      if (!msg) { msg = document.createElement('p'); msg.className = 'msg'; msg.id = field.id + '-msg'; wrap.appendChild(msg); }
      msg.textContent = field.getAttribute('data-msg') || 'Fill in this field';
      field.setAttribute('aria-describedby', msg.id);
    } else {
      wrap.classList.remove('error'); field.removeAttribute('aria-invalid');
      if (msg) msg.remove();
      field.removeAttribute('aria-describedby');
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null;
    Array.prototype.forEach.call(form.querySelectorAll('input, select, textarea'), function (f) {
      if (f.type === 'hidden' || f.name === '_gotcha') return;
      var bad = !f.checkValidity() || (f.required && !f.value.trim());
      setError(f, bad);
      if (bad && !first) first = f;
    });
    if (first) { first.focus(); return; }
    var hp = form.querySelector('[name=_gotcha]'); if (hp && hp.value) return; // honeypot

    var suburb = form.querySelector('[name=suburb]').value.trim();
    form.querySelector('[name=_subject]').value = 'Website owner enquiry, ' + suburb;

    if (!form.getAttribute('action')) {
      status.textContent = 'Preview: the form service is not connected yet, so nothing was sent.';
      return;
    }
    status.textContent = 'Sending...';
    fetch(form.getAttribute('action'), { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error();
        form.reset();
        status.textContent = 'Thanks, your enquiry has come through. We’ll be in touch.';
      })
      .catch(function () {
        status.textContent = 'That didn’t send. Please try again, or email explore@savannahescapes.au.';
      });
  });
})();
