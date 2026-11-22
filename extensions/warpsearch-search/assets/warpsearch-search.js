// Storefront search widget. Plain JS, no dependencies, all dynamic text set via textContent (no HTML injection).
(function () {
  var PRE = '<mark>', POST = '</mark>';
  // Appends a highlight fragment (raw source text plus <mark>/</mark>) to el as text nodes and our own mark
  // elements. Outside a mark only <mark> opens one, inside only </mark> closes it; any other tag is plain text.
  function appendMarked(el, fragment) {
    var doc = el.ownerDocument, s = String(fragment == null ? '' : fragment), i = 0, inside = false;
    while (i <= s.length) {
      var tag = inside ? POST : PRE, j = s.indexOf(tag, i), piece = s.slice(i, j < 0 ? s.length : j);
      if (piece) {
        if (inside) { var m = doc.createElement('mark'); m.textContent = piece; el.appendChild(m); }
        else el.appendChild(doc.createTextNode(piece));
      }
      if (j < 0) break;
      inside = !inside; i = j + tag.length;
    }
    return el;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { appendMarked: appendMarked };
  if (typeof document === 'undefined') return;

  function init(root) {
    if (root.dataset.initialized) return;
    root.dataset.initialized = 'true';
    var endpoint = root.dataset.endpoint, size = root.dataset.size || '20', currency = root.dataset.currency || '';
    var highlight = root.dataset.highlight !== 'false';
    var input = root.querySelector('.wsx__input'), list = root.querySelector('.wsx__results');
    var status = root.querySelector('.wsx__status'), facetsEl = root.querySelector('.wsx__facets');
    var sort = root.querySelector('.wsx__sort'), more = root.querySelector('.wsx__more'), offset = 0;
    var selected = { vendor: [], product_type: [], tag: [], collection: [] };
    var facetParam = { vendor: 'vendor', product_type: 'product_type', tags: 'tag', collections: 'collection' };
    var timer, seq = 0, ctl;

    function params() {
      var p = new URLSearchParams({ q: input.value.trim(), size: size, from: String(offset), sort: sort ? sort.value : 'relevance' });
      if (!highlight) p.set('highlight', '0');
      Object.keys(selected).forEach(function (k) { selected[k].forEach(function (v) { p.append(k, v); }); });
      return p;
    }
    function money(v) {
      if (v == null) return '';
      var n = Number(v);
      try { return currency ? new Intl.NumberFormat(undefined, { style: 'currency', currency: currency }).format(n) : String(n); }
      catch (e) { return String(n); }
    }
    function safeUrl(value) {
      try { var u = new URL(value, location.href); return /^https?:$/.test(u.protocol) ? u.href : '#'; } catch (_) { return '#'; }
    }
    function render(res, append) {
      if (!append) list.textContent = '';
      status.textContent = res.products.length ? res.total + ' ' + (root.dataset.results || 'results') : root.dataset.noResults;
      res.products.forEach(function (p) {
        var li = document.createElement('li'); li.className = 'wsx__item' + (p.available ? '' : ' wsx__oos');
        var a = document.createElement('a'); a.href = safeUrl(p.url || '#');
        if (p.image) { var img = document.createElement('img'); img.src = safeUrl(p.image); img.alt = ''; img.loading = 'lazy'; a.appendChild(img); }
        var hl = (highlight && p.highlight) || {};
        var t = document.createElement('div'); t.className = 'wsx__title';
        if (hl.title) appendMarked(t, hl.title); else t.textContent = p.title || '';
        a.appendChild(t);
        if (hl.snippet) { var sn = document.createElement('div'); sn.className = 'wsx__snippet'; a.appendChild(appendMarked(sn, hl.snippet)); }
        var pr = document.createElement('div');
        pr.textContent = p.priceMin === p.priceMax ? money(p.priceMin) : money(p.priceMin) + ' - ' + money(p.priceMax);
        a.appendChild(pr); li.appendChild(a); list.appendChild(li);
      });
      offset += res.products.length;
      if (more) more.hidden = !res.products.length || offset >= res.total || offset > 950;
      facetsEl.textContent = '';
      Object.keys(facetParam).forEach(function (name) {
        (res.facets[name] || []).slice(0, 8).forEach(function (f) {
          var key = facetParam[name], on = selected[key].indexOf(f.value) >= 0;
          var b = document.createElement('button'); b.type = 'button'; b.className = 'wsx__facet';
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.textContent = f.value + ' (' + f.count + ')';
          b.addEventListener('click', function () {
            var i = selected[key].indexOf(f.value);
            if (i >= 0) selected[key].splice(i, 1); else selected[key].push(f.value);
            run();
          });
          facetsEl.appendChild(b);
        });
      });
    }
    function run(append) {
      append = append === true;
      if (!append) offset = 0;
      if (more) more.hidden = true;
      status.textContent = 'Searching…';
      var my = ++seq; if (ctl) ctl.abort(); ctl = new AbortController();
      fetch(endpoint + '?' + params().toString(), { signal: ctl.signal, headers: { accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (res) { if (my === seq) render(res, append); })
        .catch(function (e) { if (e.name !== 'AbortError' && my === seq) status.textContent = 'Search is temporarily unavailable. Please try again.'; });
    }
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 150); });
    if (sort) sort.addEventListener('change', function () { run(); });
    if (more) more.addEventListener('click', function () { run(true); });
    run();
  }
  document.querySelectorAll('[data-wsx]').forEach(init);
  document.addEventListener('shopify:section:load', function (event) { event.target.querySelectorAll('[data-wsx]').forEach(init); });
})();
