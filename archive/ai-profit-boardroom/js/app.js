/* =========================================================================
   AI PROFIT BOARDROOM — APPLICATION LOGIC
   ========================================================================= */

const STORAGE_KEY = 'aiProfitBoardroom_v1';

const VIEW_META = {
  dashboard: ['THE INTelligence LOUNGE', 'Dashboard'],
  quiz: ['ARENA 01 · KNOWLEDGE', 'Knowledge Quiz'],
  code: ['ARENA 02 · BUILD', 'Coding Challenges'],
  tools: ['ARENA 03 · IDENTIFY', 'AI Tool Identifier'],
  prompts: ['ARENA 04 · CRAFT', 'Prompt Lab'],
  tracks: ['YOUR CURRICULUM', 'Daily Learning Tracks'],
  badges: ['HALL OF ACHIEVEMENT', 'Achievements'],
  leaderboard: ['THE RANKINGS', 'Leaderboard']
};

const DIFFICULTIES = [
  { key: 'beginner', icon: '🌱', label: 'Beginner', desc: 'The essentials of AI, machine learning and smart prompting. Start here.', tags: ['10 questions', '+10 pts each', 'No experience needed'] },
  { key: 'intermediate', icon: '⚙️', label: 'Intermediate', desc: 'Tokens, transformers, RAG and practical business applications.', tags: ['10 questions', '+10 pts each', 'Some AI knowledge'] },
  { key: 'advanced', icon: '👑', label: 'Advanced', desc: 'Attention, agents, embeddings and real-world deployment risks.', tags: ['10 questions', '+10 pts each', 'For serious builders'] }
];

const TASK_CONDITIONS = {
  d1t1: p => p.stats.quizRuns.beginner >= 1,
  d1t2: p => p.stats.toolsIdentified >= 3,
  d1t3: p => p.flags.briefRead === true,
  d2t1: p => p.stats.completedPrompts.includes('p1'),
  d2t2: p => Object.values(p.stats.bestPromptScores).some(s => s >= 80),
  d2t3: p => p.stats.questionsByDifficulty.intermediate >= 5,
  d3t1: p => p.stats.completedPrompts.includes('p4'),
  d3t2: p => p.stats.businessAnswered >= 3,
  d3t3: p => p.stats.solvedChallenges.includes('c2'),
  d4t1: p => p.stats.challengesSolved >= 2,
  d4t2: p => p.stats.toolsIdentified >= 5,
  d4t3: p => p.stats.quizRuns.advanced >= 1,
  d5t1: p => p.stats.perfectRounds >= 1,
  d5t2: p => p.stats.solvedChallenges.includes('c5'),
  d5t3: p => p.points >= 200,
  d6t1: p => p.stats.questionsByDifficulty.advanced >= 5,
  d6t2: p => p.stats.completedPrompts.includes('p5'),
  d6t3: p => p.stats.challengesSolved >= 3,
  d7t1: p => p.stats.questionsAnswered >= 30,
  d7t2: p => p.stats.challengesSolved >= 6,
  d7t3: p => p.badges.length >= 5
};

/* --------------------------- STATE --------------------------- */
function defaultProgress() {
  return {
    name: 'Member',
    points: 0,
    streak: 1,
    lastActive: dateKey(new Date()),
    flags: { briefRead: false },
    stats: {
      quizCompleted: 0,
      perfectQuizzes: 0,
      questionsAnswered: 0,
      questionsByDifficulty: { beginner: 0, intermediate: 0, advanced: 0 },
      businessAnswered: 0,
      quizRuns: { beginner: 0, intermediate: 0, advanced: 0 },
      challengesSolved: 0,
      solvedChallenges: [],
      toolsIdentified: 0,
      perfectRounds: 0,
      promptsCompleted: 0,
      completedPrompts: [],
      bestPromptScores: {},
      tracksCompleted: 0
    },
    completedTasks: [],
    badges: [],
    activity: []
  };
}

function dateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const saved = JSON.parse(raw);
    const base = defaultProgress();
    return {
      ...base, ...saved,
      flags: { ...base.flags, ...(saved.flags || {}) },
      stats: {
        ...base.stats, ...(saved.stats || {}),
        questionsByDifficulty: { ...base.stats.questionsByDifficulty, ...(saved.stats?.questionsByDifficulty || {}) },
        quizRuns: { ...base.stats.quizRuns, ...(saved.stats?.quizRuns || {}) },
        bestPromptScores: { ...(saved.stats?.bestPromptScores || {}) },
        solvedChallenges: saved.stats?.solvedChallenges || [],
        completedPrompts: saved.stats?.completedPrompts || []
      },
      completedTasks: saved.completedTasks || [],
      badges: saved.badges || [],
      activity: saved.activity || []
    };
  } catch (e) {
    console.warn('Could not load saved progress:', e);
    return defaultProgress();
  }
}

let progress = loadProgress();

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); }
  catch (e) { console.warn('Could not save progress:', e); }
}

function updateStreak() {
  const today = dateKey(new Date());
  if (progress.lastActive === today) return;
  const yesterday = dateKey(new Date(Date.now() - 86400000));
  progress.streak = progress.lastActive === yesterday ? (progress.streak || 0) + 1 : 1;
  progress.lastActive = today;
  save();
}
updateStreak();

/* --------------------------- HELPERS --------------------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const levelOf = pts => Math.floor(Math.max(0, pts) / 100) + 1;
const xpIntoLevel = pts => Math.max(0, pts) % 100;
const shuffle = arr => [...arr].sort(() => Math.random() - 0.5);

function toast(title, subtitle = '', icon = '⚡') {
  const stack = $('#toast-stack');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span class="toast-icon">${icon}</span><div><strong>${esc(title)}</strong>${subtitle ? `<small>${esc(subtitle)}</small>` : ''}</div>`;
  stack.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 3600);
}

function pushActivity(text, points) {
  progress.activity.unshift({ text, points, time: Date.now() });
  progress.activity = progress.activity.slice(0, 24);
}

function grantPoints(amount, reason) {
  progress.points += amount;
  pushActivity(reason, amount);
}

function checkBadges() {
  BADGES.forEach(b => {
    if (!progress.badges.includes(b.id) && b.check(progress)) {
      progress.badges.push(b.id);
      grantPoints(15, `Badge unlocked: ${b.name}`);
      toast(`Badge unlocked — ${b.name}`, `+15 points · ${b.desc}`, b.icon);
    }
  });
}

function syncTrackTasks() {
  let changed = false;
  DAILY_TRACKS.forEach(day => day.tasks.forEach(task => {
    const cond = TASK_CONDITIONS[task.id];
    if (cond && cond(progress) && !progress.completedTasks.includes(task.id)) {
      progress.completedTasks.push(task.id);
      grantPoints(task.points, `Track task: ${task.text}`);
      toast('Track task complete', `+${task.points} points · ${task.text}`, '✅');
      changed = true;
    }
  }));
  if (changed) {
    progress.stats.tracksCompleted = DAILY_TRACKS.filter(d => d.tasks.every(t => progress.completedTasks.includes(t.id))).length;
    checkBadges();
  }
}

function commit() {
  checkBadges();
  syncTrackTasks();
  checkBadges();
  save();
  refresh();
}

/* --------------------------- NAVIGATION --------------------------- */
let currentView = 'dashboard';

function setView(view) {
  if (!VIEW_META[view]) return;
  currentView = view;
  $$('.view').forEach(v => v.classList.remove('active'));
  $(`#view-${view}`)?.classList.add('active');
  $$('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.view === view));
  $('#page-title').textContent = VIEW_META[view][1];
  $('#page-eyebrow').textContent = VIEW_META[view][0].toUpperCase();
  closeSidebar();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openSidebar() { $('#sidebar').classList.add('open'); $('#sidebar-overlay').classList.add('show'); }
function closeSidebar() { $('#sidebar').classList.remove('open'); $('#sidebar-overlay').classList.remove('show'); }

/* --------------------------- HEADER / PROFILE --------------------------- */
function renderHeader() {
  const pts = progress.points;
  const lvl = levelOf(pts);
  $('#top-points').textContent = pts.toLocaleString();
  $('#top-streak').textContent = progress.streak || 1;
  $('#side-level').textContent = lvl;
  $('#side-xp-fill').style.width = `${xpIntoLevel(pts)}%`;
  $('#side-xp-text').textContent = `${xpIntoLevel(pts)} / 100 XP to Level ${lvl + 1}`;
  const initial = (progress.name || 'M').charAt(0).toUpperCase();
  $('#side-name').textContent = progress.name;
  $('#side-avatar').textContent = initial;
  $('#top-avatar').textContent = initial;
}

function changeName() {
  const name = prompt('Enter your display name:', progress.name);
  if (name && name.trim()) {
    progress.name = name.trim().slice(0, 24);
    save(); refresh();
    toast('Profile updated', `Welcome, ${progress.name}!`, '👤');
  }
}

/* --------------------------- DASHBOARD --------------------------- */
function renderDashboard() {
  const stats = [
    { icon: '⚡', label: 'Total Points', value: progress.points.toLocaleString() },
    { icon: '♛', label: 'Current Level', value: levelOf(progress.points) },
    { icon: '🔥', label: 'Day Streak', value: progress.streak || 1 },
    { icon: '✧', label: 'Badges Earned', value: `${progress.badges.length}/10` }
  ];
  $('#dashboard-stats').innerHTML = stats.map(s => `
    <div class="stat-card"><div class="stat-icon">${s.icon}</div><div class="stat-info"><strong>${s.value}</strong><small>${s.label}</small></div></div>
  `).join('');

  const rings = [
    { label: 'Quiz', value: Math.min(progress.stats.questionsAnswered, 30), total: 30 },
    { label: 'Code', value: progress.stats.challengesSolved, total: CODING_CHALLENGES.length },
    { label: 'Tools', value: Math.min(progress.stats.toolsIdentified, AI_TOOLS.length), total: AI_TOOLS.length },
    { label: 'Prompts', value: progress.stats.promptsCompleted, total: PROMPT_CHALLENGES.length }
  ];
  $('#progress-overview').innerHTML = rings.map(r => {
    const pct = Math.round((r.value / r.total) * 100);
    return `<div class="prog-item"><div class="prog-ring" style="--p:${pct}%"><span class="prog-inner">${pct}%</span></div><small>${r.label} · ${r.value}/${r.total}</small></div>`;
  }).join('');

  const nextDay = DAILY_TRACKS.find(d => !d.tasks.every(t => progress.completedTasks.includes(t.id))) || DAILY_TRACKS[0];
  const dayDone = nextDay.tasks.filter(t => progress.completedTasks.includes(t.id)).length;
  $('#dashboard-track').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <strong style="font-size:13px">Day ${nextDay.day} — ${esc(nextDay.title)}</strong>
      <span class="pill">${dayDone}/${nextDay.tasks.length} done</span>
    </div>
    <small style="color:var(--muted);font-size:10px;display:block;margin-bottom:10px">${esc(nextDay.focus)}</small>
    ${nextDay.tasks.map(t => `<div class="mini-task ${progress.completedTasks.includes(t.id) ? 'done' : ''}"><span class="mini-check">✓</span><span class="mini-text">${esc(t.text)}<small>+${t.points} pts</small></span></div>`).join('')}
  `;

  const acts = progress.activity.slice(0, 6);
  $('#activity-list').innerHTML = acts.length ? acts.map(a => `
    <div class="activity-row"><span class="activity-dot"></span><span>${esc(a.text)}</span><small>+${a.points} pts</small></div>
  `).join('') : '<div class="empty-state">No activity yet — complete a quiz to get started.</div>';

  $('#brief-grid').innerHTML = AI_BRIEF.map(b => `<div class="brief-item"><strong>${esc(b.term)}</strong><p>${esc(b.text)}</p></div>`).join('');
  const readBtn = $('#brief-read-btn');
  readBtn.textContent = progress.flags.briefRead ? 'Read ✓' : 'Mark as read ✓';
  readBtn.disabled = progress.flags.briefRead;
}

/* --------------------------- QUIZ --------------------------- */
let quizState = null;
let selectedDifficulty = null;

function renderQuizSetup() {
  $('#difficulty-grid').innerHTML = DIFFICULTIES.map(d => `
    <button class="diff-card ${selectedDifficulty === d.key ? 'selected' : ''}" data-diff="${d.key}">
      <span class="diff-icon">${d.icon}</span>
      <h3>${d.label}</h3>
      <p>${d.desc}</p>
      <div class="diff-meta">${d.tags.map(t => `<span>${t}</span>`).join('')}</div>
    </button>
  `).join('');
  $$('.diff-card').forEach(card => card.addEventListener('click', () => {
    selectedDifficulty = card.dataset.diff;
    renderQuizSetup();
    const d = DIFFICULTIES.find(x => x.key === selectedDifficulty);
    $('#quiz-setup-detail').textContent = `${d.label} tier selected — 10 questions ready`;
    $('#start-quiz-btn').disabled = false;
  }));
}

function startQuiz(difficulty) {
  const questions = shuffle(QUIZ_QUESTIONS.filter(q => q.difficulty === difficulty));
  quizState = { difficulty, questions, index: 0, score: 0, answered: 0, results: [] };
  $('#quiz-setup').classList.add('hidden');
  $('#quiz-results').classList.add('hidden');
  $('#quiz-play').classList.remove('hidden');
  $('#quiz-level-label').textContent = difficulty;
  renderQuestion();
}

function renderQuestion() {
  const q = quizState.questions[quizState.index];
  $('#quiz-counter').textContent = `Question ${quizState.index + 1} / ${quizState.questions.length}`;
  $('#quiz-live-score').textContent = quizState.score * 10;
  $('#quiz-progress-fill').style.width = `${(quizState.index / quizState.questions.length) * 100}%`;
  $('#question-category').textContent = q.category.toUpperCase();
  $('#question-text').textContent = q.question;
  $('#quiz-feedback').className = 'feedback hidden';
  $('#quiz-next').classList.add('hidden');
  $('#quiz-options').innerHTML = q.options.map((opt, i) => `
    <button class="option-btn" data-i="${i}"><span class="option-letter">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span></button>
  `).join('');

  $$('#quiz-options .option-btn').forEach(btn => btn.addEventListener('click', () => {
    if (quizState.answered > quizState.index) return;
    const chosen = Number(btn.dataset.i);
    const correct = chosen === q.answer;
    $$('#quiz-options .option-btn').forEach((b, i) => {
      b.disabled = true;
      if (i === q.answer) b.classList.add('correct');
      else if (i === chosen) b.classList.add('wrong');
      else b.classList.add('dimmed');
    });

    const fb = $('#quiz-feedback');
    fb.className = `feedback ${correct ? 'good' : 'bad'}`;
    fb.innerHTML = `<strong>${correct ? '✓ Correct!' : '✗ Not quite'}</strong>
      ${correct ? 'Nice work. ' : `The correct answer is <b>${esc(q.options[q.answer])}</b>. `}${esc(q.explanation)}`;

    if (correct) quizState.score += 1;
    quizState.results.push(correct);
    quizState.answered = quizState.index + 1;
    $('#quiz-live-score').textContent = quizState.score * 10;

    progress.stats.questionsAnswered += 1;
    progress.stats.questionsByDifficulty[quizState.difficulty] += 1;
    if (q.category === 'AI Business') progress.stats.businessAnswered += 1;
    commit();

    $('#quiz-next').classList.remove('hidden');
    $('#quiz-next').textContent = quizState.index === quizState.questions.length - 1 ? 'See Results →' : 'Next Question →';
  }));
}

function nextQuestion() {
  if (!quizState) return;
  if (quizState.index < quizState.questions.length - 1) {
    quizState.index += 1;
    renderQuestion();
  } else {
    finishQuiz();
  }
}

function finishQuiz() {
  const total = quizState.questions.length;
  const correct = quizState.score;
  const perfect = correct === total;
  const earned = correct * 10 + (perfect ? 30 : 0);
  const diff = quizState.difficulty;

  progress.stats.quizCompleted += 1;
  progress.stats.quizRuns[quizState.difficulty] += 1;
  if (perfect) progress.stats.perfectQuizzes += 1;
  grantPoints(earned, `${quizState.difficulty} quiz completed — ${correct}/${total}`);
  commit();

  $('#quiz-play').classList.add('hidden');
  $('#quiz-results').classList.remove('hidden');
  $('#quiz-results').innerHTML = `
    <div class="result-hero">
      <div class="result-score">${Math.round((correct / total) * 100)}%</div>
      <h3>${perfect ? 'Flawless. The boardroom is impressed.' : correct >= 7 ? 'Strong performance.' : 'Every expert starts somewhere.'}</h3>
      <p>You answered ${correct} of ${total} questions correctly in the ${esc(quizState.difficulty)} tier.</p>
      <div class="result-chips"><span>⚡ +${earned} points</span><span>✓ ${correct} correct</span><span>◈ Level ${levelOf(progress.points)}</span></div>
    </div>
    <div class="card">
      <div class="card-head"><h3>Answer Review</h3><span class="card-sub">Learn from every question</span></div>
      ${quizState.questions.map((q, i) => `
        <div class="review-item">
          <div class="review-q"><span class="review-mark ${quizState.results[i] ? 'ok' : 'no'}">${quizState.results[i] ? '✓' : '✗'}</span><span>${esc(q.question)}</span></div>
          <div class="review-exp"><b>Correct answer:</b> ${esc(q.options[q.answer])} — ${esc(q.explanation)}</div>
        </div>`).join('')}
      <div class="result-actions">
        <button class="btn btn-gold" id="retry-quiz">Retry ${esc(diff)} tier →</button>
        <button class="btn btn-outline" id="back-setup">Choose another tier</button>
      </div>
    </div>`;
  $('#retry-quiz').addEventListener('click', () => startQuiz(diff));
  $('#back-setup').addEventListener('click', resetQuizSetup);
  quizState = null;
}

function resetQuizSetup() {
  quizState = null;
  $('#quiz-play').classList.add('hidden');
  $('#quiz-results').classList.add('hidden');
  $('#quiz-setup').classList.remove('hidden');
  $('#quiz-progress-fill').style.width = '0%';
}

/* --------------------------- CODING CHALLENGES --------------------------- */
function renderChallengeGrid() {
  $('#challenge-grid').innerHTML = CODING_CHALLENGES.map((c, i) => {
    const solved = progress.stats.solvedChallenges.includes(c.id);
    return `<button class="challenge-card" data-id="${c.id}">
      <div class="challenge-top"><span class="pill ${c.difficulty.toLowerCase()}">${c.difficulty}</span>${solved ? '<span class="pill solved">✓ SOLVED</span>' : `<span class="challenge-num">MISSION ${String(i + 1).padStart(2, '0')}</span>`}</div>
      <h3>${esc(c.title)}</h3>
      <p>${c.brief}</p>
      <div class="challenge-foot"><span class="xp-tag">⚡ ${c.xp} XP</span><span>Open workspace →</span></div>
    </button>`;
  }).join('');
  $$('#challenge-grid .challenge-card').forEach(card => card.addEventListener('click', () => openChallenge(card.dataset.id)));
}

function openChallenge(id) {
  const c = CODING_CHALLENGES.find(x => x.id === id);
  if (!c) return;
  const solved = progress.stats.solvedChallenges.includes(id);
  const ws = $('#challenge-workspace');
  ws.classList.remove('hidden');
  ws.innerHTML = `
    <div class="workspace-head">
      <div><span class="pill ${c.difficulty.toLowerCase()}">${c.difficulty}</span><h3 style="margin-top:10px">${esc(c.title)}</h3></div>
      <button class="btn btn-outline btn-sm" id="code-back">← All challenges</button>
    </div>
    <div class="workspace-brief">${c.brief}</div>
    <textarea class="code-editor" id="code-input" spellcheck="false">${esc(c.starter)}</textarea>
    <div class="workspace-actions">
      <button class="btn btn-gold" id="run-code">▶ Run Tests</button>
      <button class="btn btn-outline" id="show-hint">💡 Show Hint</button>
      ${solved ? '' : '<button class="btn btn-outline" id="show-explain">📖 Explanation</button>'}
      ${solved ? '<span class="pill solved">✓ Solved — XP awarded</span>' : `<span class="xp-tag" style="align-self:center">⚡ ${c.xp} XP on first solve</span>`}
    </div>
    <div id="test-output"></div>
    <div id="hint-slot"></div>
    <div id="explain-slot"></div>`;
  $('#code-back').addEventListener('click', () => { ws.classList.add('hidden'); ws.scrollIntoView({ behavior: 'smooth' }); });
  $('#run-code').addEventListener('click', () => runChallenge(c));
  $('#show-hint').addEventListener('click', () => {
    $('#hint-slot').innerHTML = `<div class="hint-box"><strong>Hint</strong>${esc(c.hint)}</div>`;
  });
  if ($('#show-explain')) $('#show-explain').addEventListener('click', () => {
    $('#explain-slot').innerHTML = `<div class="explain-box"><strong>How it works</strong>${esc(c.explanation)}</div>`;
  });
  ws.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function runChallenge(c) {
  const code = $('#code-input').value;
  const out = $('#test-output');
  const fnMatch = code.match(/function\s+([A-Za-z_$][\w$]*)/) || c.starter.match(/function\s+([A-Za-z_$][\w$]*)/);
  const fnName = fnMatch ? fnMatch[1] : null;
  let fn;
  try {
    fn = new Function(`${code}\nreturn typeof ${fnName} === 'function' ? ${fnName} : null;`)();
    if (typeof fn !== 'function') throw new Error(`Define a function named ${fnName}.`);
  } catch (err) {
    out.innerHTML = `<div class="test-results"><div class="test-row fail"><span class="test-status">✗ ERROR</span><code>${esc(err.message)}</code></div></div>`;
    return;
  }

  let allPass = true;
  const rows = c.tests.map(t => {
    let actual;
    try { actual = fn(...t.args); }
    catch (err) { actual = `Error: ${err.message}`; }
    const pass = JSON.stringify(actual) === JSON.stringify(t.expected);
    if (!pass) allPass = false;
    return `<div class="test-row ${pass ? 'pass' : 'fail'}">
      <span class="test-status">${pass ? '✓ PASS' : '✗ FAIL'}</span>
      <code>${esc(c.id === 'c1' ? `add(${t.args.join(', ')})` : `${fnName}(${t.args.map(a => JSON.stringify(a)).join(', ')})`)}</code>
      <span class="test-detail">expected ${esc(JSON.stringify(t.expected))} · got ${esc(JSON.stringify(actual))}</span>
    </div>`;
  });
  out.innerHTML = `<div class="test-results">${rows.join('')}</div>`;

  if (allPass) {
    if (!progress.stats.solvedChallenges.includes(c.id)) {
      progress.stats.solvedChallenges.push(c.id);
      progress.stats.challengesSolved += 1;
      grantPoints(c.xp, `Coding challenge solved: ${c.title}`);
      commit();
      toast('Challenge solved!', `+${c.xp} points · ${c.title}`, '💻');
      $('#explain-slot').innerHTML = `<div class="explain-box"><strong>How it works</strong>${esc(c.explanation)}</div>`;
      renderChallengeGrid();
    } else {
      toast('All tests passing', 'Already solved — no extra XP this time.', '✅');
    }
  } else if (!progress.stats.solvedChallenges.includes(c.id)) {
    out.insertAdjacentHTML('beforeend', `<div class="hint-box" style="margin-top:10px"><strong>Not passing yet?</strong>Read the failing test rows above — they show exactly what was expected versus what your code returned. Use the hint button if you need a nudge.</div>`);
  }
}

/* --------------------------- TOOL IDENTIFIER --------------------------- */
let toolsState = null;

function renderToolLibrary() {
  $('#tool-library').innerHTML = AI_TOOLS.map(t => `
    <div class="tool-card">
      <div class="tool-card-top"><span class="tool-card-icon">${t.icon}</span><div><h3>${esc(t.name)}</h3><small>${esc(t.category.toUpperCase())}</small></div></div>
      <p>${esc(t.desc)}</p>
      <div class="fact">✦ ${esc(t.fact)}</div>
    </div>`).join('');
}

function startToolGame() {
  toolsState = {
    tools: shuffle(AI_TOOLS).slice(0, 5),
    index: 0,
    score: 0,
    answered: false,
    results: []
  };
  renderToolRound();
}

function renderToolRound() {
  const s = toolsState;
  const tool = s.tools[s.index];
  const others = shuffle(AI_TOOLS.filter(t => t.id !== tool.id)).slice(0, 3);
  const options = shuffle([tool, ...others]);
  const card = $('#game-card');
  card.innerHTML = `
    <div class="game-top"><span>ROUND ${s.index + 1} / ${s.tools.length}</span><span class="game-score">⚡ ${s.score * 8}</span></div>
    <div class="game-question">
      <div class="game-icon">${tool.icon}</div>
      <h3>Which AI tool is this?</h3>
      <p class="game-desc">${esc(tool.desc)}<br><small style="color:var(--gold)">Category: ${esc(tool.category)}</small></p>
      <div class="game-options">
        ${options.map(o => `<button class="game-option" data-id="${o.id}">${esc(o.name)}</button>`).join('')}
      </div>
      <div id="tool-feedback"></div>
    </div>`;
  $$('#game-card .game-option').forEach(btn => btn.addEventListener('click', () => {
    if (s.answered) return;
    s.answered = true;
    const chosen = btn.dataset.id === tool.id;
    if (chosen) s.score += 1;
    s.results.push(chosen);
    $$('#game-card .game-option').forEach(b => {
      b.disabled = true;
      if (b.dataset.id === tool.id) b.classList.add('correct');
      else if (b === btn) b.classList.add('wrong');
      else b.classList.add('dimmed');
    });
    $('#tool-feedback').innerHTML = `
      <div class="game-fact"><strong>${chosen ? '✓ Correct — ' + esc(tool.name) : '✗ It was ' + esc(tool.name)}</strong><br>${esc(tool.fact)}</div>
      <div class="game-actions"><button class="btn btn-gold btn-sm" id="tool-next">${s.index === s.tools.length - 1 ? 'See Results →' : 'Next Tool →'}</button></div>`;
    $('#tool-next').addEventListener('click', () => {
      if (s.index < s.tools.length - 1) { s.index += 1; s.answered = false; renderToolRound(); }
      else finishToolGame();
    });
  }));
}

function finishToolGame() {
  const s = toolsState;
  const perfect = s.score === s.tools.length;
  const earned = s.score * 8 + (perfect ? 20 : 0);
  progress.stats.toolsIdentified += s.score;
  if (perfect) progress.stats.perfectRounds += 1;
  grantPoints(earned, `Tool Identifier — ${s.score}/${s.tools.length} correct`);
  commit();
  $('#game-card').innerHTML = `
    <div class="game-top"><span>GAME COMPLETE</span><span class="game-score">⚡ +${earned} pts</span></div>
    <div class="game-question" style="text-align:center">
      <div class="game-icon">${perfect ? '👑' : '🎯'}</div>
      <h3>${perfect ? 'Perfect identification!' : 'Round complete'}</h3>
      <p class="game-desc">You correctly identified ${s.score} of ${s.tools.length} AI tools.</p>
      <div class="result-chips"><span>✓ ${s.score} correct</span><span>⚡ +${earned} points</span><span>✦ ${progress.stats.toolsIdentified} lifetime IDs</span></div>
      <div class="game-actions" style="justify-content:center"><button class="btn btn-gold" id="tool-again" style="margin-top:24px">Play Again →</button></div>
    </div>`;
  $('#tool-again').addEventListener('click', startToolGame);
  toolsState = null;
}

/* --------------------------- PROMPT LAB --------------------------- */
function renderPromptGrid() {
  $('#prompt-grid').innerHTML = PROMPT_CHALLENGES.map(p => {
    const done = progress.stats.completedPrompts.includes(p.id);
    const best = progress.stats.bestPromptScores[p.id];
    return `<button class="prompt-card" data-id="${p.id}">
      <div class="challenge-top"><span class="pill ${p.difficulty.toLowerCase()}">${p.difficulty}</span>${done ? `<span class="pill solved">BEST ${best}%</span>` : ''}</div>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.scenario)}</p>
      <div class="challenge-foot"><span class="xp-tag">⚡ ${p.xp} XP</span><span>${done ? 'Refine your prompt →' : 'Enter the lab →'}</span></div>
    </button>`;
  }).join('');
  $$('#prompt-grid .prompt-card').forEach(card => card.addEventListener('click', () => openPrompt(card.dataset.id)));
}

function openPrompt(id) {
  const p = PROMPT_CHALLENGES.find(x => x.id === id);
  if (!p) return;
  const ws = $('#prompt-workspace');
  ws.classList.remove('hidden');
  ws.innerHTML = `
    <div class="workspace-head">
      <div><span class="pill ${p.difficulty.toLowerCase()}">${p.difficulty}</span><h3 style="margin-top:10px">${esc(p.title)}</h3></div>
      <button class="btn btn-outline btn-sm" id="prompt-back">← All challenges</button>
    </div>
    <div class="scenario-box"><strong style="color:var(--gold-light)">THE BRIEF</strong><br>${esc(p.scenario)}</div>
    <label for="prompt-input" style="font-size:11px;color:var(--muted);display:block;margin-bottom:8px">YOUR PROMPT</label>
    <textarea class="code-editor prompt-editor" id="prompt-input" placeholder="Act as a..."></textarea>
    <div class="workspace-actions">
      <button class="btn btn-gold" id="eval-prompt">✦ Evaluate My Prompt</button>
      <span class="xp-tag" style="align-self:center">⚡ ${p.xp} XP on first submission</span>
    </div>
    <div id="prompt-eval"></div>`;
  $('#prompt-back').addEventListener('click', () => ws.classList.add('hidden'));
  $('#eval-prompt').addEventListener('click', () => evaluatePrompt(p));
  ws.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function evaluatePrompt(p) {
  const text = ($('#prompt-input').value || '').toLowerCase().trim();
  if (text.length < 20) {
    $('#prompt-eval').innerHTML = `<div class="hint-box"><strong>Too short</strong>Write a fuller prompt (at least 20 characters) covering role, task, format and constraints to score well.</div>`;
    return;
  }
  let score = 0;
  const rows = p.criteria.map(c => {
    const hit = text.includes(c.word);
    if (hit) score += c.points;
    return `<div class="criterion ${hit ? 'hit' : 'miss'}"><span class="c-mark">${hit ? '✓' : '✗'}</span><span>${esc(c.label)}</span><span class="c-pts">+${c.points}</span></div>`;
  });

  const first = !progress.stats.completedPrompts.includes(p.id);
  const prior = progress.stats.bestPromptScores[p.id] || 0;
  progress.stats.bestPromptScores[p.id] = Math.max(prior, score);
  let earned = 0;
  if (first) {
    progress.stats.completedPrompts.push(p.id);
    progress.stats.promptsCompleted += 1;
    earned = p.xp;
    grantPoints(earned, `Prompt challenge completed: ${p.title}`);
    toast('Prompt challenge complete', `+${earned} points · ${score}% quality score`, '✍️');
  } else if (score > prior) {
    toast('New personal best', `${p.title} — ${score}%`, '📈');
  }
  commit();
  renderPromptGrid();

  $('#prompt-eval').innerHTML = `
    <div class="card" style="margin-top:18px;box-shadow:none;background:rgba(255,255,255,0.015)">
      <div class="card-head"><h3>Evaluation</h3><span class="eval-score">${score}%</span></div>
      <div class="criteria-list">${rows.join('')}</div>
      ${earned ? `<div class="explain-box" style="margin-top:16px"><strong>+${earned} points awarded</strong>First submission earns full XP. Keep refining to raise your quality score.</div>` : `<div class="hint-box" style="margin-top:16px"><strong>Already completed</strong>No additional XP on resubmission — but your best score is saved.</div>`}
      <div class="example-prompt"><strong>MODEL ANSWER — study the structure</strong>${esc(p.example)}</div>
      <div class="hint-box" style="border-style:solid;border-color:var(--border)"><strong>Why this works</strong>${esc(p.explanation)}</div>
    </div>`;
}

/* --------------------------- DAILY TRACKS --------------------------- */
function isDayUnlocked(dayNumber) {
  if (dayNumber === 1) return true;
  const prev = DAILY_TRACKS.find(d => d.day === dayNumber - 1);
  return prev ? prev.tasks.every(t => progress.completedTasks.includes(t.id)) : false;
}

function renderTracks() {
  const allTasks = DAILY_TRACKS.reduce((n, d) => n + d.tasks.length, 0);
  const done = DAILY_TRACKS.reduce((n, d) => n + d.tasks.filter(t => progress.completedTasks.includes(t.id)).length, 0);
  const pct = Math.round((done / allTasks) * 100);
  $('#track-summary').innerHTML = `
    <div class="prog-ring summary-ring" style="--p:${pct}%"><span class="prog-inner">${pct}%</span></div>
    <div><h3>${done} of ${allTasks} tasks complete</h3><p>Complete all tasks in a day to unlock the next track. Many tasks complete automatically as you train.</p></div>
    <span class="pill" style="margin-left:auto">${progress.stats.tracksCompleted}/7 DAYS COMPLETE</span>`;

  $('#track-grid').innerHTML = DAILY_TRACKS.map(day => {
    const unlocked = isDayUnlocked(day.day);
    const dayDone = day.tasks.filter(t => progress.completedTasks.includes(t.id)).length;
    const complete = dayDone === day.tasks.length;
    return `<div class="track-card ${unlocked ? '' : 'locked'} ${unlocked && !complete ? 'current' : ''}">
      <div class="track-head"><span class="day-badge">${day.day}</span><div><h3>${esc(day.title)}</h3><small>${esc(day.focus)}</small></div>${complete ? '<span class="pill solved" style="margin-left:auto">✓</span>' : ''}</div>
      ${day.tasks.map(t => {
        const doneTask = progress.completedTasks.includes(t.id);
        return `<div class="track-task ${doneTask ? 'done' : ''}" data-task="${t.id}" data-day="${day.day}">
          <span class="mini-check">✓</span><span>${esc(t.text)}<small>+${t.points} pts</small></span>
        </div>`;
      }).join('')}
      <div class="track-foot"><span>${dayDone}/${day.tasks.length} tasks</span><span>${unlocked ? (complete ? 'Complete ✓' : 'In progress') : '🔒 Locked'}</span></div>
    </div>`;
  }).join('');

  $$('#track-grid .track-task').forEach(el => el.addEventListener('click', () => {
    const id = el.dataset.task;
    if (!isDayUnlocked(Number(el.dataset.day))) { toast('Track locked', 'Finish the previous day first.', '🔒'); return; }
    if (progress.completedTasks.includes(id)) return;
    const task = DAILY_TRACKS.flatMap(d => d.tasks).find(t => t.id === id);
    progress.completedTasks.push(id);
    grantPoints(task.points, `Track task: ${task.text}`);
    progress.stats.tracksCompleted = DAILY_TRACKS.filter(d => d.tasks.every(t => progress.completedTasks.includes(t.id))).length;
    commit();
    toast('Track task complete', `+${task.points} points`, '✅');
  }));
}

/* --------------------------- BADGES --------------------------- */
function renderBadges() {
  $('#badge-summary').innerHTML = `
    <div style="width:52px;height:52px;display:grid;place-items:center;border-radius:14px;font-size:24px;background:rgba(var(--gold-rgb),0.1);border:1px solid var(--border)">✧</div>
    <div><strong>${progress.badges.length} / ${BADGES.length} unlocked</strong><p>Each badge awards +15 points the moment you earn it.</p></div>
    <span class="pill" style="margin-left:auto">LEVEL ${levelOf(progress.points)} MEMBER</span>`;
  $('#badge-grid').innerHTML = BADGES.map(b => {
    const earned = progress.badges.includes(b.id);
    return `<div class="badge-card ${earned ? '' : 'locked'}">
      <div class="badge-icon">${b.icon}</div>
      <h3>${esc(b.name)}</h3>
      <p>${esc(b.desc)}</p>
      <div class="badge-status">${earned ? '✦ UNLOCKED' : 'LOCKED'}</div>
    </div>`;
  }).join('');
}

/* --------------------------- LEADERBOARD --------------------------- */
function renderLeaderboard() {
  const me = { name: progress.name, points: progress.points, avatar: (progress.name || 'M').charAt(0).toUpperCase(), title: 'You · Boardroom Member', me: true };
  const all = [...SAMPLE_PLAYERS.map(p => ({ ...p })), me].sort((a, b) => b.points - a.points);
  const myRank = all.findIndex(p => p.me) + 1;

  const order = [all[1], all[0], all[2]].filter(Boolean);
  $('#podium').innerHTML = order.map(p => {
    const rank = all.indexOf(p) + 1;
    return `<div class="podium-card ${rank === 1 ? 'first' : ''}">
      <div class="podium-rank">${rank === 1 ? '♛ CHAMPION' : rank === 2 ? '◆ SECOND' : '◇ THIRD'}</div>
      <div class="podium-avatar">${esc(p.avatar)}</div>
      <h3>${esc(p.name)}</h3><small>${esc(p.title)}</small><strong>⚡ ${p.points.toLocaleString()} pts</strong>
    </div>`;
  }).join('');

  $('#leaderboard-list').innerHTML = all.map((p, i) => `
    <div class="lb-row ${p.me ? 'me' : ''}">
      <span class="lb-rank">${i + 1}</span>
      <span class="lb-avatar">${esc(p.avatar)}</span>
      <span><span class="lb-name">${esc(p.name)}</span><br><small class="lb-title">${esc(p.title)}</small></span>
      <span class="lb-points">${p.points.toLocaleString()} pts</span>
    </div>`).join('') + `<div style="text-align:center;margin-top:16px;font-size:11px;color:var(--muted)">You are ranked <strong style="color:var(--gold-light)">#${myRank}</strong> of ${all.length}. Keep learning to climb.</div>`;
}

/* --------------------------- REFRESH / BOOT --------------------------- */
function refresh() {
  renderHeader();
  renderDashboard();
  renderChallengeGrid();
  renderPromptGrid();
  renderTracks();
  renderBadges();
  renderLeaderboard();
  renderToolLibrary();
}

function bindEvents() {
  $$('.nav-item').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.view)));
  $$('[data-goto]').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.goto)));
  $('#menu-btn').addEventListener('click', openSidebar);
  $('#sidebar-overlay').addEventListener('click', closeSidebar);
  $('#profile-btn').addEventListener('click', changeName);
  $('#top-avatar').addEventListener('click', changeName);

  $('#start-quiz-btn').addEventListener('click', () => { if (selectedDifficulty) startQuiz(selectedDifficulty); });
  $('#quiz-next').addEventListener('click', nextQuestion);
  $('#quiz-quit').addEventListener('click', () => {
    if (confirm('Exit this quiz? Your answered questions still count toward progress.')) resetQuizSetup();
  });

  $$('[data-tools-tab]').forEach(btn => btn.addEventListener('click', () => {
    const tab = btn.dataset.toolsTab;
    $$('[data-tools-tab]').forEach(b => b.classList.toggle('active', b === btn));
    $('#tools-game-panel').classList.toggle('hidden', tab !== 'game');
    $('#tools-library-panel').classList.toggle('hidden', tab !== 'library');
  }));

  $('#brief-read-btn').addEventListener('click', () => {
    if (progress.flags.briefRead) return;
    progress.flags.briefRead = true;
    commit();
    toast('Brief marked as read', 'Daily track task completed', '📖');
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeSidebar(); }
  });
}

function boot() {
  renderQuizSetup();
  renderToolLibrary();
  renderToolRoundPlaceholder();
  bindEvents();
  refresh();
  toast('Welcome to the Boardroom', 'Complete a quiz to earn your first points.', '👑');
}

function renderToolRoundPlaceholder() {
  $('#game-card').innerHTML = `<div class="game-top"><span>READY WHEN YOU ARE</span><span class="game-score">5 rounds · 12 tools</span></div>
    <div class="game-question" style="text-align:center"><div class="game-icon">✦</div><h3>Name that AI tool</h3>
    <p class="game-desc">You'll see five descriptions. Pick the right tool each time — perfect rounds earn a +20 bonus.</p>
    <div class="game-actions" style="justify-content:center"><button class="btn btn-gold" id="start-game" style="margin-top:24px">Start Game →</button></div></div>`;
  $('#start-game')?.addEventListener('click', startToolGame);
}

boot();
