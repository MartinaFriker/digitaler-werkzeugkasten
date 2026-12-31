// Copy sheet ("Kopiervorlage"): pick tiles, then print them with picture, name and QR code.
// The finished sheet opens in a new tab as this same page with /#vorlage=key,key,…
// The selection itself is kept in the history entry, so it survives a reload without storing anything.
// Only for the first tab. Everything is read from its tiles in index.html, so a new tile needs no extra work here.
(() => {
  // QR codes always lead to the public address, also when the page is opened locally.
  const SITE = 'https://diklusion-werkzeugbox.ch/';
  const PER_PAGE = 8; // 2 columns x 4 rows on A4
  const SHEET_HASH = '#vorlage=';

  const $ = (selector) => document.querySelector(selector);
  const start = $('.sheet-start');
  const bar = $('.pick-bar');
  const count = bar.querySelector('.count');
  const create = bar.querySelector('.create');
  const sheet = $('.sheet');
  const pages = sheet.querySelector('.pages');
  const pageTitle = document.title;

  // One invisible-until-needed checkbox per tile. The label covers the whole tile,
  // so in pick mode a click selects the tile instead of opening the app.
  const picks = [];
  for (const item of document.querySelectorAll('#panel-ueben .tiles > li')) {
    const link = item.querySelector('a.tile');
    if (!link) {
      continue; // nothing to make a QR code from
    }
    const name = item.querySelector('h2').textContent;
    const version = item.querySelector('.tile-name em')?.textContent ?? '';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.autocomplete = 'off';
    box.setAttribute('aria-label', `${name} ${version}`.trim());
    const label = document.createElement('label');
    label.className = 'pick';
    label.append(box);
    item.append(label);
    const url = new URL(link.getAttribute('href'), SITE).href;
    picks.push({
      item, link, box, name, version, url,
      key: url.replace(/\/$/, '').split('/').pop(), // e.g. "vocal-race"
      picture: item.querySelector('img').getAttribute('src'),
    });
  }

  const chosen = () => picks.filter((pick) => pick.box.checked);

  function updateCount() {
    const list = chosen();
    const n = list.length;
    const away = list.filter((pick) => pick.item.hidden).length;
    const sheets = Math.ceil(n / PER_PAGE);
    const parts = [n === 1 ? '1 Kachel ausgewählt' : `${n} Kacheln ausgewählt`];
    if (away) parts.push(`${away} davon ausgeblendet`);
    parts.push(sheets === 1 ? '1 Seite' : `${sheets} Seiten`);
    count.textContent = n === 0 ? 'Kacheln antippen' : parts.join(', ');
    create.disabled = n === 0;
  }

  // Remember the selection in this history entry.
  function remember() {
    const picking = document.body.classList.contains('picking');
    history.replaceState(picking ? { picked: chosen().map((pick) => pick.key) } : null, '');
  }

  function choose(keys) {
    for (const pick of picks) pick.box.checked = keys.includes(pick.key);
  }

  function setPicking(on) {
    document.body.classList.toggle('picking', on);
    bar.hidden = !on;
    start.hidden = on;
    for (const pick of picks) pick.link.inert = on;
    updateCount();
  }

  function stopPicking() {
    choose([]);
    setPicking(false);
    remember();
    start.querySelector('button').focus({ preventScroll: true });
  }

  function element(tag, className, text = '') {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  function picture(src, className, alt = '') {
    const node = element('img', className);
    node.src = src;
    node.alt = alt;
    return node;
  }

  function qrCode(url) {
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    const node = element('div', 'qr');
    // Margin of 4 modules: the quiet zone scanners need.
    node.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
    return node;
  }

  function card(pick) {
    const node = element('li', 'card');
    const name = element('strong', 'name', pick.name);
    if (pick.version) name.append(' ', element('span', 'version', pick.version));
    const address = pick.url.replace(/^https:\/\//, '').replace(/\/$/, '');
    node.append(name, picture(pick.picture, 'icon'), qrCode(pick.url), element('span', 'address', address));
    return node;
  }

  function buildPages() {
    const list = chosen();
    pages.replaceChildren();
    for (let i = 0; i < list.length; i += PER_PAGE) {
      const page = element('div', 'page');
      const cards = element('ul', 'cards');
      cards.append(...list.slice(i, i + PER_PAGE).map(card));
      page.append(picture('img/titelbild-werkzeugbox.webp', 'banner', pageTitle), cards);
      pages.append(page);
    }
  }

  // Show the sheet if the address asks for one, otherwise the normal page.
  function fromAddress() {
    const on = location.hash.startsWith(SHEET_HASH);
    if (on) {
      choose(decodeURIComponent(location.hash.slice(SHEET_HASH.length)).split(','));
      buildPages();
    }
    const open = on && chosen().length > 0;
    document.body.classList.toggle('sheet-open', open);
    sheet.hidden = !open;
    document.title = open ? 'Kopiervorlage Digitale Werkzeugbox' : pageTitle;
    if (open) {
      window.scrollTo(0, 0);
      sheet.querySelector('h2').focus();
    }
  }

  function changed() {
    updateCount();
    remember();
  }

  start.querySelector('button').addEventListener('click', () => {
    setPicking(true);
    remember();
    picks.find((pick) => !pick.item.hidden)?.box.focus();
  });
  $('#panel-ueben .tiles').addEventListener('change', changed);
  // Runs after the filter itself (script in index.html), so the count knows what is hidden now.
  $('.filter').addEventListener('click', updateCount);
  // "Alle auswählen" follows the area filter; "Auswahl leeren" also clears tiles the filter hides.
  bar.querySelector('.all').addEventListener('click', () => {
    for (const pick of picks) if (!pick.item.hidden) pick.box.checked = true;
    changed();
  });
  bar.querySelector('.none').addEventListener('click', () => {
    choose([]);
    changed();
  });
  bar.querySelector('.cancel').addEventListener('click', stopPicking);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !bar.hidden && bar.checkVisibility()) stopPicking();
  });

  create.addEventListener('click', () => {
    const address = SHEET_HASH + chosen().map((pick) => pick.key).join(',');
    // If the browser blocks the new tab, show the sheet in this one.
    if (!window.open(location.pathname + address, '_blank')) location.hash = address;
  });

  // The selection is still open in the first tab. If this tab cannot close itself
  // (sheet opened from a link), go to the selection here.
  sheet.querySelector('.back').addEventListener('click', () => {
    window.close();
    setTimeout(() => {
      history.replaceState(null, '', location.pathname);
      fromAddress();
      setPicking(true);
      remember();
      create.focus();
    }, 200);
  });
  sheet.querySelector('.print').addEventListener('click', () => window.print());
  window.addEventListener('hashchange', fromAddress);

  const before = history.state?.picked;
  if (before) {
    choose(before);
    setPicking(true);
  }
  start.hidden = Boolean(before);
  fromAddress();
})();
