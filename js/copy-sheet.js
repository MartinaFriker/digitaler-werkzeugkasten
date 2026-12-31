// Copy sheet ("Kopiervorlage"): pick tiles, then print them with picture, name and QR code.
// Only for the first tab. Everything is read from its tiles in index.html, so a new tile needs no extra work here.
(() => {
  // QR codes always lead to the public address, also when the page is opened locally.
  const SITE = 'https://diklusion-werkzeugbox.ch/';
  const PER_PAGE = 8; // 2 columns x 4 rows on A4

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
      item.classList.add('no-link'); // nothing to make a QR code from
      continue;
    }
    const name = item.querySelector('strong').textContent;
    const version = item.querySelector('.version')?.textContent ?? '';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.autocomplete = 'off';
    box.setAttribute('aria-label', `${name} ${version}`.trim());
    const label = document.createElement('label');
    label.className = 'pick';
    label.append(box);
    item.append(label);
    picks.push({
      item, link, box, name, version,
      url: new URL(link.getAttribute('href'), SITE).href,
      picture: item.querySelector('img').getAttribute('src'),
    });
  }

  const chosen = () => picks.filter((pick) => pick.box.checked);

  function updateCount() {
    const n = chosen().length;
    count.textContent = n === 0 ? 'Kacheln antippen' : n === 1 ? '1 Kachel ausgewählt' : `${n} Kacheln ausgewählt`;
    create.disabled = n === 0;
  }

  function setPicking(on) {
    document.body.classList.toggle('picking', on);
    bar.hidden = !on;
    start.hidden = on;
    for (const pick of picks) pick.link.inert = on;
    updateCount();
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

  function showSheet(on) {
    if (on) buildPages();
    document.body.classList.toggle('sheet-open', on);
    sheet.hidden = !on;
    document.title = on ? 'Kopiervorlage Digitale Werkzeugbox' : pageTitle;
    window.scrollTo(0, 0);
  }

  start.querySelector('button').addEventListener('click', () => {
    setPicking(true);
    picks.find((pick) => !pick.item.hidden)?.box.focus({ preventScroll: true });
  });
  $('#panel-ueben .tiles').addEventListener('change', updateCount);
  // "Alle auswählen" follows the area filter; "Auswahl leeren" also clears tiles the filter hides.
  bar.querySelector('.all').addEventListener('click', () => {
    for (const pick of picks) if (!pick.item.hidden) pick.box.checked = true;
    updateCount();
  });
  bar.querySelector('.none').addEventListener('click', () => {
    for (const pick of picks) pick.box.checked = false;
    updateCount();
  });
  bar.querySelector('.cancel').addEventListener('click', () => {
    setPicking(false);
    start.querySelector('button').focus({ preventScroll: true });
  });

  // The sheet gets its own history entry, so the browser's back button returns to the selection.
  create.addEventListener('click', () => {
    history.pushState({ sheet: true }, '');
    showSheet(true);
  });
  sheet.querySelector('.back').addEventListener('click', () => history.back());
  sheet.querySelector('.print').addEventListener('click', () => window.print());
  window.addEventListener('popstate', (event) => {
    const on = Boolean(event.state?.sheet) && chosen().length > 0;
    if (on) setPicking(true);
    showSheet(on);
  });

  start.hidden = false;
})();
