/* Booking calendar.
   Visitors see your available slots converted to THEIR time zone and pick one.
   • With `endpoint` set (see google-apps-script/SETUP.md) bookings go straight into your
     Google Calendar with a Meet link, you get an email, and clients get confirmation + reminders.
     Times that are busy in your Google Calendar are hidden automatically.
   • With `endpoint` empty, the request is sent to you on WhatsApp or by email instead. */
(() => {
'use strict';
const CONFIG = {
  endpoint: 'https://script.google.com/macros/s/AKfycbwkgnJoaR9PsL2l8keSI6kDL61ij77BXyAv4wcU5orNLT0fpmcRywuSEXNw4qOxWm0_/exec',                 // ← paste your Google Apps Script web app URL here (ends in /exec)
  hostUtcOffset: 5,             // Pakistan Standard Time (UTC+5, no daylight saving)
  hostLabel: 'PKT',
  workDays: [1, 2, 3, 4, 5, 6], // in your time zone: 0=Sun … 6=Sat
  dayStart: '15:00',            // first start time, your time (3 PM PKT = 10 AM UK)
  dayEnd: '26:00',              // last end time; 26:00 = 2 AM next day PKT (= 4 PM New York)
  step: 30,                     // minutes between slot start times
  minNoticeHours: 3,            // no bookings sooner than this
  daysAhead: 60,                // how far ahead people can book
  visitorHours: [8, 21],        // only show slots between 8 AM and 9 PM in the VISITOR's own time
  whatsapp: '923165252359',
  email: 'abdullahejaz.tech2003@gmail.com',
  title: 'Discovery call with Abdullah Ejaz',
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = $('#booker'); if (!root) return;

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'your time zone';
$('#book-tz').textContent = tz.replace(/_/g, ' ');

const state = { duration: 30, view: null, date: null, slot: null, topic: 'Website / Funnel', slots: new Map(), busy: [] };
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = s => s.split(':').map(Number);
const fmtTime = ms => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const fmtDate = (ms, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(ms).toLocaleDateString([], o);
const hostTime = ms => { const d = new Date(ms + CONFIG.hostUtcOffset * 3600e3); let h = d.getUTCHours(), m = d.getUTCMinutes(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${pad(m)} ${ap} ${CONFIG.hostLabel}`; };

/* ---------- build every available slot, grouped by the visitor's local date */
function buildSlots() {
  state.slots.clear();
  const now = Date.now(), off = CONFIG.hostUtcOffset;
  const hostNow = new Date(now + off * 3600e3);
  const [sh, sm] = hm(CONFIG.dayStart), [eh, em] = hm(CONFIG.dayEnd);
  for (let k = 0; k <= CONFIG.daysAhead; k++) {
    const base = Date.UTC(hostNow.getUTCFullYear(), hostNow.getUTCMonth(), hostNow.getUTCDate() + k);
    if (!CONFIG.workDays.includes(new Date(base).getUTCDay())) continue;
    for (let t = sh * 60 + sm; t + state.duration <= eh * 60 + em; t += CONFIG.step) {
      const ms = base + (t - off * 60) * 60e3;
      if (ms < now + CONFIG.minNoticeHours * 3600e3) continue;
      const endMs = ms + state.duration * 60e3;
      if (state.busy.some(b => ms < b[1] && endMs > b[0])) continue;
      const lh = new Date(ms).getHours();
      if (lh < CONFIG.visitorHours[0] || lh >= CONFIG.visitorHours[1]) continue;
      const key = keyOf(new Date(ms));
      if (!state.slots.has(key)) state.slots.set(key, []);
      state.slots.get(key).push(ms);
    }
  }
}

/* ---------- calendar */
const grid = $('#cal-grid');
function renderCal(dir) {
  const v = state.view, y = v.getFullYear(), m = v.getMonth();
  $('#cal-title').innerHTML = `${v.toLocaleDateString([], { month: 'long' })} <span>${y}</span>`;
  const first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const todayKey = keyOf(new Date());
  let html = '<i></i>'.repeat(first);
  for (let d = 1; d <= days; d++) {
    const key = `${y}-${pad(m + 1)}-${pad(d)}`, ok = state.slots.has(key);
    html += `<button type="button" class="day${ok ? ' ok' : ''}${key === todayKey ? ' today' : ''}${key === state.date ? ' sel' : ''}" data-key="${key}" ${ok ? '' : 'disabled'} aria-label="${new Date(y, m, d).toDateString()}${ok ? ', available' : ''}"><span>${d}</span></button>`;
  }
  grid.innerHTML = html;
  if (dir) { grid.classList.remove('flip-next', 'flip-prev'); void grid.offsetWidth; grid.classList.add(dir > 0 ? 'flip-next' : 'flip-prev'); }
  const keys = [...state.slots.keys()].sort(), firstK = keys[0], lastK = keys[keys.length - 1];
  const mKey = `${y}-${pad(m + 1)}`;
  $('#cal-prev').disabled = !firstK || firstK.slice(0, 7) >= mKey;
  $('#cal-next').disabled = !lastK || lastK.slice(0, 7) <= mKey;
}
grid.addEventListener('click', e => {
  const b = e.target.closest('.day.ok'); if (!b) return;
  state.date = b.dataset.key;
  $$('.day.sel', grid).forEach(x => x.classList.remove('sel')); b.classList.add('sel');
  setTimeout(() => { renderSlots(); go(2); }, 220);
});
$('#cal-prev').addEventListener('click', () => { state.view = new Date(state.view.getFullYear(), state.view.getMonth() - 1, 1); renderCal(-1); });
$('#cal-next').addEventListener('click', () => { state.view = new Date(state.view.getFullYear(), state.view.getMonth() + 1, 1); renderCal(1); });

/* ---------- slots */
function renderSlots() {
  const list = state.slots.get(state.date) || [];
  const [y, m, d] = state.date.split('-').map(Number);
  $('#slot-title').textContent = fmtDate(new Date(y, m - 1, d).getTime());
  const groups = { Morning: [], Afternoon: [], Evening: [] };
  list.forEach(ms => { const h = new Date(ms).getHours(); (h < 12 ? groups.Morning : h < 17 ? groups.Afternoon : groups.Evening).push(ms); });
  let i = 0;
  $('#slots').innerHTML = Object.entries(groups).filter(([, a]) => a.length).map(([g, a]) =>
    `<div class="slot-group"><p>${g}</p><div>${a.map(ms => `<button type="button" class="slot" style="--i:${i++}" data-ms="${ms}">${fmtTime(ms)}</button>`).join('')}</div></div>`
  ).join('') || '<p class="no-slots">No times left on this day. Pick another date.</p>';
}
$('#slots').addEventListener('click', e => {
  const b = e.target.closest('.slot'); if (!b) return;
  state.slot = +b.dataset.ms;
  $$('.slot', $('#slots')).forEach(x => x.classList.toggle('on', x === b));
  const end = state.slot + state.duration * 60e3;
  $('#picked').innerHTML = `<span class="picked-ico">◷</span><div><b>${fmtDate(state.slot)}</b><span>${fmtTime(state.slot)} – ${fmtTime(end)} · ${state.duration} min</span><em>${hostTime(state.slot)} for Abdullah</em></div>`;
  setTimeout(() => go(3), 220);
});
$$('.type').forEach(b => b.addEventListener('click', () => {
  state.duration = +b.dataset.min;
  $$('.type').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  $('#book-duration').textContent = `${state.duration} minutes`;
  buildSlots();
  if (!state.slots.has(state.date)) { state.date = null; renderCal(); go(1); return; }
  renderSlots();
}));
$$('.topic').forEach(b => b.addEventListener('click', () => {
  state.topic = b.textContent;
  $$('.topic').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
}));

/* ---------- steps */
function go(n) {
  $$('.book-panel', root).forEach(p => p.classList.toggle('is-active', +p.dataset.step === n));
  $$('.book-steps li', root).forEach((li, i) => { li.classList.toggle('on', i < n); li.classList.toggle('cur', i === n - 1); });
  const top = root.getBoundingClientRect().top;
  if (top < 0) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
$$('.book-back', root).forEach(b => b.addEventListener('click', () => go(+b.dataset.go)));

/* ---------- live availability from Google Calendar */
const sync = $('#cal-sync');
function setSync(t, cls) { if (sync) { sync.textContent = t; sync.className = 'sync ' + (cls || ''); } }
async function fetchBusy() {
  if (!CONFIG.endpoint) return;
  setSync('Checking live availability…', 'wait');
  try {
    const now = Date.now();
    const r = await fetch(`${CONFIG.endpoint}?action=busy&from=${now}&to=${now + (CONFIG.daysAhead + 1) * 864e5}`);
    const j = await r.json();
    if (!j.ok) throw new Error(j.error);
    state.busy = j.busy || [];
    buildSlots();
    if (state.date && !state.slots.has(state.date)) state.date = null;
    renderCal();
    if (state.date) renderSlots();
    setSync('Synced with Google Calendar', 'live');
  } catch (e) { console.warn('Availability check failed', e); setSync(''); }
}

/* ---------- submit */
const hasApi = !!CONFIG.endpoint;
const btnMain = $('#book-form [data-via=wa]'), btnAlt = $('#book-form [data-via=mail]');
if (hasApi) {
  btnMain.dataset.via = 'api'; btnMain.querySelector('span').textContent = 'Confirm booking'; btnMain.querySelector('i').textContent = '→';
  btnAlt.dataset.via = 'wa'; btnAlt.querySelector('span').textContent = 'Send on WhatsApp instead'; btnAlt.querySelector('i').textContent = '↗';
}
let via = hasApi ? 'api' : 'wa';
$$('#book-form [type=submit]').forEach(b => b.addEventListener('click', () => { via = b.dataset.via; }));

function messageText(d) {
  const when = `${fmtDate(state.slot, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, ${fmtTime(state.slot)} (${tz})`;
  const details = [`Name: ${d.name}`, `Email: ${d.email}`, d.site && `Website: ${d.site}`, `Topic: ${state.topic}`, d.notes && `Notes: ${d.notes}`].filter(Boolean);
  return { when, text: [`Hi Abdullah, I'd like to book a ${state.duration}-min discovery call.`, '', `Date: ${when}`, `Pakistan time: ${hostTime(state.slot)}`, '', ...details].join('\n') };
}
function gcalLink() {
  const z = ms => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(CONFIG.title)}&dates=${z(state.slot)}/${z(state.slot + state.duration * 60e3)}&details=${encodeURIComponent(`Topic: ${state.topic}\nWhatsApp: +${CONFIG.whatsapp}\nEmail: ${CONFIG.email}`)}`;
}
function showDone(d, api) {
  const g = $('#gcal');
  if (api) {
    $('#done-title').textContent = "You're booked!";
    $('#done-text').textContent = `${fmtDate(state.slot)} at ${fmtTime(state.slot)}. A calendar invite${api.meet ? ' with your Google Meet link' : ''} and a confirmation are on their way to ${d.email}. You'll get a reminder before the call.`;
    if (api.meet) { g.href = api.meet; g.querySelector('span').textContent = 'Open Google Meet link'; g.querySelector('i').textContent = '↗'; g.hidden = false; }
    else g.hidden = true;
  } else {
    $('#done-title').textContent = 'Request sent';
    $('#done-text').textContent = `${fmtDate(state.slot)} at ${fmtTime(state.slot)}. I'll confirm and send the meeting link to ${d.email}.`;
    g.href = gcalLink(); g.querySelector('span').textContent = 'Add to Google Calendar'; g.querySelector('i').textContent = '＋'; g.hidden = false;
  }
  go(4);
}

$('#book-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, err = $('#form-error');
  const d = { name: f.name.value.trim(), email: f.email.value.trim(), site: f.site.value.trim(), notes: f.notes.value.trim(), company_hp: f.company_hp ? f.company_hp.value : '' };
  if (!d.name) { err.textContent = 'Please add your name.'; f.name.focus(); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { err.textContent = 'Please add a valid email address.'; f.email.focus(); return; }
  err.textContent = '';
  const { when, text } = messageText(d);

  if (via === 'api') {
    btnMain.disabled = btnAlt.disabled = true; btnMain.classList.add('loading'); btnMain.querySelector('span').textContent = 'Booking…';
    try {
      // text/plain body = "simple request", so no CORS preflight is needed for Apps Script
      const r = await fetch(CONFIG.endpoint, { method: 'POST', body: JSON.stringify({ ...d, topic: state.topic, start: state.slot, duration: state.duration, tz }) });
      const j = await r.json();
      if (j.ok) { showDone(d, j); return; }
      const msg = {
        taken: 'Sorry, someone just booked that time. Please pick another slot.',
        time: 'That time is no longer available. Please pick another slot.',
        limit: 'You already have a few bookings today. Please message me on WhatsApp instead.',
        email: 'Please check your email address.', name: 'Please add your name.',
      }[j.error] || 'Something went wrong. Please try again, or use WhatsApp instead.';
      err.textContent = msg;
      if (j.error === 'taken' || j.error === 'time') { await fetchBusy(); setTimeout(() => go(state.slots.has(state.date) ? 2 : 1), 1400); }
    } catch (ex) {
      err.textContent = "Couldn't reach the booking server. Please try again, or use WhatsApp instead.";
    } finally {
      btnMain.disabled = btnAlt.disabled = false; btnMain.classList.remove('loading'); btnMain.querySelector('span').textContent = 'Confirm booking';
    }
    return;
  }
  if (via === 'wa') window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  else location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(`Call request: ${when}`)}&body=${encodeURIComponent(text)}`;
  showDone(d, null);
});
$('#book-again').addEventListener('click', () => { state.date = state.slot = null; $('#book-form').reset(); renderCal(); go(1); });

/* ---------- init */
buildSlots();
const firstKey = [...state.slots.keys()].sort()[0];
const fd = firstKey ? new Date(firstKey + 'T12:00') : new Date();
state.view = new Date(fd.getFullYear(), fd.getMonth(), 1);
renderCal();
fetchBusy();
})();
