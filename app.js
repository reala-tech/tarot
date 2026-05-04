/* ── Auth (XOR-obfuscated; values defined in .env) ────────── */
const _K  = 'tarot-arcana-key';
const _CN = 'Ew4ECgZDDgA=';       // governor
const _CV = 'GVEcBBFUFgBQDw0J';   // m0nkeywr3nch

function _xorDecode(enc, key) {
  const raw = atob(enc);
  return raw.split('').map((c, i) =>
    String.fromCharCode(c.charCodeAt(0) ^ key.charCodeAt(i % key.length))
  ).join('');
}

function _getCookie(name) {
  const pair = document.cookie.split('; ').find(r => r.startsWith(name + '='));
  return pair ? pair.split('=')[1] : null;
}

function isAuthorized() {
  return _getCookie(_xorDecode(_CN, _K)) === _xorDecode(_CV, _K);
}

/* ── Roman numerals ───────────────────────────────────────── */
function toRoman(n) {
  if (n === 0) return '0';
  const v = [1000,900,500,400,100,90,50,40,10,9,5,4,1];
  const s = ['M','CM','D','CD','C','XC','L','XL','X','IX','V','IV','I'];
  let r = '';
  v.forEach((val, i) => { while (n >= val) { r += s[i]; n -= val; } });
  return r;
}

/* ── Card images ──────────────────────────────────────────── */
function getCardImages(cardId) {
  const [suit, number] = cardId.split('-');
  return [`img/${suit}/${number}.webp`];
}

/* ── Slideshow state ──────────────────────────────────────── */
let _slideImages = [];
let _slideIndex  = 0;   // index of the left-most visible card
const VISIBLE = 3;

function _slideshowInit(cardId) {
  _slideImages = getCardImages(cardId);
  _slideIndex  = 0;
  _slideshowRender();
}

function _slideshowRender() {
  const track    = document.getElementById('slideshow-track');
  const viewport = document.getElementById('slideshow-viewport');
  const prevBtn  = document.getElementById('slide-prev');
  const nextBtn  = document.getElementById('slide-next');

  track.innerHTML = '';

  /* Build all slides */
  _slideImages.forEach((src, i) => {
    const item = document.createElement('div');
    item.className = 'slide-item';

    const img = new Image();
    img.alt = 'Card image';
    img.onload = () => item.appendChild(img);
    img.onerror = () => {
      const ph = document.createElement('div');
      ph.className = 'img-placeholder';
      ph.textContent = 'Image not found';
      item.appendChild(ph);
    };
    img.src = src;

    track.appendChild(item);
  });

  /* Size: each item is (viewport - gaps) / VISIBLE wide */
  const itemW = (viewport.offsetWidth - (VISIBLE - 1) * 14) / VISIBLE;
  track.querySelectorAll('.slide-item').forEach(el => {
    el.style.width = itemW + 'px';
  });

  _slideshowTranslate(itemW);
  prevBtn.disabled = _slideIndex === 0;
  nextBtn.disabled = _slideIndex >= _slideImages.length - VISIBLE;
}

function _slideshowTranslate(itemW) {
  const track = document.getElementById('slideshow-track');
  const offset = _slideIndex * (itemW + 14);
  track.style.transform = `translateX(-${offset}px)`;
}

function _slideShift(delta) {
  const viewport = document.getElementById('slideshow-viewport');
  const itemW = (viewport.offsetWidth - (VISIBLE - 1) * 14) / VISIBLE;
  const max = Math.max(0, _slideImages.length - VISIBLE);
  _slideIndex = Math.min(max, Math.max(0, _slideIndex + delta));
  _slideshowTranslate(itemW);
  document.getElementById('slide-prev').disabled = _slideIndex === 0;
  document.getElementById('slide-next').disabled = _slideIndex >= max;
}

/* ── Sidebar ──────────────────────────────────────────────── */
function buildSidebar() {
  const nav = document.getElementById('card-nav');
  nav.innerHTML = '';

  function addHeader(label) {
    const h = document.createElement('div');
    h.className = 'nav-section-header';
    h.textContent = label;
    nav.appendChild(h);
  }

  function addItem(card) {
    const btn = document.createElement('button');
    btn.className = 'nav-item';
    btn.dataset.id = card.id;
    btn.title = card.name;

    const [suit, number] = card.id.split('-');
    const img = document.createElement('img');
    img.className = 'nav-item-img';
    img.alt = card.name;
    img.src = `img/${suit}/${number}.webp`;
    img.onerror = () => { img.style.display = 'none'; };
    btn.appendChild(img);

    const span = document.createElement('span');
    span.textContent = card.name;
    btn.appendChild(span);

    btn.addEventListener('click', () => selectCard(card.id));
    nav.appendChild(btn);
  }

  const major = TAROT_CARDS.filter(c => c.suit === 'major');
  const suits = ['wands', 'cups', 'swords', 'pentacles'];

  addHeader('Major Arcana');
  major.forEach(addItem);

  suits.forEach(suit => {
    addHeader(suit.charAt(0).toUpperCase() + suit.slice(1));
    TAROT_CARDS.filter(c => c.suit === suit).forEach(addItem);
  });
}

/* ── Card detail ──────────────────────────────────────────── */
let _currentCardId = null;

function selectCard(id) {
  _currentCardId = id;
  const card = TAROT_CARDS.find(c => c.id === id);
  if (!card) return;

  /* Sidebar highlight */
  document.querySelectorAll('.nav-item').forEach(b => {
    b.classList.toggle('active', b.dataset.id === id);
  });

  /* Scroll active item into view */
  const active = document.querySelector('.nav-item.active');
  if (active) active.scrollIntoView({ block: 'nearest' });

  /* Show/hide panels */
  document.getElementById('welcome').classList.add('hidden');
  document.getElementById('card-detail').classList.remove('hidden');

  /* Header */
  document.getElementById('detail-number').textContent =
    card.suit === 'major' ? toRoman(card.number) : card.number;
  document.getElementById('detail-name').textContent = card.name;
  document.getElementById('detail-suit').textContent =
    card.suit === 'major' ? 'Major Arcana' :
    card.suit.charAt(0).toUpperCase() + card.suit.slice(1);

  /* Slideshow */
  _slideshowInit(card.id);

  /* Owen's notes */
  const notes = dbGetNotes(card.id);
  const notesEl = document.getElementById('owens-notes');
  notesEl.textContent = notes;

  /* Clear note input & status */
  document.getElementById('note-input').value = '';
  document.getElementById('save-status').textContent = '';
  document.getElementById('save-status').className = 'save-status';

  /* Black Shadow */
  document.getElementById('black-shadow-text').textContent = card.meaning;

  /* Scroll main to top */
  document.querySelector('.main').scrollTop = 0;
}

/* ── Save note ────────────────────────────────────────────── */
function saveNote() {
  const status = document.getElementById('save-status');

  if (!isAuthorized()) {
    status.textContent = 'Not authorized. Set the governor cookie to save notes.';
    status.className = 'save-status err';
    _flashStatus(status);
    return;
  }

  const text = document.getElementById('note-input').value.trim();
  if (!text) {
    status.textContent = 'Nothing to save.';
    status.className = 'save-status err';
    _flashStatus(status);
    return;
  }

  const updated = dbAppendNote(_currentCardId, text);
  document.getElementById('owens-notes').textContent = updated;
  document.getElementById('note-input').value = '';
  status.textContent = 'Saved.';
  status.className = 'save-status ok';
  _flashStatus(status);
}

function _flashStatus(el) {
  clearTimeout(el._timer);
  el._timer = setTimeout(() => {
    el.textContent = '';
    el.className = 'save-status';
  }, 3000);
}

/* ── Search / filter ──────────────────────────────────────── */
function filterSidebar(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.nav-item').forEach(btn => {
    const match = btn.textContent.toLowerCase().includes(q);
    btn.style.display = match ? '' : 'none';
  });
  document.querySelectorAll('.nav-section-header').forEach(h => {
    const next = h.nextElementSibling;
    /* Hide header if all its items are hidden */
    let node = next;
    let anyVisible = false;
    while (node && !node.classList.contains('nav-section-header')) {
      if (node.style.display !== 'none') anyVisible = true;
      node = node.nextElementSibling;
    }
    h.style.display = anyVisible ? '' : 'none';
  });
}

/* ── Init ─────────────────────────────────────────────────── */
async function init() {
  await dbInit();
  buildSidebar();

  document.getElementById('slide-prev').addEventListener('click', () => _slideShift(-1));
  document.getElementById('slide-next').addEventListener('click', () => _slideShift(1));
  document.getElementById('btn-save').addEventListener('click', saveNote);
  document.getElementById('sidebar-search').addEventListener('input', e =>
    filterSidebar(e.target.value)
  );

  /* Auto-select first card */
  if (TAROT_CARDS.length) selectCard(TAROT_CARDS[0].id);
}

init();
