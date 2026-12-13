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
    function label(r) { return r[0] + ' ' + r[1] + ' ' + r[2]; }
    function choose(i) { if (items[i]) { sub.value = items[i]; sub.dataset.picked = items[i]; setError(sub, false); } close(); }
    function render(q) {
      q = q.trim().toLowerCase().replace(/\s+/g, ' ');
      if (q.length < 2 || !data) { close(); return; }
      var pc = (q.match(/\b\d{3,4}\b/) || [''])[0], words = q.replace(/\b\d+\b/g, '').trim();
      var starts = [], within = [];
      for (var i = 0; i < data.length && starts.length < 12; i++) {
        var r = data[i], n = r[0].toLowerCase();
        if (pc && r[2].indexOf(pc) !== 0) continue;
        if (!words) { starts.push(label(r)); continue; }
        if (n.indexOf(words) === 0) starts.push(label(r));
        else if (within.length < 12 && n.indexOf(' ' + words) > 0) within.push(label(r));
      }
      items = starts.concat(within).slice(0, 12);
      list.innerHTML = '';
      items.forEach(function (text, i) {
        var li = document.createElement('li');
        li.id = 'f-suburb-opt-' + i; li.setAttribute('role', 'option'); li.textContent = text;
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
    sub.addEventListener('input', function () { delete sub.dataset.picked; load().then(function () { render(sub.value); }); });
    sub.addEventListener('keydown', function (e) {
      if (list.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); highlight(Math.min(active + 1, items.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(Math.max(active - 1, 0)); }
      else if (e.key === 'Enter') { e.preventDefault(); choose(active > -1 ? active : 0); }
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
      msg.textContent = on === 'pick' ? 'Choose your suburb from the list as you type' : (field.getAttribute('data-msg') || 'Fill in this field');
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
      if (!bad && f.id === 'f-suburb' && f.dataset.picked !== f.value) bad = 'pick';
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
        if (sub) delete sub.dataset.picked;
        status.textContent = 'Thanks, your enquiry has come through. We’ll be in touch.';
      })
      .catch(function () {
        status.textContent = 'That didn’t send. Please try again, or email explore@savannahescapes.au.';
      });
  });
})();
