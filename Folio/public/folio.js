/* Folio by Storitellah — renders CV data into the sheet. Shared by the viewer and the editor. */
(function (global) {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeHref = (h) => {
    h = String(h || '').trim();
    return /^(https?:|mailto:|tel:)/i.test(h) ? h : (h ? 'https://' + h.replace(/^\/+/, '') : '');
  };
  const isBlank = (it) => !['title', 'subtitle', 'text', 'date'].some((k) => String(it[k] || '').trim());

  function item(it) {
    const title = it.title ? `<h3 class="cv-title">${esc(it.title)}</h3>` : '';
    const date = it.date ? `<span class="cv-date">${esc(it.date)}</span>` : '';
    const sub = it.subtitle ? `<p class="cv-subtitle">${esc(it.subtitle)}</p>` : '';
    const text = it.text ? `<p class="cv-text">${esc(it.text)}</p>` : '';
    if (title) return `<div class="cv-item"><div class="cv-row">${title}${date}</div>${sub}${text}</div>`;
    // No title: put the date beside the first line of text.
    return `<div class="cv-item"><div class="cv-row">${text || sub}${date}</div>${text ? sub : ''}</div>`;
  }

  function section(s) {
    const items = (s.items || []).filter((it) => !isBlank(it));
    if (!items.length && !s.heading) return '';
    let body;
    if (s.layout === 'inline') {
      body = `<p class="cv-inline">${items.map((it) => `<span>${esc(it.text || it.title)}</span>`).join('')}</p>`;
    } else {
      body = items.map(item).join('');
    }
    const cls = s.layout === 'lines' ? ' cv-lines' : '';
    return `<section class="cv-section"><h2>${esc(s.heading)}</h2><div class="cv-items${cls}">${body}</div></section>`;
  }

  function render(cv, el, opts = {}) {
    const st = cv.settings || {};
    el.classList.add('cv');
    if (st.accent) el.style.setProperty('--accent', st.accent);
    const contacts = (cv.contacts || []).filter((c) => c.text).map((c) => {
      const href = safeHref(c.href);
      return `<li>${href ? `<a href="${esc(href)}" ${/^https?:/i.test(href) ? 'target="_blank" rel="noopener"' : ''}>${esc(c.text)}</a>` : esc(c.text)}</li>`;
    }).join('');
    const credit = st.credit !== false
      ? `<span class="cv-credit">Made with Folio by <a href="https://storitellah.com" target="_blank" rel="noopener">Storitellah</a> · storitellah.com</span>`
      : '';
    el.innerHTML = `
      <header class="cv-head">
        <div class="cv-label">${esc(cv.label || 'Curriculum Vitae')}</div>
        <div>
          <h1 class="cv-name">${esc(cv.name)}</h1>
          ${cv.tagline ? `<p class="cv-tagline">${esc(cv.tagline)}</p>` : ''}
          ${contacts ? `<ul class="cv-contacts">${contacts}</ul>` : ''}
        </div>
      </header>
      ${(cv.sections || []).map(section).join('')}
      <footer class="cv-foot"><span>${esc(cv.label || 'Curriculum Vitae')} | ${esc(cv.name)}</span>${credit}</footer>`;
    if (!opts.noTitle) document.title = `${cv.name} — ${cv.label || 'Curriculum Vitae'}`;
  }

  // Load the published CV: the cloud copy if there is one, otherwise the bundled cv.json.
  async function load() {
    try {
      const r = await fetch('/api/cv', { cache: 'no-store' });
      if (r.ok) return { cv: await r.json(), source: 'cloud' };
    } catch (_) { /* offline or no API */ }
    const r = await fetch('cv.json', { cache: 'no-cache' });
    return { cv: await r.json(), source: 'file' };
  }

  global.Folio = { render, load, esc };
})(window);
