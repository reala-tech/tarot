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

/* ── Random card ──────────────────────────────────────────── */
function selectRandomCard() {
  if (!TAROT_CARDS.length) return;

  /* Never land on the card already showing (unless it's the only one) */
  const pool = TAROT_CARDS.filter(c => c.id !== _currentCardId);
  const cards = pool.length ? pool : TAROT_CARDS;
  const card = cards[Math.floor(Math.random() * cards.length)];

  /* Clear any active filter so the picked card is visible in the sidebar */
  const search = document.getElementById('sidebar-search');
  if (search.value) {
    search.value = '';
    filterSidebar('');
  }

  selectCard(card.id);
}

/* ── Save note ────────────────────────────────────────────── */
function saveNote() {
  const status = document.getElementById('save-status');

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
  document.getElementById('btn-random').addEventListener('click', selectRandomCard);
  document.getElementById('sidebar-search').addEventListener('input', e =>
    filterSidebar(e.target.value)
  );
  document.getElementById('btn-reading').addEventListener('click', openReading);
  document.getElementById('modal-close').addEventListener('click', closeReading);
  document.getElementById('modal-dialog').addEventListener('click', e => {
    e.stopPropagation();
  });
  document.getElementById('reading-modal').addEventListener('click', e => {
    if (e.target.id === 'reading-modal') closeReading();
  });
  document.getElementById('btn-new-reading').addEventListener('click', startNewReading);
  document.getElementById('btn-save-reading-note').addEventListener('click', saveReadingNote);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.getElementById('reading-modal').classList.contains('hidden')) {
      closeReading();
    }
  });

  _setupReadingCardClick();

  /* Auto-select first card */
  if (TAROT_CARDS.length) selectCard(TAROT_CARDS[0].id);
}

init();

/* ── 3-Card Reading ─────────────────────────────────────────────────────────────────────────────────────── */
let _readingActive = false;
let _currentReading = null;
let _readingNotes = [];

function drawThreeCards() {
  const pool = [...TAROT_CARDS];
  const cards = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    cards.push(pool.splice(idx, 1)[0]);
  }
  return cards;
}

function buildReadingCard(card, position, index) {
  const [suit, number] = card.id.split('-');
  const cardImgSrc = 'img/' + suit + '/' + number + '.webp';
  const suitLabel = card.suit === 'major' ? 'Major Arcana' :
    suit.charAt(0).toUpperCase() + suit.slice(1);
  const roman = card.suit === 'major' ? toRoman(card.number) : card.number;

  const el = document.createElement('div');
  el.className = 'flip-card';
  el.dataset.cardId = card.id;
  el.dataset.position = position;
  el.dataset.index = index;
  el.style.opacity = '0';
  el.style.pointerEvents = 'none';
  el.innerHTML =
    '<div class="card-label">' + position + '</div>' +
    '<div class="flip-card-inner">' +
      '<div class="flip-card-face flip-card-face-front">' +
        '<img src="img/back.webp" alt="Card back">' +
      '</div>' +
      '<div class="flip-card-face flip-card-face-back">' +
        '<img src="' + cardImgSrc + '" alt="' + card.name + '">' +
        '<div class="card-face-name">' + card.name + '</div>' +
        '<div class="card-face-suit">' + roman + ' of ' + suitLabel + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="card-info">' +
      '<div class="info-name">' + card.name + '</div>' +
      '<div class="info-suit">' + roman + ' of ' + suitLabel + '</div>' +
    '</div>';
  return el;
}

function openReading() {
  if (_readingActive) return;
  const modal = document.getElementById('reading-modal');
  const btn = document.getElementById('btn-reading');
  btn.disabled = true;
  _readingActive = true;
  modal.classList.remove('hidden');
  modal.style.opacity = '1';

  if (_currentReading) {
    renderReading(_currentReading);
  } else {
    renderNewReading();
  }
}

function renderNewReading() {
  const modal = document.getElementById('reading-modal');
  const container = document.getElementById('reading-cards');
  const summary = document.getElementById('reading-summary');
  const title = document.getElementById('modal-title');
  const date = document.getElementById('modal-date');

  title.textContent = 'Three-Card Reading';
  date.textContent = '';
  summary.classList.add('hidden');
  container.innerHTML = '';

  const cards = drawThreeCards();
  const positions = ['Past', 'Present', 'Future'];
  const flipCards = [];

  cards.forEach(function(card, i) {
    const cardEl = buildReadingCard(card, positions[i], i);
    container.appendChild(cardEl);
    flipCards.push({ el: cardEl, card: card, position: positions[i] });
  });

  _currentReading = { cards: cards };
  _startFlipSequence(flipCards);
}

function renderReading(reading) {
  const container = document.getElementById('reading-cards');
  const summary = document.getElementById('reading-summary');
  const title = document.getElementById('modal-title');
  const date = document.getElementById('modal-date');

  const d = new Date(reading.created);
  title.textContent = 'Three-Card Reading';
  date.textContent = d.toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });
  container.innerHTML = '';

  const positions = ['Past', 'Present', 'Future'];
  const flipCards = [];

  reading.cards.forEach(function(card, i) {
    const cardEl = buildReadingCard(card, positions[i], i);
    container.appendChild(cardEl);
    flipCards.push({ el: cardEl, card: card, position: positions[i] });
  });

  _currentReading = reading;
  _startFlipSequence(flipCards, true);
}

function _startFlipSequence(flipCards, isExisting) {
  const summary = document.getElementById('reading-summary');
  const notesList = document.getElementById('reading-notes-list');

  for (let i = 0; i < flipCards.length; i++) {
    (function(item, idx) {
      setTimeout(function() {
        item.el.style.opacity = '1';
        item.el.style.pointerEvents = '';
        setTimeout(function() {
          item.el.classList.add('flipped');
          if (idx === flipCards.length - 1) {
            setTimeout(function() {
              if (isExisting && _currentReading) {
                _renderReadingNotes(_currentReading);
                summary.classList.remove('hidden');
              }
              _readingActive = false;
            }, 300);
          }
        }, 150);
      }, 200 + idx * 500);
    })(flipCards[i], i);
  }
}

function _renderReadingNotes(reading) {
  _readingNotes = dbGetReadingNotes(reading.id);
  const list = document.getElementById('reading-notes-list');
  list.innerHTML = '';
  _readingNotes.forEach(function(note) {
    const div = document.createElement('div');
    div.className = 'reading-note-entry';
    div.textContent = note;
    list.appendChild(div);
  });
  if (!list.children.length) {
    const p = document.createElement('p');
    p.className = 'no-notes';
    p.textContent = 'No notes yet.';
    list.appendChild(p);
  }
}

function closeReading() {
  const modal = document.getElementById('reading-modal');
  const btn = document.getElementById('btn-reading');
  if (modal.classList.contains('hidden')) return;
  if (_currentReading && _currentReading.cards && _currentReading.cards.length) {
    const notes = [];
    document.querySelectorAll('#reading-notes-list .reading-note-entry').forEach(function(el) {
      notes.push(el.textContent);
    });
    dbSaveReading(_currentReading.cards, notes);
    _currentReading = null;
    _readingNotes = [];
  }
  modal.style.opacity = '0';
  setTimeout(function() {
    modal.classList.add('hidden');
    modal.style.opacity = '';
    btn.disabled = false;
  }, 200);
}

function startNewReading() {
  if (_readingActive) return;
  const modal = document.getElementById('reading-modal');
  const container = document.getElementById('reading-cards');
  const summary = document.getElementById('reading-summary');
  const title = document.getElementById('modal-title');
  const date = document.getElementById('modal-date');
  const noteInput = document.getElementById('reading-note-input');

  if (_currentReading) {
    const notes = [];
    document.querySelectorAll('#reading-notes-list .reading-note-entry').forEach(function(el) {
      notes.push(el.textContent);
    });
    if (_currentReading.id) {
      dbAppendReadingNote(_currentReading.id, '');
    }
  }

  _currentReading = null;
  title.textContent = 'Three-Card Reading';
  date.textContent = '';
  summary.classList.add('hidden');
  noteInput.value = '';

  renderNewReading();
}

function _flashReadingStatus(el) {
  clearTimeout(el._timer);
  el._timer = setTimeout(function() {
    el.textContent = '';
    el.className = 'save-status';
  }, 3000);
}

function saveReadingNote() {
  const status = document.getElementById('reading-save-status');
  const text = document.getElementById('reading-note-input').value.trim();
  if (!text) {
    status.textContent = 'Nothing to save.';
    status.className = 'save-status err';
    _flashReadingStatus(status);
    return;
  }
  if (!_currentReading || !_currentReading.id) {
    status.textContent = 'Complete this reading first.';
    status.className = 'save-status err';
    _flashReadingStatus(status);
    return;
  }
  const entry = dbAppendReadingNote(_currentReading.id, text);
  const list = document.getElementById('reading-notes-list');
  const existingEmpty = list.querySelector('.no-notes');
  if (existingEmpty) existingEmpty.remove();
  const div = document.createElement('div');
  div.className = 'reading-note-entry';
  div.textContent = entry;
  list.appendChild(div);
  document.getElementById('reading-note-input').value = '';
  status.textContent = 'Saved.';
  status.className = 'save-status ok';
  _flashReadingStatus(status);
}

function _setupReadingCardClick() {
  const modal = document.getElementById('reading-modal');
  modal.addEventListener('click', function(e) {
    if (_readingActive) return;
    const cardEl = e.target.closest('.flip-card');
    if (!cardEl || cardEl.classList.contains('no-detail')) return;
    const cardId = cardEl.dataset.cardId;
    if (cardId) {
      _currentReading = null;
      closeReading();
      selectCard(cardId);
    }
  });
}
