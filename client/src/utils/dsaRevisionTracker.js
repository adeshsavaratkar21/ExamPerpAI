const STORAGE_KEY = 'examprep_dsa_solved_log';
export const REVISION_DAYS_THRESHOLD = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

const buildStarterLog = () => {
  const now = Date.now();
  return [
    {
      key: 'lc_1',
      id: 1,
      title: 'Two Sum',
      difficulty: 'Easy',
      topic: 'Array / Hash Map',
      url: 'https://leetcode.com/problems/two-sum/',
      source: 'LeetCode',
      solvedAt: new Date(now - 9 * DAY_MS).toISOString(),
      lastRevisedAt: new Date(now - 9 * DAY_MS).toISOString()
    },
    {
      key: 'lc_125',
      id: 125,
      title: 'Valid Palindrome',
      difficulty: 'Easy',
      topic: 'Two Pointers / String',
      url: 'https://leetcode.com/problems/valid-palindrome/',
      source: 'LeetCode',
      solvedAt: new Date(now - 8 * DAY_MS).toISOString(),
      lastRevisedAt: new Date(now - 8 * DAY_MS).toISOString()
    },
    {
      key: 'lc_215',
      id: 215,
      title: 'Kth Largest Element in an Array',
      difficulty: 'Medium',
      topic: 'Heap / Quickselect',
      url: 'https://leetcode.com/problems/kth-largest-element-in-an-array/',
      source: 'LeetCode',
      solvedAt: new Date(now - 7 * DAY_MS).toISOString(),
      lastRevisedAt: new Date(now - 7 * DAY_MS).toISOString()
    },
    {
      key: 'lc_189',
      id: 189,
      title: 'Rotate Array',
      difficulty: 'Medium',
      topic: 'Array / Reversal',
      url: 'https://leetcode.com/problems/rotate-array/',
      source: 'LeetCode',
      solvedAt: new Date(now - 2 * DAY_MS).toISOString(),
      lastRevisedAt: new Date(now - 2 * DAY_MS).toISOString()
    }
  ];
};

const emitSyncEvents = (log) => {
  window.dispatchEvent(new Event('examprep_dsa_solved_changed'));
  window.dispatchEvent(new CustomEvent('examprep_dsa_log_changed', { detail: log }));
};

export const getSolvedLog = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
    const starter = buildStarterLog();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(starter));
    return starter;
  } catch (e) {
    console.error('Failed to read solved DSA log:', e);
    return [];
  }
};

export const saveSolvedLog = (log) => {
  try {
    const clean = Array.isArray(log) ? log : [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    emitSyncEvents(clean);
  } catch (e) {
    console.error('Failed to save solved DSA log:', e);
  }
};

export const recordProblemSolved = ({
  key,
  id,
  title,
  difficulty = 'Medium',
  topic = 'DSA',
  url = '',
  source = 'LeetCode',
  solvedAt
}) => {
  if (!key || !title) return;
  const log = getSolvedLog();
  const timestampIso = solvedAt || new Date().toISOString();
  const idx = log.findIndex((item) => item.key === key);

  if (idx >= 0) {
    // Update metadata without losing an older solvedAt unless explicitly supplied
    const existing = log[idx];
    log[idx] = {
      ...existing,
      title,
      difficulty: difficulty || existing.difficulty,
      topic: topic || existing.topic,
      url: url || existing.url,
      source: source || existing.source,
      solvedAt: solvedAt || existing.solvedAt,
      lastRevisedAt: solvedAt || existing.lastRevisedAt
    };
  } else {
    log.unshift({
      key,
      id: id ?? key,
      title,
      difficulty,
      topic,
      url: url || (typeof title === 'string'
        ? `https://leetcode.com/problems/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}/`
        : 'https://leetcode.com/problemset/'),
      source,
      solvedAt: timestampIso,
      lastRevisedAt: timestampIso
    });
  }
  saveSolvedLog(log);
};

export const removeProblemFromLog = (key) => {
  const log = getSolvedLog().filter((item) => item.key !== key);
  saveSolvedLog(log);
};

export const markProblemRevised = (key) => {
  const nowIso = new Date().toISOString();
  const log = getSolvedLog().map((item) =>
    item.key === key ? { ...item, lastRevisedAt: nowIso } : item
  );
  saveSolvedLog(log);
};

export const mergeLeetcodeSubmissions = (submissions = []) => {
  if (!Array.isArray(submissions) || submissions.length === 0) return;
  const log = getSolvedLog();
  let changed = false;

  submissions.forEach((sub) => {
    const status = String(sub.statusDisplay || sub.status || 'Accepted').toLowerCase();
    if (status && status !== 'accepted') return;

    const slug = sub.titleSlug || sub.slug;
    const title = sub.title;
    if (!title) return;

    const key = slug ? `lc_slug_${slug}` : `lc_title_${title.toLowerCase().replace(/\s+/g, '_')}`;
    const tsNum = Number(sub.timestamp);
    const solvedIso = tsNum > 0
      ? new Date(tsNum * 1000).toISOString()
      : new Date().toISOString();

    const existing = log.find(
      (item) => item.key === key || item.title.toLowerCase() === title.toLowerCase()
    );
    if (!existing) {
      log.push({
        key,
        id: sub.id || slug || title,
        title,
        difficulty: sub.difficulty || 'Medium',
        topic: sub.topic || 'LeetCode Sync',
        url: slug ? `https://leetcode.com/problems/${slug}/` : 'https://leetcode.com/problemset/',
        source: 'LeetCode Sync',
        solvedAt: solvedIso,
        lastRevisedAt: solvedIso
      });
      changed = true;
    }
  });

  if (changed) {
    saveSolvedLog(log);
  }
};

export const getDaysSinceRevision = (entry) => {
  const ref = entry?.lastRevisedAt || entry?.solvedAt;
  if (!ref) return 0;
  const ms = Date.now() - new Date(ref).getTime();
  return Math.max(0, Math.floor(ms / DAY_MS));
};

export const isDueForRevision = (entry, thresholdDays = REVISION_DAYS_THRESHOLD) => {
  return getDaysSinceRevision(entry) >= thresholdDays;
};
