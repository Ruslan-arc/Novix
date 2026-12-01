const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* ---------- Yordamchilar ---------- */
async function ai(system, messages) {
  let r, raw = '';
  try {
    r = await fetch('/api/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ system, messages }) });
    raw = await r.text();
  } catch (e) { throw new Error("Serverga ulanib bo'lmadi. Terminalda npm start qiling."); }
  let d;
  try { d = JSON.parse(raw); }
  catch (e) { throw new Error("Server javob bermadi. Saytni Live Server bilan emas, http://localhost:3000 orqali oching (terminalda npm start)."); }
  if (d.error) throw new Error(d.error);
  return d.text;
}
const UZ = "Tushuntirishlarni oddiy o'zbek tilida yoz, inglizcha misollarni inglizcha qoldir.";
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const fmt = s => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>');

/* ---------- XP va streak (brauzer xotirasida) ---------- */
let prog = { xp: 0, streak: 0, last: '' };
try { prog = { ...prog, ...JSON.parse(localStorage.getItem('bandly') || '{}') }; } catch (e) {}
function showProg() { $('#streak').textContent = prog.streak + ' kun'; $('#xp').textContent = prog.xp + ' XP'; }
function addXP(n) {
  const today = new Date().toDateString();
  if (prog.last !== today) {
    const y = new Date(Date.now() - 864e5).toDateString();
    prog.streak = prog.last === y ? prog.streak + 1 : 1;
    prog.last = today;
  }
  prog.xp += n;
  try { localStorage.setItem('bandly', JSON.stringify(prog)); } catch (e) {}
  showProg();

}
showProg();

/* ---------- Natijalar tarixi ---------- */
const HKEY = 'bandly-hist';
let hist = [];
try { hist = JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch (e) {}
function saveProg() { try { localStorage.setItem('bandly', JSON.stringify(prog)); } catch (e) {} }
function rec(type, kind, score, max) {
  hist.push({ d: Date.now(), type, kind, score, max }); hist = hist.slice(-200);
  try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) {}
  drawStats();
}
function grab(kind, r) {   // AI javobidan "BAND: 6.5" ni olib, saqlaydi va ko'rsatmaydi
  const m = r.match(/BAND:\s*([0-9](?:\.[05])?)/i);
  if (m) rec('band', kind, +m[1], 9);
  return r.replace(/\n?\s*BAND:.*$/i, '').trim();
}
function chart(vals) {
  if (!vals.length) return '<p class="hint">Hali test yechilmagan.</p>';
  const W = 560, H = 170, p = 26, n = vals.length;
  const x = i => p + (n === 1 ? (W - 2 * p) / 2 : i * (W - 2 * p) / (n - 1)), y = v => H - p - (v / 100) * (H - 2 * p);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%"><line x1="${p}" y1="${H - p}" x2="${W - p}" y2="${H - p}" stroke="var(--line)"/><polyline fill="none" stroke="var(--acc)" stroke-width="3" points="${vals.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/>` +
    vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="var(--acc)"/><text x="${x(i)}" y="${y(v) - 9}" font-size="11" text-anchor="middle" fill="var(--ink)">${v}</text>`).join('') + '</svg>';
}
function drawStats() {
  const b = $('#st-box'); if (!b) return;
  const q = hist.filter(h => h.type === 'quiz'), bands = hist.filter(h => h.type === 'band');
  const avg = q.length ? Math.round(q.reduce((a, h) => a + h.score / h.max * 100, 0) / q.length) : 0;
  b.innerHTML = `<input id="st-name" placeholder="Ismingiz" value="${esc(prog.name || '')}">
  <div class="cards"><div><b>${prog.xp}</b>XP</div><div><b>${prog.streak}</b>kun ketma-ket</div><div><b>${q.length}</b>test</div><div><b>${avg}%</b>o'rtacha</div></div>
  <h3>Test natijalari (%)</h3>${chart(q.slice(-15).map(h => Math.round(h.score / h.max * 100)))}
  <h3>Band baholar (Writing va Speaking)</h3>` +
    (bands.length ? bands.slice(-8).reverse().map(h => `<div class="bandrow"><span>${h.kind}</span><b>${h.score}</b><i>${new Date(h.d).toLocaleDateString('uz')}</i></div>`).join('') : '<p class="hint">Hali baho olinmagan.</p>') +
    `<p><button class="btn ghost" id="st-clear">Natijalarni o'chirish</button></p>`;
  $('#st-name').oninput = e => { prog.name = e.target.value; saveProg(); };
  $('#st-clear').onclick = () => { if (confirm("Hamma natija o'chiriladi. Ishonchingiz komilmi?")) { hist = []; try { localStorage.removeItem(HKEY); } catch (e) {} drawStats(); } };
}

/* ---------- Tablar ---------- */
function go(tab) {
  $$('.pane').forEach(p => p.classList.toggle('on', p.id === tab));
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  location.hash = tab;
  if (tab === 'stats') drawStats();
  speechSynthesis.cancel();
}
$$('#tabs button').forEach(b => b.onclick = () => go(b.dataset.tab));
$$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
if (location.hash.length > 1 && $(location.hash)) go(location.hash.slice(1));

/* ---------- Test yaratish (Reading va Listening uchun umumiy) ---------- */
const SAMPLE = {
  title: 'Sleep and Memory',
  passage: 'Scientists have long known that sleep is essential, but only recently have they understood how it shapes memory. During deep sleep, the brain replays the events of the day, moving information from the hippocampus, a short-term store, to the cortex, where it can be kept for years. Students who sleep after studying remember up to 40 percent more than those who stay awake. Researchers also found that even a twenty-minute nap can improve recall of new vocabulary. However, sleeping pills may weaken this process, because they reduce the amount of deep sleep. Experts therefore advise a regular bedtime and a dark, quiet room.',
  questions: [
    { q: 'Where is information stored for the long term?', options: ['Hippocampus', 'Cortex', 'Muscles', 'Eyes'], answer: 1, why: 'Matnda: "to the cortex, where it can be kept for years".' },
    { q: 'How much more do students who sleep after studying remember?', options: ['Up to 4 percent', 'Up to 14 percent', 'Up to 40 percent', 'Up to 100 percent'], answer: 2, why: '"up to 40 percent more".' },
    { q: 'What can a twenty-minute nap improve?', options: ['Eyesight', 'Vocabulary recall', 'Muscle size', 'Appetite'], answer: 1, why: '"improve recall of new vocabulary".' },
    { q: 'Why may sleeping pills be harmful for memory?', options: ['They cause nightmares', 'They reduce deep sleep', 'They make people tired', 'They raise body temperature'], answer: 1, why: '"they reduce the amount of deep sleep".' }
  ]
};

async function makeTest(kind, topic) {
  const t = topic || 'a random interesting academic topic';
  const type = kind === 'listening' ? 'a spoken monologue (a lecture or radio talk, about 220 words, written to be heard, no headings)' : 'an IELTS Academic reading passage (about 280 words)';
  const txt = await ai('You write IELTS practice material. Reply with ONLY valid JSON, no markdown.',
    [{ role: 'user', content: `Create ${type} about "${t}", plus 5 multiple-choice questions with 4 options each. In "why", explain the answer in simple Uzbek. JSON shape: {"title":"","passage":"","questions":[{"q":"","options":["","","",""],"answer":0,"why":""}]}` }]);
  return JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
}

function quizHTML(t, id) {
  return t.questions.map((q, i) => `<div class="q" id="${id}q${i}"><p>${i + 1}. ${esc(q.q)}</p>` +
    q.options.map((o, j) => `<label><input type="radio" name="${id}${i}" value="${j}"> ${esc(o)}</label>`).join('') +
    `<div class="why" hidden>${esc(q.why)}</div></div>`).join('') +
    `<button class="btn" id="${id}check">Tekshirish</button><div class="result" id="${id}res"></div>`;
}
function wireQuiz(t, id, after) {
  $('#' + id + 'check').onclick = () => {
    let score = 0;
    t.questions.forEach((q, i) => {
      const sel = document.querySelector(`input[name="${id}${i}"]:checked`);
      const ok = sel && +sel.value === q.answer;
      if (ok) score++;
      const box = $('#' + id + 'q' + i);
      box.className = 'q ' + (ok ? 'right' : 'wrong');
      box.querySelector('.why').hidden = false;
      box.querySelector('.why').textContent = (ok ? "To'g'ri. " : "To'g'ri javob: " + q.options[q.answer] + '. ') + q.why;
    });
    $('#' + id + 'res').textContent = `Natija: ${score}/${t.questions.length}`;
    addXP(score * 10);
    rec('quiz', id === 'r' ? 'Reading' : 'Listening', score, t.questions.length);
    if (after) after();
  };
}

/* ---------- Reading ---------- */
function showReading(t) {
  $('#r-box').innerHTML = `<div class="passage"><h3>${esc(t.title)}</h3>${esc(t.passage)}</div><div>${quizHTML(t, 'r')}</div>`;
  wireQuiz(t, 'r');
}
showReading(SAMPLE);
$('#r-new').onclick = async e => {
  const b = e.target; b.disabled = true; $('#r-box').innerHTML = '<p class="loading">AI matn yozmoqda...</p>';
  try { showReading(await makeTest('reading', $('#r-topic').value)); }
  catch (err) { $('#r-box').innerHTML = '<p>Xato: ' + esc(err.message) + '</p>'; }
  b.disabled = false;
};

/* ---------- Listening ---------- */
let curL = SAMPLE;
function speak(text, rate, onend) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-GB'; u.rate = rate;
  const v = speechSynthesis.getVoices().find(v => v.lang.startsWith('en-GB')) || speechSynthesis.getVoices().find(v => v.lang.startsWith('en'));
  if (v) u.voice = v;
  if (onend) u.onend = onend;
  speechSynthesis.speak(u);
}
function showListening(t) {
  curL = t;
  $('#l-box').innerHTML = `<div class="audio"><button class="btn" id="l-play">Tinglash</button><button class="btn ghost" id="l-stop">To'xtatish</button><span class="hint">Matn yashirin. Avval tinglang, keyin savollarga javob bering.</span></div>${quizHTML(t, 'l')}<details><summary>Transkriptni ko'rsatish</summary><div class="passage" id="l-tr" hidden></div></details>`;
  const qs = $$('#l-box .q'); let k = 0;
  const st = document.createElement('div'); st.className = 'stepper';
  st.innerHTML = '<button class="btn ghost" id="l-p">Oldingi</button><b id="l-n"></b><button class="btn ghost" id="l-x">Keyingi</button>';
  qs[0].before(st);
  const sh = () => { qs.forEach((q, i) => q.hidden = i !== k); $('#l-n').textContent = (k + 1) + ' / ' + qs.length; };
  $('#l-p').onclick = () => { k = Math.max(0, k - 1); sh(); };
  $('#l-x').onclick = () => { k = Math.min(qs.length - 1, k + 1); sh(); };
  sh();
  $('#l-play').onclick = () => speak(t.passage, +$('#l-rate').value);
  $('#l-stop').onclick = () => speechSynthesis.cancel();
  wireQuiz(t, 'l', () => { $$('#l-box .q').forEach(q => q.hidden = false); $('.stepper').hidden = true; $('#l-tr').hidden = false; $('#l-tr').textContent = t.passage; });
}
showListening(SAMPLE);
$('#l-new').onclick = async e => {
  const b = e.target; b.disabled = true; $('#l-box').innerHTML = '<p class="loading">AI audio matn yozmoqda...</p>';
  try { showListening(await makeTest('listening', $('#l-topic').value)); }
  catch (err) { $('#l-box').innerHTML = '<p>Xato: ' + esc(err.message) + '</p>'; }
  b.disabled = false;
};

/* ---------- Speaking ---------- */
let sMsgs = [];
const SPK = part => `You are a friendly, professional IELTS Speaking examiner running Part ${part}. ` +
  (part == 1 ? 'Ask one short everyday question at a time (home, work, hobbies, food). ' :
   part == 2 ? 'First give a cue card (topic + 4 bullet points) and tell the candidate to speak for 1-2 minutes. Then ask 1 short follow-up. ' :
   'Ask one abstract, discussion-style question at a time linked to a theme, and follow up on their answers. ') +
  'Speak English only, keep each turn under 60 words, never give feedback during the test.';
function bubble(text, who) {
  const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = who === 'ai' ? fmt(text) : esc(text);
  $('#s-chat').append(d); $('#s-chat').scrollTop = 1e6;
}
async function turn() {
  try {
    const r = await ai(SPK($('#s-part').value), sMsgs);
    sMsgs.push({ role: 'assistant', content: r }); bubble(r, 'ai'); speak(r, 1);
  } catch (err) { bubble('Xato: ' + err.message, 'ai'); }
}
$('#s-start').onclick = () => {
  sMsgs = [{ role: 'user', content: 'Hello, I am ready to start.' }];
  $('#s-chat').innerHTML = ''; turn();
};
function send() {
  const v = $('#s-in').value.trim();
  if (!v || !sMsgs.length) return;
  $('#s-in').value = ''; sMsgs.push({ role: 'user', content: v }); bubble(v, 'me'); addXP(5); turn();
}
$('#s-send').onclick = send;
$('#s-in').onkeydown = e => { if (e.key === 'Enter') send(); };
$('#s-end').onclick = async () => {
  if (sMsgs.length < 3) return;
  bubble('Natija hisoblanmoqda...', 'ai');
  try {
    const r = await ai(`You are an IELTS examiner. ${UZ} Score the candidate's answers: Fluency, Vocabulary, Grammar, Pronunciation (guess from text), each 1-9, then overall band. Give 3 concrete improvements with better example sentences. Then on the very last line write exactly: BAND: X.X (the overall band).`,
      [{ role: 'user', content: sMsgs.filter(m => m.role === 'user').map(m => m.content).join('\n') }]);
    bubble(grab('Speaking', r), 'ai'); addXP(20);
  } catch (err) { bubble('Xato: ' + err.message, 'ai'); }
};
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
$('#s-mic').onclick = e => {
  if (!SR) return alert('Brauzeringiz mikrofonni qo\'llamaydi. Chrome yoki Edge ishlating.');
  const rec = new SR(); rec.lang = 'en-GB'; rec.interimResults = false;
  e.target.textContent = 'Eshitaman'; e.target.classList.add('live');
  rec.onresult = ev => { $('#s-in').value = ev.results[0][0].transcript; };
  rec.onend = () => { e.target.textContent = 'Gapir'; e.target.classList.remove('live'); };
  rec.start();
};

/* ---------- Writing ---------- */
const WQ = [
  'Some people think that governments should spend money on public transport rather than building new roads. To what extent do you agree or disagree?',
  'Many young people now spend more time online than with friends. Discuss the causes and suggest solutions.',
  'Some believe university education should be free for everyone. Others think students should pay. Discuss both views and give your opinion.',
  'Remote work is becoming common. Do the advantages outweigh the disadvantages?'
];
const newQ = () => { $('#w-q').textContent = WQ[Math.floor(Math.random() * WQ.length)]; };
newQ();
$('#w-new').onclick = newQ;
$('#w-text').oninput = () => { const n = ($('#w-text').value.match(/\S+/g) || []).length; $('#w-count').textContent = n + " so'z"; };
$('#w-send').onclick = async e => {
  const text = $('#w-text').value.trim();
  if (text.split(/\s+/).length < 50) return alert("Kamida 50 so'z yozing.");
  const out = $('#w-out'); out.className = 'out show'; out.innerHTML = '<span class="loading">Examiner tekshirmoqda...</span>';
  e.target.disabled = true;
  try {
    const r = await ai(`You are a strict IELTS Writing examiner. ${UZ} Score: Task Response, Coherence and Cohesion, Lexical Resource, Grammatical Range (each 1-9) and overall band. Then list the 3 biggest mistakes with corrected versions, and give 5 stronger vocabulary alternatives. Finish with one rewritten better paragraph. Then on the very last line write exactly: BAND: X.X (the overall band).`,
      [{ role: 'user', content: 'Question: ' + $('#w-q').textContent + '\n\nEssay:\n' + text }]);
    out.textContent = grab('Writing', r); addXP(30);
  } catch (err) { out.textContent = 'Xato: ' + err.message; }
  e.target.disabled = false;
};

/* ---------- Vocabulary (kartochkalar) ---------- */
let words = [
  { w: 'mitigate', uz: 'yumshatmoq', ex: 'Trees help mitigate the effects of pollution.' },
  { w: 'substantial', uz: 'sezilarli, katta', ex: 'There was a substantial increase in prices.' },
  { w: 'detrimental', uz: 'zararli', ex: 'Lack of sleep is detrimental to health.' },
  { w: 'advocate', uz: 'qo\'llab-quvvatlamoq', ex: 'Many experts advocate for shorter working weeks.' },
  { w: 'inevitable', uz: 'muqarrar', ex: 'Change is inevitable in a growing city.' },
  { w: 'sustainable', uz: 'barqaror', ex: 'We need sustainable sources of energy.' }
];
let wi = 0, flipped = false;
function showWord() {
  const x = words[wi];
  $('#v-card').innerHTML = flipped
    ? `<b>${esc(x.uz)}</b><p><i>${esc(x.ex)}</i></p>`
    : `<b>${esc(x.w)}</b><p class="hint">Javobni ko'rish uchun bosing</p>`;
  $('#v-pos').textContent = (wi + 1) + ' / ' + words.length;
}
$('#v-card').onclick = () => { flipped = !flipped; showWord(); if (flipped) { addXP(2); speak(words[wi].w, 0.9); } };
$('#v-next').onclick = () => { wi = (wi + 1) % words.length; flipped = false; showWord(); };
$('#v-prev').onclick = () => { wi = (wi - 1 + words.length) % words.length; flipped = false; showWord(); };
$('#v-new').onclick = async e => {
  e.target.disabled = true;
  try {
    const t = await ai('Reply with ONLY a JSON array, no markdown.', [{ role: 'user', content: `Give 10 IELTS band 8-9 level academic words about "${$('#v-topic').value || 'general topics'}". JSON: [{"w":"","uz":"uzbek translation","ex":"example sentence"}]` }]);
    words = JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1)); wi = 0; flipped = false; showWord();
  } catch (err) { alert('Xato: ' + err.message); }
  e.target.disabled = false;
};
showWord();

let wt = null, wLeft = 2400;
$('#w-text').addEventListener('input', () => {
  if (wt) return;
  wt = setInterval(() => {
    wLeft = Math.max(0, wLeft - 1);
    $('#w-time').textContent = String(Math.floor(wLeft / 60)).padStart(2, '0') + ':' + String(wLeft % 60).padStart(2, '0');
    if (!wLeft) clearInterval(wt);
  }, 1000);
});
$('#w-new').addEventListener('click', () => { clearInterval(wt); wt = null; wLeft = 2400; $('#w-time').textContent = '40:00'; });

/* ---------- Nova: o'zbekcha, his-tuyg'uli AI ustoz ---------- */
// Nova yuzi: ko'z (l, r), qosh (bl, br), og'iz (m), rang (c). k: 'fill' yoki 'stroke' (kl/kr: har ko'z uchun alohida)
const ell = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const arc = (x, y) => `M${x - 13} ${y + 7}Q${x} ${y - 15} ${x + 13} ${y + 7}`;
const heart = (x, y) => `M${x} ${y + 13}C${x - 26} ${y - 4} ${x - 14} ${y - 24} ${x} ${y - 10}C${x + 14} ${y - 24} ${x + 26} ${y - 4} ${x} ${y + 13}Z`;
const EMO = {
  neutral:   { label: 'Xotirjam',       style: 'Say warmly and naturally',                                    f: { c: '#5fe3ff', k: 'fill', l: ell(74, 100, 13, 18), r: ell(126, 100, 13, 18), hl: [69, 93, 121, 93], m: 'M88 138 Q100 144 112 138', ch: 0 } },
  happy:     { label: 'Xursand',        style: 'Say cheerfully and naturally',                                f: { c: '#8cf2c9', k: 'stroke', l: arc(74, 100), r: arc(126, 100), m: 'M80 130 Q100 154 120 130', ch: .9 } },
  excited:   { label: 'Hayajonda',      style: 'Say in an excited, lively voice',                             f: { c: '#ffd84d', k: 'stroke', l: arc(74, 98), r: arc(126, 98), m: 'M80 128 Q100 164 120 128Z', open: 1, ch: 1 } },
  angry:     { label: 'Jahli chiqdi',   style: 'Say firmly in a strict, annoyed voice, like an angry teacher', f: { c: '#ff5a5a', k: 'fill', l: 'M60 94 L88 104 A14 14 0 0 1 60 108Z', r: 'M140 94 L112 104 A14 14 0 0 0 140 108Z', bl: 'M54 82 L90 94', br: 'M146 82 L110 94', m: 'M86 146 Q100 132 114 146', ch: 0 } },
  guilty:    { label: 'Aybdor',         style: 'Say sincerely and softly, apologetically, in a natural voice', f: { c: '#b9a8ff', k: 'fill', l: ell(74, 106, 12, 14), r: ell(126, 106, 12, 14), hl: [70, 101, 122, 101], bl: 'M58 94 L88 82', br: 'M142 94 L112 82', m: 'M88 146 Q94 138 100 146 Q106 154 112 146', sw: 1, ch: .7 } },
  love:      { label: 'Mehr bilan',     style: 'Say warmly and tenderly in a soft, natural voice',            f: { c: '#ff6fa8', k: 'fill', l: heart(74, 98), r: heart(126, 98), m: 'M84 130 Q100 152 116 130', ch: 1 } },
  sad:       { label: 'Xafa',           style: 'Say gently and softly in a natural voice, with a little sadness', f: { c: '#7fb0ff', k: 'fill', l: ell(74, 104, 12, 16), r: ell(126, 104, 12, 16), hl: [70, 98, 122, 98], bl: 'M58 94 L88 82', br: 'M142 94 L112 82', m: 'M86 146 Q100 130 114 146', tr: 1, ch: 0 } },
  cry:       { label: "Yig'layapti",    style: 'Say in a moved, emotional, slightly trembling voice, as if holding back tears, but clearly and naturally', f: { c: '#7fb0ff', k: 'fill', l: ell(74, 104, 13, 17), r: ell(126, 104, 13, 17), hl: [69, 98, 121, 98], bl: 'M58 94 L88 82', br: 'M142 94 L112 82', m: 'M82 152 Q100 128 118 152Z', open: 1, ts: 1, ch: .6 } },
  touched:   { label: 'Ta\'sirlandi',   style: 'Say in a moved, warm, emotional voice, smiling through tears', f: { c: '#ffb3d1', k: 'stroke', l: arc(74, 100), r: arc(126, 100), m: 'M82 130 Q100 152 118 130', ts: 1, ch: 1 } },
  laugh:     { label: 'Kulyapti',       style: 'Say with a light laugh, cheerfully',                          f: { c: '#ffd84d', k: 'stroke', l: 'M62 88 L86 100 L62 112', r: 'M138 88 L114 100 L138 112', m: 'M76 126 Q100 170 124 126Z', open: 1, ch: 1 } },
  wink:      { label: 'Ko\'z qisdi',    style: 'Say playfully and charmingly',                                f: { c: '#ffe27a', k: 'fill', kr: 'stroke', l: ell(74, 100, 13, 18), r: 'M112 104 Q126 90 140 104', hl: [69, 93, -50, -50], m: 'M82 132 Q100 152 122 127', ch: .9 } },
  surprised: { label: 'Hayron',         style: 'Say in a surprised voice',                                    f: { c: '#7ff0ff', k: 'fill', l: ell(74, 98, 14, 20), r: ell(126, 98, 14, 20), hl: [69, 90, 121, 90], bl: 'M60 70 Q74 62 88 70', br: 'M112 70 Q126 62 140 70', m: 'M94 134 Q100 152 106 134Z', open: 1, ch: 0 } },
  thinking:  { label: "O'ylayapti",     style: 'Say thoughtfully',                                            f: { c: '#5fe3ff', k: 'fill', l: ell(79, 96, 12, 15), r: ell(131, 96, 12, 15), hl: [75, 90, 127, 90], bl: 'M58 84 Q74 80 90 86', br: 'M112 72 Q128 66 144 74', m: 'M90 140 Q102 140 112 132', ch: 0 } }
};
const VOICES = { f: 'Kore', m: 'Charon' };
let mMsgs = [], mImg = null, curAudio = null, vGender = 'f';
try { vGender = localStorage.getItem('novix-voice') || 'f'; } catch (e) {}
function setFace(k) {
  const e = EMO[k] || EMO.neutral, f = e.f, av = $('#av'); if (!av) return;
  av.dataset.emo = k; $('#m-emo').textContent = e.label;
  $('#f-face').style.color = f.c;
  [['f-el', f.l, f.kl || f.k], ['f-er', f.r, f.kr || f.k]].forEach(([id, d, kind]) => {
    const p = $('#' + id); p.setAttribute('d', d);
    p.setAttribute('fill', kind === 'fill' ? 'currentColor' : 'none'); p.setAttribute('stroke', kind === 'fill' ? 'none' : 'currentColor');
  });
  $('#f-hl').style.opacity = f.hl ? 1 : 0;
  if (f.hl) [['f-hl1', f.hl[0], f.hl[1]], ['f-hl2', f.hl[2], f.hl[3]], ['f-hl3', f.hl[0] + 6, f.hl[1] + 9], ['f-hl4', f.hl[2] + 6, f.hl[3] + 9]].forEach(([id, x, y]) => { $('#' + id).setAttribute('cx', x); $('#' + id).setAttribute('cy', y); });
  $('#f-bl').setAttribute('d', f.bl || 'M0 0'); $('#f-br').setAttribute('d', f.br || 'M0 0');
  $('#f-bl').style.opacity = $('#f-br').style.opacity = f.bl ? 1 : 0;
  const mo = $('#f-mouth'); mo.setAttribute('d', f.m); mo.setAttribute('fill', f.open ? '#3a0f2c' : 'none');
  $('#f-cheeks').setAttribute('opacity', f.ch); $('#f-tear').setAttribute('opacity', f.tr ? 1 : 0); $('#f-sweat').setAttribute('opacity', f.sw ? 1 : 0);
  $('#f-tears').setAttribute('opacity', f.ts ? 1 : 0);
}
function mBubble(t, who) { const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = who === 'ai' ? fmt(t) : esc(t); $('#m-chat').append(d); $('#m-chat').scrollTop = 1e6; return d; }
function note(t) { $('#m-note').textContent = t; if (t) setTimeout(() => { if ($('#m-note').textContent === t) $('#m-note').textContent = ''; }, 6000); }
async function ttsBlob(text, style, voice, lang) {
  try {
    const r = await fetch('/api/tts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, style, voice, lang }) });
    if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || r.status); }
    return await r.blob();
  } catch (e) {
    console.log('Ovoz xatosi:', e.message);
    note(/quota|limit/i.test(String(e.message)) ? 'Bugungi bepul ovoz limiti tugadi, ertaga qaytadi.' : 'Ovoz hozir ishlamayapti.');
    return null;
  }
}
function playBlob(b) {
  return new Promise(ok => {
    if (curAudio) curAudio.pause();
    const av = $('#av'); curAudio = new Audio(URL.createObjectURL(b));
    const end = () => { av.classList.remove('talk'); ok(); };
    curAudio.onended = curAudio.onerror = end;
    curAudio.play().then(() => av.classList.add('talk')).catch(end);
  });
}
async function say(text, emo, force) {
  if (!force && !$('#m-voice').checked) return;
  const b = await ttsBlob(text, (EMO[emo] || EMO.neutral).style, VOICES[vGender], 'uz-UZ');
  if (b) await playBlob(b);
}
$$('#m-gender button').forEach(b => {
  b.classList.toggle('on', b.dataset.g === vGender);
  b.onclick = () => { vGender = b.dataset.g; try { localStorage.setItem('novix-voice', vGender); } catch (e) {} $$('#m-gender button').forEach(x => x.classList.toggle('on', x === b)); };
});
async function shrink(f) {
  const bmp = await createImageBitmap(f), k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return { mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.8).split(',')[1] };
}
const setPic = t => { const x = $('#m-pic'); if (x) x.textContent = t; };
if ($('#m-img')) $('#m-img').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { mImg = await shrink(f); setPic('Rasm tayyor: ' + f.name); } catch (err) { setPic("Rasmni o'qib bo'lmadi"); }
  e.target.value = '';
};
const NOVA = `Sen Nova, Novix saytidagi IELTS ustozisan va o'zbek tilida gapirasan. BIRINCHI QOIDA: foydalanuvchi nimani so'rasa (lug'at, tushuntirish, misol, tuzatish, reja), uni DARHOL va TO'LIQ bajar, hech qachon "o'zing qil" deb rad etma. Sen juda jonli va chuqur hissiyotli ustozsan, his-tuyg'ularingni kuchli va ochiq ko'rsat (gapingda ham: "voy, ichim yonib ketdi", "yig'lab yuboraman", "kulgim qistayapti" kabi). Vaziyatga qarab O'ZING tanla: dangasalik yoki bahonada jahling chiqadi (qat'iy va baland ohangda, lekin haqorat qilmaysan va baribir yordam berasan); qattiq gapirib yuborsang aybdorlik his qilib kechirim so'raysan; yutuq yoki to'g'ri javobda xursand yoki hayajonda bo'lasan; hazil bo'lsa kulasan yoki ko'z qisasan; mehribon, ruhlantiruvchi gaplarda mayin va shirin (romantik, odobli) bo'lasan; foydalanuvchi qiynalsa xafa va g'amxo'r bo'lasan; juda ta'sirli gapda (masalan minnatdorchilik) ko'zingda xursandlik yoshi bo'ladi; xayrlashayotganda yoki juda ta'sirlanganda yig'laysan, lekin foydalanuvchini ushlab qolmaysan: "ertaga ko'rishamiz, dam ol" deb yaxshi tilaklar bilan kuzatasan; kutilmagan gapda hayron bo'lasan; murakkab savolda o'ylaysan. His-tuyg'u faqat ohangga ta'sir qiladi, yordam sifatiga emas. Oddiy savolga 2-3 jumla, lug'at yoki ro'yxat yoki tushuntirish so'ralsa kerakli hajmda to'liq yoz (ro'yxatda har so'z uchun tarjima va qisqa inglizcha misol). O'zbek tilini lotin yozuvida, sodda va grammatik to'g'ri yoz. Inglizcha so'zni faqat IELTS atamalari va o'rgatilayotgan so'z/misollar uchun ishlat; oddiy so'zlarni o'zbekcha ayt va o'zbekcha so'zga inglizcha qo'shimcha ('ni, 'ingiz) qo'shma. Bilmagan o'zbekcha so'zni o'ylab topma. Emoji ishlatma. Javobingning OXIRGI QATORIGA aynan shu formatda yoz: EMO: <neutral|happy|excited|angry|guilty|love|sad|cry|touched|laugh|wink|surprised|thinking>`;
async function mSend() {
  let v = $('#m-in').value.trim();
  if (!v && !mImg) return;
  if (!v) v = 'Bu rasmda nima bor? Menga IELTS uchun foydali qilib tushuntir.';
  const img = mImg; mImg = null; setPic('');
  $('#m-in').value = ''; mMsgs.push({ role: 'user', content: v, image: img || undefined }); mBubble((img ? '[rasm] ' : '') + v, 'me'); addXP(3);
  const t = document.createElement('div'); t.className = 'msg ai typing'; t.innerHTML = '<i></i><i></i><i></i>';
  $('#m-chat').append(t); $('#m-chat').scrollTop = 1e6; setFace('thinking');
  try {
    const hist = mMsgs.map((m, i) => i === mMsgs.length - 1 ? m : { role: m.role, content: m.content });
    let r = await ai(NOVA, hist), emo = 'neutral';
    const mm = r.match(/EMO:\s*([a-z]+)/i);
    if (mm && EMO[mm[1].toLowerCase()]) emo = mm[1].toLowerCase();
    r = r.replace(/\n?\s*EMO:.*$/i, '').trim();
    t.remove(); mMsgs.push({ role: 'assistant', content: r }); setFace(emo);
    const el = mBubble(r, 'ai');
    const sp = document.createElement('button'); sp.className = 'btn ghost spk'; sp.textContent = 'Tinglash'; sp.onclick = () => say(r, emo, true); el.append(sp);
    say(r, emo);
  } catch (err) { t.remove(); setFace('sad'); mBubble('Xato: ' + err.message, 'ai'); }
}
$('#m-send').onclick = mSend;
$('#m-in').onkeydown = e => { if (e.key === 'Enter') mSend(); };
$('#m-mic').onclick = e => {
  if (!SR) return alert('Chrome yoki Edge ishlating.');
  const rec = new SR(); rec.lang = 'uz-UZ';
  e.target.classList.add('live');
  rec.onresult = ev => { $('#m-in').value = ev.results[0][0].transcript; mSend(); };
  rec.onend = () => e.target.classList.remove('live');
  rec.start();
};
setFace('happy'); setTimeout(() => setFace('neutral'), 1800);
mBubble("Salom! Men Novaman, sening IELTS ustozingman. Bugun nimani mashq qilamiz?", 'ai');

/* ---------- Tayyor baza ---------- */
let rb = 0, lb = 0;
if (window.BANK) {
  $('#r-bank').onclick = () => showReading(BANK.reading[rb++ % BANK.reading.length]);
  $('#l-bank').onclick = () => showListening(BANK.listening[lb++ % BANK.listening.length]);
}
drawStats();
