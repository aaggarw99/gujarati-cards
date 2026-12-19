/**
 * Local-first Spaced Repetition (SM-2 inspired) & state store.
 */

const STORAGE_KEY = 'kemcho_gujarati_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function defaultProgress() {
  return {
    reps: 0,
    intervalDays: 0,
    ease: 2.5,
    dueAt: 0,
    lapses: 0
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.cards)) {
        return {
          cards: parsed.cards,
          progress: parsed.progress || {},
          settings: {
            dailyNewLimit: 8,
            direction: 'guj-en', // 'guj-en' | 'en-guj' | 'mixed'
            ...(parsed.settings || {})
          },
          stats: {
            streak: 0,
            lastStudyDate: null,
            todayDate: todayKey(),
            todayXp: 0,
            todayReviewed: 0,
            todayNewStudied: 0,
            ...(parsed.stats || {})
          }
        };
      }
    }
  } catch (err) {
    console.warn('Could not load saved state, using defaults', err);
  }

  return {
    cards: INITIAL_CARDS.map((c) => ({ ...c, starred: Boolean(c.starred) })),
    progress: {},
    settings: {
      dailyNewLimit: 8,
      direction: 'guj-en'
    },
    stats: {
      streak: 0,
      lastStudyDate: null,
      todayDate: todayKey(),
      todayXp: 0,
      todayReviewed: 0,
      todayNewStudied: 0
    }
  };
}

function saveState(state, skipCloud = false) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not persist state', err);
  }
  if (!skipCloud && window.KemChoCloud && window.KemChoCloud.getUser()) {
    window.KemChoCloud.schedulePush(state);
  }
}

function rollOverDayIfNeeded(state) {
  const today = todayKey();
  if (state.stats.todayDate !== today) {
    // Check if streak broke (missed more than 1 day)
    if (state.stats.lastStudyDate) {
      const last = new Date(state.stats.lastStudyDate + 'T00:00:00');
      const now = new Date(today + 'T00:00:00');
      const diffDays = Math.round((now - last) / DAY_MS);
      if (diffDays > 1) {
        state.stats.streak = 0;
      }
    }
    state.stats.todayDate = today;
    state.stats.todayXp = 0;
    state.stats.todayReviewed = 0;
    state.stats.todayNewStudied = 0;
    saveState(state);
  }
}

function recordActivity(state, xpGain, isReview = false, wasNew = false) {
  rollOverDayIfNeeded(state);
  const today = todayKey();

  if (state.stats.lastStudyDate !== today) {
    if (state.stats.lastStudyDate) {
      const last = new Date(state.stats.lastStudyDate + 'T00:00:00');
      const now = new Date(today + 'T00:00:00');
      const diffDays = Math.round((now - last) / DAY_MS);
      state.stats.streak = diffDays === 1 ? state.stats.streak + 1 : 1;
    } else {
      state.stats.streak = 1;
    }
    state.stats.lastStudyDate = today;
  }

  state.stats.todayXp += xpGain;
  if (isReview) state.stats.todayReviewed += 1;
  if (wasNew) state.stats.todayNewStudied += 1;
  saveState(state);
}

/**
 * Compute next SRS interval given rating:
 * 1 = Again, 2 = Hard, 3 = Good, 4 = Easy
 */
function previewIntervals(prog) {
  const p = prog || defaultProgress();
  if (p.reps === 0) {
    return { 1: 'Now', 2: '12h', 3: '1d', 4: '4d' };
  }
  const hard = Math.max(1, Math.round(p.intervalDays * 1.2));
  const good = Math.max(1, Math.round((p.intervalDays || 1) * p.ease));
  const easy = Math.max(good + 1, Math.round(good * 1.35));
  return {
    1: 'Now',
    2: formatDays(hard),
    3: formatDays(good),
    4: formatDays(easy)
  };
}

function formatDays(days) {
  if (days < 1) return '12h';
  if (days < 30) return `${days}d`;
  return `${Math.round(days / 30)}mo`;
}

function applyRating(state, cardId, rating) {
  const prev = state.progress[cardId] ? { ...state.progress[cardId] } : defaultProgress();
  const wasNew = prev.reps === 0;
  const now = Date.now();

  if (rating === 1) {
    prev.reps = 0;
    prev.intervalDays = 0;
    prev.ease = Math.max(1.3, prev.ease - 0.2);
    prev.lapses += 1;
    prev.dueAt = now + 5 * 60 * 1000;
  } else if (rating === 2) {
    prev.intervalDays = prev.reps === 0 ? 0.5 : Math.max(1, Math.round(prev.intervalDays * 1.2));
    prev.reps += 1;
    prev.ease = Math.max(1.3, prev.ease - 0.12);
    prev.dueAt = now + prev.intervalDays * DAY_MS;
  } else if (rating === 3) {
    prev.intervalDays = prev.reps === 0 ? 1 : prev.reps === 1 ? 3 : Math.max(1, Math.round(prev.intervalDays * prev.ease));
    prev.reps += 1;
    prev.dueAt = now + prev.intervalDays * DAY_MS;
  } else if (rating === 4) {
    prev.intervalDays = prev.reps === 0 ? 4 : Math.max(2, Math.round((prev.intervalDays || 1) * prev.ease * 1.35));
    prev.reps += 1;
    prev.ease = Math.min(3.0, prev.ease + 0.12);
    prev.dueAt = now + prev.intervalDays * DAY_MS;
  }

  state.progress[cardId] = prev;
  recordActivity(state, rating === 1 ? 2 : 5, true, wasNew);
  return prev;
}

function getMasteryLevel(prog) {
  if (!prog || prog.reps === 0) return 'new';
  if (prog.intervalDays >= 4) return 'mastered';
  return 'learning';
}

function buildDailyQueue(state, extraNewCount = 0) {
  const now = Date.now();
  const due = [];
  const unseen = [];

  for (const card of state.cards) {
    const p = state.progress[card.id];
    if (!p || p.reps === 0 && p.lapses === 0) {
      unseen.push(card);
    } else if (p.dueAt <= now) {
      due.push(card);
    }
  }

  // Sort due cards oldest-due first
  due.sort((a, b) => (state.progress[a.id]?.dueAt || 0) - (state.progress[b.id]?.dueAt || 0));

  const remainingNewAllowance = Math.max(
    0,
    state.settings.dailyNewLimit - state.stats.todayNewStudied
  ) + extraNewCount;

  const newBatch = unseen.slice(0, remainingNewAllowance);
  return [...due, ...newBatch];
}
