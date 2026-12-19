/**
 * Kem Cho — Main UI Controller
 * Handles Daily Flashcards, Duolingo-style Practice Arena (Phrase Builder, Quick Quiz, Match Pairs),
 * Lessons Browser, and Notepad Importer.
 */

let state = loadState();
rollOverDayIfNeeded(state);

// Flashcard session state
let queue = [];
let sessionTotal = 0;
let sessionCompleted = 0;
let activeLessonFilter = null; // null = daily queue, string = specific lesson or '__starred__'
let isFlipped = false;
let currentShowEnglishFirst = false;

// Practice session state
let practiceMode = null; // 'builder' | 'quiz' | 'match'
let practiceItems = [];
let practiceIdx = 0;
let practiceCorrect = 0;
let builderSelected = [];
let builderTiles = [];
let matchSelectedLeft = null;
let matchSelectedRight = null;
let matchMatchedCount = 0;

// Lessons browser state
let selectedBrowseLesson = 'all';

// DOM helper
const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* =========================================================
 * HEADER & NAVIGATION
 * ========================================================= */

function updateHeaderStats() {
  $('streak-count').textContent = state.stats.streak;
  $('xp-count').textContent = state.stats.todayXp;
}

function switchTab(tabName) {
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));

  const target = $(`view-${tabName}`);
  if (target) target.classList.add('active');
  const btn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);
  if (btn) btn.classList.add('active');

  if (tabName === 'lessons') renderLessonsTab();
  if (tabName === 'practice') populatePracticeLessonSelect();
  if (tabName === 'import') {
    $('daily-goal-select').value = String(state.settings.dailyNewLimit);
  }
}

/* =========================================================
 * TAB 1: DAILY FLASHCARDS
 * ========================================================= */

function getDirectionLabel(dir) {
  if (dir === 'guj-en') return 'Gujarati → English';
  if (dir === 'en-guj') return 'English → Gujarati';
  return 'Mixed Sides';
}

function cycleDirection() {
  const order = ['guj-en', 'en-guj', 'mixed'];
  const next = order[(order.indexOf(state.settings.direction) + 1) % order.length];
  state.settings.direction = next;
  saveState(state);
  $('direction-label').textContent = getDirectionLabel(next);
  renderCurrentCard();
  showToast(`Mode: ${getDirectionLabel(next)}`);
}

function startFlashcardSession(lessonName = null, extraNew = 0) {
  activeLessonFilter = lessonName;
  if (lessonName === '__starred__') {
    queue = shuffle(state.cards.filter((c) => c.starred));
    $('deck-context-label').textContent = 'Starred Phrases';
    $('exit-lesson-btn').classList.remove('hidden');
  } else if (lessonName) {
    queue = state.cards.filter((c) => c.lesson === lessonName);
    $('deck-context-label').textContent = lessonName.split(':')[0];
    $('exit-lesson-btn').classList.remove('hidden');
  } else {
    queue = buildDailyQueue(state, extraNew);
    $('deck-context-label').textContent = "Today's Queue";
    $('exit-lesson-btn').classList.add('hidden');
  }

  sessionTotal = queue.length;
  sessionCompleted = 0;
  renderCurrentCard();
}

function renderCurrentCard() {
  updateHeaderStats();
  $('direction-label').textContent = getDirectionLabel(state.settings.direction);

  if (queue.length === 0) {
    $('flashcard-stage').classList.add('hidden');
    $('session-complete').classList.remove('hidden');

    const masteredCount = state.cards.filter((c) => getMasteryLevel(state.progress[c.id]) === 'mastered').length;
    $('complete-reviewed').textContent = state.stats.todayReviewed;
    $('complete-mastered').textContent = masteredCount;
    $('complete-streak').textContent = Math.max(1, state.stats.streak);

    const remainingUnseen = state.cards.filter((c) => !state.progress[c.id] || state.progress[c.id].reps === 0).length;
    const moreBtn = $('study-more-btn');
    if (activeLessonFilter) {
      moreBtn.textContent = 'Return to Daily Queue';
    } else if (remainingUnseen > 0) {
      moreBtn.textContent = `Learn ${Math.min(8, remainingUnseen)} More Phrases`;
    } else {
      moreBtn.textContent = 'Review Random 8 Phrases';
    }

    $('deck-progress-text').textContent = `${sessionCompleted} / ${Math.max(1, sessionTotal)}`;
    $('deck-progress-fill').style.width = '100%';
    return;
  }

  $('flashcard-stage').classList.remove('hidden');
  $('session-complete').classList.add('hidden');

  const card = queue[0];
  isFlipped = false;
  $('flashcard').classList.remove('is-flipped');
  $('reveal-btn').classList.remove('hidden');
  $('rating-grid').classList.add('hidden');

  // Decide front side
  if (state.settings.direction === 'guj-en') {
    currentShowEnglishFirst = false;
  } else if (state.settings.direction === 'en-guj') {
    currentShowEnglishFirst = true;
  } else {
    currentShowEnglishFirst = Math.random() < 0.5;
  }

  const shortLesson = card.lesson.includes(':') ? card.lesson.split(':')[0] : card.lesson;
  $('card-front-lesson').textContent = shortLesson;
  $('card-back-lesson').textContent = shortLesson;

  const starChar = card.starred ? '★' : '☆';
  $('card-star-btn').textContent = starChar;
  $('card-star-btn-back').textContent = starChar;
  $('card-star-btn').classList.toggle('starred', Boolean(card.starred));
  $('card-star-btn-back').classList.toggle('starred', Boolean(card.starred));

  if (!currentShowEnglishFirst) {
    // Gujarati front -> English back
    $('card-front-lang').textContent = 'GUJARATI';
    $('card-front-text').textContent = card.gujarati;
    $('card-front-pron').textContent = card.pronunciation || '';

    $('card-back-lang').textContent = 'ENGLISH';
    $('card-back-text').textContent = card.english;
    $('card-back-pron').textContent = '';
    $('card-recall-text').textContent = card.gujarati;
    $('card-recall-pron').textContent = card.pronunciation || '';
  } else {
    // English front -> Gujarati back
    $('card-front-lang').textContent = 'ENGLISH';
    $('card-front-text').textContent = card.english;
    $('card-front-pron').textContent = '';

    $('card-back-lang').textContent = 'GUJARATI';
    $('card-back-text').textContent = card.gujarati;
    $('card-back-pron').textContent = card.pronunciation || '';
    $('card-recall-text').textContent = card.english;
    $('card-recall-pron').textContent = '';
  }

  // Word-by-word breakdown on card back for multi-word phrases
  const breakdown = getWordBreakdown(card.gujarati);
  const breakdownEl = $('card-word-breakdown');
  if (breakdownEl) {
    const knownCount = breakdown.filter((b) => b.meaning).length;
    if (breakdown.length >= 2 && knownCount >= 2) {
      breakdownEl.innerHTML = breakdown.map((b) => `
        <span class="word-chip">
          <span class="word-chip-guj">${escapeHtml(b.word)}</span>
          ${b.meaning ? `<span class="word-chip-eng">${escapeHtml(b.meaning)}</span>` : ''}
        </span>
      `).join('');
    } else {
      breakdownEl.innerHTML = '';
    }
  }

  // Update interval labels
  const intervals = previewIntervals(state.progress[card.id]);
  $('int-1').textContent = intervals[1];
  $('int-2').textContent = intervals[2];
  $('int-3').textContent = intervals[3];
  $('int-4').textContent = intervals[4];

  const pct = sessionTotal > 0 ? Math.round((sessionCompleted / sessionTotal) * 100) : 0;
  $('deck-progress-text').textContent = `${sessionCompleted} / ${sessionTotal}`;
  $('deck-progress-fill').style.width = `${pct}%`;
}

function flipCard() {
  if (queue.length === 0) return;
  isFlipped = !isFlipped;
  $('flashcard').classList.toggle('is-flipped', isFlipped);
  if (isFlipped) {
    $('reveal-btn').classList.add('hidden');
    $('rating-grid').classList.remove('hidden');
  }
}

function rateCurrentCard(rating) {
  if (queue.length === 0) return;
  const card = queue.shift();
  applyRating(state, card.id, rating);

  if (rating === 1) {
    // Re-insert 2 cards later so user retries it in this session
    const insertAt = Math.min(2, queue.length);
    queue.splice(insertAt, 0, card);
  } else {
    sessionCompleted += 1;
  }

  renderCurrentCard();
}

function toggleStarOnCurrent(e) {
  e.stopPropagation();
  if (queue.length === 0) return;
  const card = queue[0];
  card.starred = !card.starred;
  saveState(state);
  const starChar = card.starred ? '★' : '☆';
  $('card-star-btn').textContent = starChar;
  $('card-star-btn-back').textContent = starChar;
  $('card-star-btn').classList.toggle('starred', card.starred);
  $('card-star-btn-back').classList.toggle('starred', card.starred);
  showToast(card.starred ? 'Added to favorites ★' : 'Removed from favorites');
}

/* =========================================================
 * TAB 2: DUOLINGO-STYLE PRACTICE ARENA
 * ========================================================= */

function getUniqueLessons() {
  const seen = new Set();
  const out = [];
  for (const c of state.cards) {
    if (!seen.has(c.lesson)) {
      seen.add(c.lesson);
      out.push(c.lesson);
    }
  }
  return out.sort((a, b) => {
    const ma = a.match(/^Lesson\s+(\d+)/i);
    const mb = b.match(/^Lesson\s+(\d+)/i);
    if (ma && mb) return Number(ma[1]) - Number(mb[1]);
    if (ma) return -1;
    if (mb) return 1;
    return a.localeCompare(b);
  });
}

function populatePracticeLessonSelect() {
  const sel = $('practice-lesson-select');
  const prev = sel.value || 'all';
  const lessons = getUniqueLessons();
  sel.innerHTML = `<option value="all">All Lessons (${state.cards.length})</option>` +
    lessons.map((l) => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join('');
  if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
}

function getPracticePool() {
  const filter = $('practice-lesson-select').value;
  if (filter === 'all') return [...state.cards];
  return state.cards.filter((c) => c.lesson === filter);
}

function startPractice(mode) {
  const pool = getPracticePool();
  if (pool.length < 4) {
    showToast('Need at least 4 phrases in this lesson to practice');
    return;
  }

  practiceMode = mode;
  practiceIdx = 0;
  practiceCorrect = 0;

  if (mode === 'blocks' || mode === 'builder') {
    // Prefer multi-word sentences without blanks (___)
    let sentences = pool.filter((c) => {
      const words = tokenizeGujarati(c.gujarati);
      return words.length >= 2 && !c.gujarati.includes('___');
    });
    if (sentences.length < 4) {
      sentences = state.cards.filter((c) => tokenizeGujarati(c.gujarati).length >= 2 && !c.gujarati.includes('___'));
    }
    practiceItems = shuffle(sentences).slice(0, 8);
  } else if (mode === 'quiz') {
    practiceItems = shuffle(pool).slice(0, 8);
  } else if (mode === 'match') {
    // 2 rounds of 5 pairs each (or 1 round if pool < 6)
    const shuffled = shuffle(pool);
    practiceItems = [shuffled.slice(0, 5)];
    if (shuffled.length >= 10) {
      practiceItems.push(shuffled.slice(5, 10));
    }
  }

  $('practice-menu').classList.add('hidden');
  $('practice-runner').classList.remove('hidden');
  $('practice-feedback').classList.add('hidden');
  renderPracticeStep();
}

function exitPractice() {
  practiceMode = null;
  $('practice-runner').classList.add('hidden');
  $('practice-menu').classList.remove('hidden');
}

function tokenizeGujarati(phrase) {
  return phrase
    .replace(/[?!.,]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function renderPracticeStep() {
  const total = practiceItems.length;
  $('practice-progress-fill').style.width = `${Math.round((practiceIdx / total) * 100)}%`;
  $('practice-score-label').textContent = `${practiceIdx}/${total}`;
  $('practice-feedback').classList.add('hidden');

  if (practiceIdx >= total) {
    renderPracticeSummary();
    return;
  }

  if (practiceMode === 'blocks') renderBlocksStep(practiceItems[practiceIdx]);
  if (practiceMode === 'builder') renderBuilderStep(practiceItems[practiceIdx]);
  if (practiceMode === 'quiz') renderQuizStep(practiceItems[practiceIdx]);
  if (practiceMode === 'match') renderMatchStep(practiceItems[practiceIdx]);
}

function renderPracticeSummary() {
  $('practice-progress-fill').style.width = '100%';
  $('practice-score-label').textContent = `${practiceItems.length}/${practiceItems.length}`;
  const xpEarned = practiceMode === 'match' ? 20 : practiceCorrect * 5 + 5;
  recordActivity(state, xpEarned, false, false);
  updateHeaderStats();

  const modeTitle = practiceMode === 'blocks'
    ? 'Building Blocks'
    : practiceMode === 'builder'
      ? 'Phrase Builder'
      : practiceMode === 'quiz'
        ? 'Quick Quiz'
        : 'Match Pairs';

  $('practice-body').innerHTML = `
    <div class="complete-card">
      <div class="complete-badge">Majama!</div>
      <h2 class="complete-title">Practice Complete</h2>
      <p class="complete-desc">You earned <strong>+${xpEarned} XP</strong> in ${modeTitle}.</p>
      <div class="complete-actions">
        <button type="button" class="primary-btn" id="practice-again-btn">Play Another Round</button>
        <button type="button" class="secondary-btn" id="practice-done-btn">Back to Practice Arena</button>
      </div>
    </div>
  `;
  $('practice-again-btn').addEventListener('click', () => startPractice(practiceMode));
  $('practice-done-btn').addEventListener('click', exitPractice);
}

/* --- Mode 0: Building Blocks (Word Isolation / Fill-in-the-Blank) --- */
function renderBlocksStep(card) {
  const words = tokenizeGujarati(card.gujarati);

  // Pick a meaningful building-block word to blank out (preferring words in WORD_GLOSSARY)
  const glossaryIndices = words
    .map((w, i) => ({ w, i }))
    .filter((x) => Boolean(WORD_GLOSSARY[x.w.toLowerCase()]));
  const picked = glossaryIndices.length > 0
    ? glossaryIndices[Math.floor(Math.random() * glossaryIndices.length)]
    : { w: words[Math.floor(Math.random() * words.length)], i: Math.floor(Math.random() * words.length) };

  const targetWord = picked.w;
  const blankIdx = picked.i;
  const targetMeta = WORD_GLOSSARY[targetWord.toLowerCase()] || null;

  // Build 3 smart distractors from all single words across the deck
  const allDeckWords = [...new Set(
    state.cards
      .flatMap((c) => tokenizeGujarati(c.gujarati))
      .filter((w) => w && w !== '___' && w.toLowerCase() !== targetWord.toLowerCase())
  )];
  const distractors = shuffle(allDeckWords).slice(0, 3);
  const options = shuffle([targetWord, ...distractors]);

  const sentenceHtml = words.map((w, i) =>
    i === blankIdx
      ? '<span class="blank-slot" id="block-blank-slot">_____</span>'
      : `<span>${escapeHtml(w)}</span>`
  ).join('');

  $('practice-body').innerHTML = `
    <div class="practice-card">
      <div class="prompt-kicker">Fill the missing building block</div>
      <h3 class="prompt-main">${escapeHtml(card.english)}</h3>
      <div class="blank-sentence">${sentenceHtml}</div>
      ${targetMeta ? `<button type="button" class="chip-btn" id="block-hint-btn" style="margin-bottom: 14px;">💡 Peek word meaning</button><div id="block-hint-text" class="block-hint-pill hidden">Missing block = "${escapeHtml(targetMeta.meaning)}"</div>` : ''}
      <div class="choice-list" id="block-choices">
        ${options.map((word) => {
          const meta = WORD_GLOSSARY[word.toLowerCase()];
          return `
            <button type="button" class="choice-btn" data-word="${escapeHtml(word)}">
              ${escapeHtml(word)}
              ${meta && meta.pron ? `<span class="choice-sub">${escapeHtml(meta.pron)}</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;

  const hintBtn = $('block-hint-btn');
  if (hintBtn) {
    hintBtn.addEventListener('click', () => {
      hintBtn.classList.add('hidden');
      $('block-hint-text').classList.remove('hidden');
    });
  }

  const btns = $('block-choices').querySelectorAll('.choice-btn');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      btns.forEach((b) => (b.disabled = true));
      const chosen = btn.dataset.word;
      const isRight = chosen.toLowerCase() === targetWord.toLowerCase();
      const slot = $('block-blank-slot');
      slot.textContent = targetWord;
      slot.classList.add(isRight ? 'filled-correct' : 'filled-wrong');

      if (isRight) {
        btn.classList.add('correct');
      } else {
        btn.classList.add('wrong');
        btns.forEach((b) => {
          if (b.dataset.word.toLowerCase() === targetWord.toLowerCase()) b.classList.add('correct');
        });
      }

      const breakdownStr = getWordBreakdown(card.gujarati)
        .filter((b) => b.meaning)
        .map((b) => `${b.word} (${b.meaning})`)
        .join('  •  ');

      showPracticeFeedback(
        isRight,
        isRight ? `Saras! "${targetWord}" fits right in.` : `The missing block is "${targetWord}":`,
        breakdownStr || `${card.gujarati}${card.pronunciation ? ' — ' + card.pronunciation : ''}`
      );
    });
  });
}

/* --- Mode A: Duolingo-style Phrase Builder --- */
function renderBuilderStep(card) {
  const targetWords = tokenizeGujarati(card.gujarati);

  // Pull 3 distractor words from other cards
  const allWords = state.cards
    .flatMap((c) => tokenizeGujarati(c.gujarati))
    .filter((w) => !targetWords.map((t) => t.toLowerCase()).includes(w.toLowerCase()));
  const uniqueDistractors = shuffle([...new Set(allWords)]).slice(0, 3);

  builderTiles = shuffle([...targetWords, ...uniqueDistractors]).map((word, idx) => ({
    id: idx,
    word,
    used: false
  }));
  builderSelected = [];

  $('practice-body').innerHTML = `
    <div class="practice-card">
      <div class="prompt-kicker">Build this in Gujarati</div>
      <h3 class="prompt-main">${escapeHtml(card.english)}</h3>

      <div id="builder-tray" class="answer-tray" aria-label="Your answer"></div>
      <div id="builder-bank" class="tile-bank" aria-label="Word bank"></div>

      <button type="button" class="primary-btn" id="builder-check-btn">Check Answer</button>
    </div>
  `;

  drawBuilderTiles();

  $('builder-check-btn').addEventListener('click', () => {
    if (builderSelected.length === 0) {
      showToast('Tap words to build the phrase first');
      return;
    }
    const attempt = builderSelected.map((t) => t.word).join(' ').toLowerCase();
    const expected = targetWords.join(' ').toLowerCase();
    const isRight = attempt === expected;

    $('builder-check-btn').disabled = true;
    showPracticeFeedback(
      isRight,
      isRight ? 'Saras! Spot on.' : 'Almost! Here is the phrase:',
      `${card.gujarati}${card.pronunciation ? '  •  ' + card.pronunciation : ''}`
    );
  });
}

function drawBuilderTiles() {
  const tray = $('builder-tray');
  const bank = $('builder-bank');
  if (!tray || !bank) return;

  tray.classList.toggle('has-items', builderSelected.length > 0);
  tray.innerHTML = builderSelected.length === 0
    ? '<span style="color: var(--text-soft); font-size: 0.84rem; padding: 8px 4px;">Tap words below in order...</span>'
    : builderSelected.map((t, pos) =>
        `<button type="button" class="word-tile in-tray" data-pos="${pos}">${escapeHtml(t.word)}</button>`
      ).join('');

  bank.innerHTML = builderTiles.map((t) =>
    `<button type="button" class="word-tile ${t.used ? 'used' : ''}" data-tid="${t.id}">${escapeHtml(t.word)}</button>`
  ).join('');

  tray.querySelectorAll('.word-tile').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pos = Number(btn.dataset.pos);
      const removed = builderSelected.splice(pos, 1)[0];
      const bankTile = builderTiles.find((x) => x.id === removed.id);
      if (bankTile) bankTile.used = false;
      drawBuilderTiles();
    });
  });

  bank.querySelectorAll('.word-tile').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tid = Number(btn.dataset.tid);
      const bankTile = builderTiles.find((x) => x.id === tid);
      if (!bankTile || bankTile.used) return;
      bankTile.used = true;
      builderSelected.push(bankTile);
      drawBuilderTiles();
    });
  });
}

/* --- Mode B: Quick Quiz --- */
function renderQuizStep(card) {
  const askGujarati = Math.random() < 0.5;
  const distractors = shuffle(
    state.cards.filter((c) => c.id !== card.id && c.english.toLowerCase() !== card.english.toLowerCase())
  ).slice(0, 3);
  const options = shuffle([card, ...distractors]);

  $('practice-body').innerHTML = `
    <div class="practice-card">
      <div class="prompt-kicker">${askGujarati ? 'What does this mean?' : 'How do you say this in Gujarati?'}</div>
      <h3 class="prompt-main">${escapeHtml(askGujarati ? card.gujarati : card.english)}</h3>
      ${askGujarati && card.pronunciation ? `<p class="card-pronunciation" style="margin: -8px 0 18px;">${escapeHtml(card.pronunciation)}</p>` : ''}
      <div class="choice-list" id="quiz-choices">
        ${options.map((opt) => `
          <button type="button" class="choice-btn" data-id="${escapeHtml(opt.id)}">
            ${escapeHtml(askGujarati ? opt.english : opt.gujarati)}
            ${!askGujarati && opt.pronunciation ? `<span class="choice-sub">${escapeHtml(opt.pronunciation)}</span>` : ''}
          </button>
        `).join('')}
      </div>
    </div>
  `;

  const btns = $('quiz-choices').querySelectorAll('.choice-btn');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      btns.forEach((b) => (b.disabled = true));
      const pickedId = btn.dataset.id;
      const isRight = pickedId === card.id;
      if (isRight) {
        btn.classList.add('correct');
      } else {
        btn.classList.add('wrong');
        btns.forEach((b) => {
          if (b.dataset.id === card.id) b.classList.add('correct');
        });
      }
      showPracticeFeedback(
        isRight,
        isRight ? 'Saras! Nice recall.' : 'Not quite — remember this one:',
        `${card.gujarati} — ${card.english}`
      );
    });
  });
}

/* --- Mode C: Match Pairs --- */
function renderMatchStep(roundCards) {
  matchSelectedLeft = null;
  matchSelectedRight = null;
  matchMatchedCount = 0;

  const leftItems = shuffle(roundCards);
  const rightItems = shuffle(roundCards);

  $('practice-body').innerHTML = `
    <div class="practice-card">
      <div class="prompt-kicker">Tap matching pairs</div>
      <div class="match-grid">
        <div class="match-col" id="match-left">
          ${leftItems.map((c) => `<button type="button" class="match-tile" data-side="left" data-id="${escapeHtml(c.id)}">${escapeHtml(c.gujarati)}</button>`).join('')}
        </div>
        <div class="match-col" id="match-right">
          ${rightItems.map((c) => `<button type="button" class="match-tile" data-side="right" data-id="${escapeHtml(c.id)}">${escapeHtml(c.english)}</button>`).join('')}
        </div>
      </div>
    </div>
  `;

  $('practice-body').querySelectorAll('.match-tile').forEach((btn) => {
    btn.addEventListener('click', () => handleMatchClick(btn, roundCards.length));
  });
}

function handleMatchClick(btn, totalPairs) {
  if (btn.classList.contains('matched')) return;
  const side = btn.dataset.side;

  if (side === 'left') {
    if (matchSelectedLeft) matchSelectedLeft.classList.remove('selected');
    matchSelectedLeft = btn;
    btn.classList.add('selected');
  } else {
    if (matchSelectedRight) matchSelectedRight.classList.remove('selected');
    matchSelectedRight = btn;
    btn.classList.add('selected');
  }

  if (matchSelectedLeft && matchSelectedRight) {
    const l = matchSelectedLeft;
    const r = matchSelectedRight;
    matchSelectedLeft = null;
    matchSelectedRight = null;

    if (l.dataset.id === r.dataset.id) {
      l.classList.remove('selected');
      r.classList.remove('selected');
      l.classList.add('matched');
      r.classList.add('matched');
      matchMatchedCount += 1;

      if (matchMatchedCount >= totalPairs) {
        practiceCorrect += 1;
        setTimeout(() => {
          practiceIdx += 1;
          renderPracticeStep();
        }, 420);
      }
    } else {
      l.classList.remove('selected');
      r.classList.remove('selected');
      l.classList.add('shake');
      r.classList.add('shake');
      setTimeout(() => {
        l.classList.remove('shake');
        r.classList.remove('shake');
      }, 340);
    }
  }
}

function showPracticeFeedback(isRight, title, detail) {
  if (isRight) practiceCorrect += 1;
  const banner = $('practice-feedback');
  banner.classList.remove('hidden', 'is-correct', 'is-wrong');
  banner.classList.add(isRight ? 'is-correct' : 'is-wrong');
  $('feedback-title').textContent = title;
  $('feedback-detail').textContent = detail;
}

/* =========================================================
 * TAB 3: LESSONS & PHRASE BROWSER
 * ========================================================= */

function renderLessonsTab() {
  const mastered = state.cards.filter((c) => getMasteryLevel(state.progress[c.id]) === 'mastered').length;
  $('total-cards-summary').textContent = `${state.cards.length} phrases across ${getUniqueLessons().length} lessons • ${mastered} mastered`;

  const pills = $('lesson-filter-pills');
  const lessons = getUniqueLessons();
  const starredCount = state.cards.filter((c) => c.starred).length;

  const pillDefs = [
    { key: 'all', label: 'All' },
    { key: '__starred__', label: `★ Favorites (${starredCount})` },
    ...lessons.map((l) => ({ key: l, label: l.includes(':') ? l.split(':')[0] : l }))
  ];

  pills.innerHTML = pillDefs.map((p) =>
    `<button type="button" class="filter-pill ${selectedBrowseLesson === p.key ? 'active' : ''}" data-key="${escapeHtml(p.key)}">${escapeHtml(p.label)}</button>`
  ).join('');

  pills.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedBrowseLesson = btn.dataset.key;
      renderLessonsTab();
    });
  });

  const query = $('lesson-search-input').value.trim().toLowerCase();
  const filtered = state.cards.filter((c) => {
    if (selectedBrowseLesson === '__starred__' && !c.starred) return false;
    if (selectedBrowseLesson !== 'all' && selectedBrowseLesson !== '__starred__' && c.lesson !== selectedBrowseLesson) return false;
    if (query) {
      return (
        c.gujarati.toLowerCase().includes(query) ||
        c.english.toLowerCase().includes(query) ||
        (c.pronunciation || '').toLowerCase().includes(query)
      );
    }
    return true;
  });

  // Show Study Deck banner when filtering by a specific lesson or favorites
  const banner = $('lesson-study-banner');
  if (selectedBrowseLesson !== 'all' && filtered.length > 0) {
    banner.classList.remove('hidden');
    $('selected-lesson-title').textContent = selectedBrowseLesson === '__starred__' ? 'Starred Favorites' : selectedBrowseLesson;
    $('selected-lesson-count').textContent = `${filtered.length} phrase${filtered.length === 1 ? '' : 's'}`;
  } else {
    banner.classList.add('hidden');
  }

  const list = $('phrase-list');
  if (filtered.length === 0) {
    list.innerHTML = '<div class="panel" style="text-align:center;color:var(--text-muted);">No matching phrases found.</div>';
    return;
  }

  list.innerHTML = filtered.map((c) => {
    const level = getMasteryLevel(state.progress[c.id]);
    const badgeLabel = level === 'mastered' ? 'Mastered' : level === 'learning' ? 'Learning' : 'New';
    return `
      <div class="phrase-item">
        <div>
          <div class="phrase-guj">${escapeHtml(c.gujarati)}</div>
          ${c.pronunciation ? `<div class="phrase-pron">${escapeHtml(c.pronunciation)}</div>` : ''}
          <div class="phrase-eng">${escapeHtml(c.english)}</div>
          <div class="phrase-meta">
            <span class="mastery-dot mastery-${level}">${badgeLabel}</span>
            <span style="font-size:0.72rem;color:var(--text-soft);">${escapeHtml(c.lesson.split(':')[0])}</span>
          </div>
        </div>
        <div class="phrase-actions">
          <button type="button" class="star-btn ${c.starred ? 'starred' : ''}" data-star-id="${escapeHtml(c.id)}" aria-label="Favorite">${c.starred ? '★' : '☆'}</button>
        </div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-star-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = state.cards.find((x) => x.id === btn.dataset.starId);
      if (!card) return;
      card.starred = !card.starred;
      saveState(state);
      renderLessonsTab();
    });
  });
}

/* =========================================================
 * TAB 4: NOTEPAD IMPORTER & SETTINGS
 * ========================================================= */

function previewNotepadImport() {
  const raw = $('notepad-input').value.trim();
  const preview = $('import-preview');
  if (!raw) {
    preview.classList.add('hidden');
    return { parsed: [], fresh: [] };
  }
  const parsed = parseNotepadText(raw);
  const existingKeys = new Set(state.cards.map((c) => normalizeKey(c.gujarati)));
  const seenNew = new Set();
  const fresh = [];

  for (const item of parsed) {
    const k = normalizeKey(item.gujarati);
    if (!existingKeys.has(k) && !seenNew.has(k)) {
      seenNew.add(k);
      fresh.push(item);
    }
  }

  preview.classList.remove('hidden');
  preview.textContent = `Detected ${parsed.length} phrase${parsed.length === 1 ? '' : 's'} — ${fresh.length} new, ${parsed.length - fresh.length} already in your deck.`;
  return { parsed, fresh };
}

function runNotepadImport() {
  const { fresh } = previewNotepadImport();
  if (fresh.length === 0) {
    showToast('No new phrases found to add');
    return;
  }
  state.cards.push(...fresh);
  saveState(state);
  $('notepad-input').value = '';
  $('import-preview').classList.add('hidden');
  showToast(`Added ${fresh.length} new phrase${fresh.length === 1 ? '' : 's'}!`);
  if (queue.length === 0 && !activeLessonFilter) {
    startFlashcardSession(null);
  }
}

/* =========================================================
 * WIRE UP EVENTS & PWA SERVICE WORKER
 * ========================================================= */

function init() {
  // Bottom Nav
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Flashcard interactions
  $('card-scene').addEventListener('click', flipCard);
  $('card-scene').addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      flipCard();
    }
  });
  $('reveal-btn').addEventListener('click', flipCard);
  $('card-star-btn').addEventListener('click', toggleStarOnCurrent);
  $('card-star-btn-back').addEventListener('click', toggleStarOnCurrent);
  $('direction-toggle-btn').addEventListener('click', cycleDirection);
  $('exit-lesson-btn').addEventListener('click', () => startFlashcardSession(null));

  document.querySelectorAll('.rate-btn').forEach((btn) => {
    btn.addEventListener('click', () => rateCurrentCard(Number(btn.dataset.rating)));
  });

  $('study-more-btn').addEventListener('click', () => {
    if (activeLessonFilter) {
      startFlashcardSession(null);
      return;
    }
    const nextQueue = buildDailyQueue(state, 8);
    if (nextQueue.length > 0) {
      queue = nextQueue;
    } else {
      queue = shuffle(state.cards).slice(0, 8);
    }
    sessionTotal = queue.length;
    sessionCompleted = 0;
    renderCurrentCard();
  });

  $('jump-practice-btn').addEventListener('click', () => {
    switchTab('practice');
    startPractice('blocks');
  });

  // Practice Arena
  document.querySelectorAll('.mode-card').forEach((card) => {
    card.addEventListener('click', () => startPractice(card.dataset.mode));
  });
  $('exit-practice-btn').addEventListener('click', exitPractice);
  $('practice-next-btn').addEventListener('click', () => {
    practiceIdx += 1;
    renderPracticeStep();
  });

  // Lessons
  $('lesson-search-input').addEventListener('input', renderLessonsTab);
  $('study-selected-lesson-btn').addEventListener('click', () => {
    startFlashcardSession(selectedBrowseLesson);
    switchTab('today');
  });

  // Importer & Settings
  $('notepad-input').addEventListener('input', previewNotepadImport);
  $('import-notepad-btn').addEventListener('click', runNotepadImport);

  $('single-add-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const gujarati = $('add-gujarati').value.trim();
    const pronunciation = $('add-pron').value.trim();
    const english = $('add-english').value.trim();
    const lesson = $('add-lesson').value.trim() || 'Custom Notes';
    if (!gujarati || !english) return;

    state.cards.unshift({
      id: 'custom-' + Date.now().toString(36),
      gujarati,
      pronunciation,
      english,
      lesson,
      starred: false
    });
    saveState(state);
    e.target.reset();
    showToast(`Added "${gujarati}" to ${lesson}`);
  });

  $('daily-goal-select').addEventListener('change', (e) => {
    state.settings.dailyNewLimit = Number(e.target.value);
    saveState(state);
    showToast(`Daily goal set to ${state.settings.dailyNewLimit} new cards`);
  });

  $('export-backup-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kem-cho-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup downloaded');
  });

  $('reset-progress-btn').addEventListener('click', () => {
    if (!confirm('Reset your review progress and streak? Your imported phrases will stay.')) return;
    state.progress = {};
    state.stats = {
      streak: 0,
      lastStudyDate: null,
      todayDate: todayKey(),
      todayXp: 0,
      todayReviewed: 0,
      todayNewStudied: 0
    };
    saveState(state);
    startFlashcardSession(null);
    showToast('Progress reset');
  });

  // Wire up Google Sign-In & Cloud Sync (loaded as ES module in cloud.js)
  setupCloudSync();

  // Register offline Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Boot first session
  populatePracticeLessonSelect();
  startFlashcardSession(null);
}

let cloudSyncedUid = null;

function renderAuthUI({ user, status }) {
  const headerBtn = $('header-auth-btn');
  const outBox = $('auth-signed-out');
  const inBox = $('auth-signed-in');
  const badge = $('sync-status-badge');

  if (user) {
    outBox.classList.add('hidden');
    inBox.classList.remove('hidden');
    $('account-name').textContent = user.displayName || 'Google Account';
    $('account-email').textContent = user.email || '';

    const avatar = $('account-avatar');
    if (user.photoURL) {
      avatar.src = user.photoURL;
      avatar.alt = user.displayName || 'Profile photo';
      headerBtn.innerHTML = `<img src="${escapeHtml(user.photoURL)}" alt="Account" />`;
      headerBtn.classList.add('is-signed-in');
    } else {
      const initial = (user.displayName || user.email || 'U')[0].toUpperCase();
      avatar.removeAttribute('src');
      headerBtn.textContent = initial;
      headerBtn.classList.remove('is-signed-in');
    }

    badge.classList.remove('is-syncing', 'is-error');
    if (status === 'syncing') {
      badge.textContent = 'Syncing...';
      badge.classList.add('is-syncing');
    } else if (status === 'error') {
      badge.textContent = 'Offline';
      badge.classList.add('is-error');
    } else {
      badge.textContent = 'Synced';
    }
  } else {
    outBox.classList.remove('hidden');
    inBox.classList.add('hidden');
    headerBtn.textContent = 'Sign in';
    headerBtn.classList.remove('is-signed-in');
  }
}

async function handleGoogleSignInClick() {
  if (!window.KemChoCloud) {
    showToast('Cloud sync is still loading — try again in a second');
    return;
  }
  const res = await window.KemChoCloud.signInWithGoogle();
  if (res.ok) {
    showToast(`Signed in as ${res.user.displayName || res.user.email}`);
  } else if (!res.cancelled) {
    showToast(res.error || 'Could not sign in');
  }
}

function setupCloudSync() {
  $('header-auth-btn').addEventListener('click', () => {
    if (window.KemChoCloud && window.KemChoCloud.getUser()) {
      switchTab('import');
    } else {
      handleGoogleSignInClick();
    }
  });

  $('google-signin-btn').addEventListener('click', handleGoogleSignInClick);

  $('sync-now-btn').addEventListener('click', async () => {
    if (!window.KemChoCloud || !window.KemChoCloud.getUser()) return;
    const merged = await window.KemChoCloud.pullAndMerge(state);
    if (merged) {
      state = merged;
      saveState(state, true);
      updateHeaderStats();
      populatePracticeLessonSelect();
      if (!activeLessonFilter) startFlashcardSession(null);
      showToast('Synced with cloud ✓');
    }
  });

  $('google-signout-btn').addEventListener('click', async () => {
    if (!window.KemChoCloud) return;
    cloudSyncedUid = null;
    await window.KemChoCloud.signOutUser();
    showToast('Signed out (local progress kept)');
  });

  // Wait briefly if ES module cloud.js is still finishing evaluation
  const attachCloud = () => {
    if (!window.KemChoCloud) return false;
    window.KemChoCloud.onStatusChange(async (info) => {
      renderAuthUI(info);
      if (info.user && cloudSyncedUid !== info.user.uid) {
        cloudSyncedUid = info.user.uid;
        const merged = await window.KemChoCloud.pullAndMerge(state);
        if (merged) {
          state = merged;
          saveState(state, true);
          updateHeaderStats();
          populatePracticeLessonSelect();
          if (!activeLessonFilter) startFlashcardSession(null);
        }
      }
      if (!info.user) {
        cloudSyncedUid = null;
      }
    });
    return true;
  };

  if (!attachCloud()) {
    const interval = setInterval(() => {
      if (attachCloud()) clearInterval(interval);
    }, 150);
    setTimeout(() => clearInterval(interval), 8000);
  }
}

init();
