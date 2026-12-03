/**
 * Abdullah Ejaz — booking backend (Google Apps Script, free)
 * ------------------------------------------------------------------
 * • GET  ?action=busy&from=<ms>&to=<ms>  → your busy times (so booked slots disappear on the site)
 * • POST {booking JSON}                  → creates a Google Calendar event with a Google Meet link,
 *                                          invites the client, emails YOU, emails the CLIENT a confirmation
 * • sendReminders() (runs every 15 min)  → emails clients 24 h and 1 h before their call
 *
 * Setup steps are in SETUP.md. After editing, use Deploy → Manage deployments → Edit → New version.
 */
const CONFIG = {
  calendarId: 'primary',                          // your main Google Calendar
  ownerEmail: 'abdullahejaz.tech2003@gmail.com',  // where new-booking alerts go (same account as the calendar)
  ownerName: 'Abdullah Ejaz',
  ownerTimeZone: 'Asia/Karachi',
  whatsapp: '923165252359',
  website: 'https://YOUR-USERNAME.github.io/',    // optional, used in emails
  addMeetLink: true,
  reminderHours: [24, 1],                         // reminder emails before the call
  allowedDurations: [30, 60],
  minNoticeHours: 3,
  daysAhead: 60,
  maxBookingsPerEmailPerDay: 3,
};

/* ------------------------------------------------------------------ HTTP */
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'busy') {
      const now = Date.now();
      const from = Math.max(Number(p.from) || now, now - 864e5);
      const to = Math.min(Number(p.to) || now + CONFIG.daysAhead * 864e5, now + (CONFIG.daysAhead + 7) * 864e5);
      return json_({ ok: true, busy: busy_(from, to) });
    }
    return json_({ ok: true, service: 'booking', time: Date.now() });
  } catch (err) {
    return json_({ ok: false, error: 'server', message: String(err) });
  }
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad_request' }); }

  // --- validation -------------------------------------------------------
  if (d.company_hp) return json_({ ok: true, spam: true });            // honeypot field filled = bot
  const name = clean_(d.name, 100), email = clean_(d.email, 200).toLowerCase();
  const site = clean_(d.site, 200), topic = clean_(d.topic, 60), notes = clean_(d.notes, 2000);
  const tz = clean_(d.tz, 60) || CONFIG.ownerTimeZone;
  const start = Number(d.start), duration = Number(d.duration);
  const now = Date.now();
  if (!name) return json_({ ok: false, error: 'name' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json_({ ok: false, error: 'email' });
  if (CONFIG.allowedDurations.indexOf(duration) < 0) return json_({ ok: false, error: 'duration' });
  if (!start || start % (15 * 60e3) !== 0 || start < now + CONFIG.minNoticeHours * 36e5 || start > now + (CONFIG.daysAhead + 1) * 864e5)
    return json_({ ok: false, error: 'time' });
  const end = start + duration * 60e3;

  // simple rate limit per email
  const cache = CacheService.getScriptCache(), rk = 'rate_' + email;
  const count = Number(cache.get(rk) || 0);
  if (count >= CONFIG.maxBookingsPerEmailPerDay) return json_({ ok: false, error: 'limit' });

  // --- lock so two people can't grab the same slot ----------------------
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy_server' });
  try {
    const clash = busy_(start, end).some(b => b[0] < end && b[1] > start);
    if (clash) return json_({ ok: false, error: 'taken' });

    const description = [
      'Discovery call booked from your portfolio website.', '',
      'Name: ' + name, 'Email: ' + email, site ? 'Website: ' + site : '', 'Topic: ' + topic,
      notes ? '\nNotes:\n' + notes : '', '', 'Client time zone: ' + tz,
    ].filter(Boolean).join('\n');

    const resource = {
      summary: 'Discovery call: ' + name + (topic ? ' (' + topic + ')' : ''),
      description: description,
      start: { dateTime: new Date(start).toISOString(), timeZone: CONFIG.ownerTimeZone },
      end: { dateTime: new Date(end).toISOString(), timeZone: CONFIG.ownerTimeZone },
      attendees: [{ email: email, displayName: name }],
      reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 30 }, { method: 'popup', minutes: 5 }] },
      extendedProperties: { private: { booking: '1', bookerName: name, bookerEmail: email, bookerTz: tz, createdAt: String(now), reminded: '' } },
    };
    if (CONFIG.addMeetLink) resource.conferenceData = { createRequest: { requestId: Utilities.getUuid(), conferenceSolutionKey: { type: 'hangoutsMeet' } } };

    const ev = Calendar.Events.insert(resource, CONFIG.calendarId, { conferenceDataVersion: 1, sendUpdates: 'all' });
    const meet = ev.hangoutLink || '';
    cache.put(rk, String(count + 1), 21600);

    const info = { name, email, site, topic, notes, tz, start, end, duration, meet, link: ev.htmlLink };
    try { notifyOwner_(info); } catch (err) { console.error('owner mail', err); }
    try { confirmClient_(info); } catch (err) { console.error('client mail', err); }

    return json_({ ok: true, meet: meet, id: ev.id });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* -------------------------------------------------------------- reminders */
function sendReminders() {
  const now = Date.now(), maxH = Math.max.apply(null, CONFIG.reminderHours);
  const res = Calendar.Events.list(CONFIG.calendarId, {
    timeMin: new Date(now).toISOString(), timeMax: new Date(now + (maxH + 1) * 36e5).toISOString(),
    singleEvents: true, privateExtendedProperty: 'booking=1', maxResults: 100,
  });
  (res.items || []).forEach(ev => {
    if (ev.status === 'cancelled') return;
    const p = (ev.extendedProperties && ev.extendedProperties.private) || {};
    const guest = (ev.attendees || []).find(a => a.email && a.email.toLowerCase() === String(p.bookerEmail || '').toLowerCase());
    if (!guest || guest.responseStatus === 'declined') return;
    const start = new Date(ev.start.dateTime).getTime();
    const minsLeft = (start - now) / 60e3;
    const created = Number(p.createdAt || 0);
    const sent = String(p.reminded || '').split(',').filter(Boolean);
    let changed = false;
    CONFIG.reminderHours.forEach(h => {
      const key = String(h);
      if (sent.indexOf(key) >= 0) return;
      if (minsLeft > h * 60 || minsLeft <= 0) return;               // not yet due / already started
      if (created && (start - created) < h * 36e5) { sent.push(key); changed = true; return; } // booked too late for this reminder
      remindClient_({
        name: p.bookerName || guest.displayName || '', email: guest.email, tz: p.bookerTz || CONFIG.ownerTimeZone,
        start: start, end: new Date(ev.end.dateTime).getTime(), meet: ev.hangoutLink || '', hours: h,
      });
      sent.push(key); changed = true;
    });
    if (changed) {
      p.reminded = sent.join(',');
      Calendar.Events.patch({ extendedProperties: { private: p } }, CONFIG.calendarId, ev.id);
    }
  });
}

/** Run ONCE from the editor: authorises the script and creates the 15-minute reminder trigger. */
function setup() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sendReminders').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendReminders').timeBased().everyMinutes(15).create();
  const cal = Calendar.Calendars.get(CONFIG.calendarId);
  MailApp.getRemainingDailyQuota();
  console.log('Setup complete. Calendar: ' + cal.summary + '. Reminder trigger installed.');
}

/** Optional: run from the editor to send yourself a sample of every email. */
function testEmails() {
  const start = Math.ceil((Date.now() + 2 * 864e5) / 18e5) * 18e5;
  const info = { name: 'Test Client', email: CONFIG.ownerEmail, site: 'example.com', topic: 'Tracking', notes: 'Testing the booking emails.',
    tz: 'America/New_York', start: start, end: start + 18e5, duration: 30, meet: 'https://meet.google.com/xxx-xxxx-xxx', link: 'https://calendar.google.com' };
  notifyOwner_(info); confirmClient_(info); remindClient_(Object.assign({ hours: 24 }, info));
}

/* ---------------------------------------------------------------- emails */
function notifyOwner_(i) {
  const when = fmt_(i.start, CONFIG.ownerTimeZone) + ' (' + CONFIG.ownerTimeZone + ')';
  const theirs = fmt_(i.start, i.tz) + ' (' + i.tz + ')';
  const rows = [['Client', i.name], ['Email', '<a href="mailto:' + esc_(i.email) + '" style="color:#7c5cff">' + esc_(i.email) + '</a>'],
    i.site ? ['Website', esc_(i.site)] : null, ['Topic', esc_(i.topic)], ['Length', i.duration + ' minutes'],
    ['Your time', esc_(when)], ['Their time', esc_(theirs)], i.notes ? ['Notes', esc_(i.notes).replace(/\n/g, '<br>')] : null].filter(Boolean);
  MailApp.sendEmail({
    to: CONFIG.ownerEmail, replyTo: i.email, name: 'Portfolio bookings',
    subject: '📅 New booking: ' + i.name + ' · ' + fmt_(i.start, CONFIG.ownerTimeZone, 'EEE d MMM, h:mm a'),
    htmlBody: shell_('New call booked', 'Someone just booked a call with you from your portfolio.',
      table_(rows) + buttons_([[i.link, 'Open in Google Calendar'], i.meet ? [i.meet, 'Google Meet link'] : null])),
  });
}

function confirmClient_(i) {
  MailApp.sendEmail({
    to: i.email, replyTo: CONFIG.ownerEmail, name: CONFIG.ownerName,
    subject: 'Confirmed: your call with ' + CONFIG.ownerName + ' on ' + fmt_(i.start, i.tz, 'EEE d MMM'),
    htmlBody: shell_('You’re booked in, ' + esc_(first_(i.name)) + '!',
      'Thanks for booking a discovery call. A Google Calendar invite is on its way too.',
      table_([['When', esc_(fmt_(i.start, i.tz)) + '<br><span style="color:#8a84a3;font-size:12px">' + esc_(i.tz) + ' · ' + i.duration + ' minutes</span>'],
        ['Where', i.meet ? 'Google Meet' : 'I’ll send the meeting link shortly'], ['Topic', esc_(i.topic)]]) +
      buttons_([i.meet ? [i.meet, 'Join Google Meet'] : null, ['https://wa.me/' + CONFIG.whatsapp, 'Message me on WhatsApp']]) +
      '<p style="margin:22px 0 0;color:#8a84a3;font-size:13px;line-height:1.6">Need to change the time? Just reply to this email. I’ll send a reminder before we talk.</p>'),
  });
}

function remindClient_(i) {
  const soon = i.hours <= 1;
  MailApp.sendEmail({
    to: i.email, replyTo: CONFIG.ownerEmail, name: CONFIG.ownerName,
    subject: (soon ? '⏰ Starting soon: ' : 'Reminder: ') + 'your call with ' + CONFIG.ownerName + (soon ? ' in 1 hour' : ' tomorrow'),
    htmlBody: shell_(soon ? 'See you in an hour' : 'Your call is tomorrow',
      'Hi ' + esc_(first_(i.name)) + ', just a reminder about our call.',
      table_([['When', esc_(fmt_(i.start, i.tz)) + '<br><span style="color:#8a84a3;font-size:12px">' + esc_(i.tz) + '</span>'],
        ['Where', i.meet ? 'Google Meet' : 'Link in your calendar invite']]) +
      buttons_([i.meet ? [i.meet, 'Join Google Meet'] : null]) +
      '<p style="margin:22px 0 0;color:#8a84a3;font-size:13px;line-height:1.6">Can’t make it? Reply to this email and we’ll find another time.</p>'),
  });
}

/* --------------------------------------------------------------- helpers */
function busy_(from, to) {
  const r = Calendar.Freebusy.query({ timeMin: new Date(from).toISOString(), timeMax: new Date(to).toISOString(), items: [{ id: CONFIG.calendarId }] });
  const cal = r.calendars[CONFIG.calendarId] || r.calendars[Object.keys(r.calendars)[0]] || { busy: [] };
  return (cal.busy || []).map(b => [new Date(b.start).getTime(), new Date(b.end).getTime()]);
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, m => (m === '\n' ? '\n' : '')).trim().slice(0, n); }
function esc_(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function first_(n) { return String(n).split(' ')[0]; }
function fmt_(ms, tz, pattern) {
  pattern = pattern || "EEEE, d MMMM yyyy 'at' h:mm a";
  try { return Utilities.formatDate(new Date(ms), tz, pattern); }
  catch (e) { return Utilities.formatDate(new Date(ms), CONFIG.ownerTimeZone, pattern) + ' PKT'; }
}
function table_(rows) {
  return '<table role="presentation" style="width:100%;border-collapse:collapse;margin:8px 0 4px">' + rows.map(r =>
    '<tr><td style="padding:12px 0;border-bottom:1px solid #eee9fb;color:#8a84a3;font-size:12px;text-transform:uppercase;letter-spacing:.08em;width:110px;vertical-align:top">' + r[0] +
    '</td><td style="padding:12px 0;border-bottom:1px solid #eee9fb;color:#1b1530;font-size:15px;font-weight:600">' + r[1] + '</td></tr>').join('') + '</table>';
}
function buttons_(list) {
  return '<div style="margin-top:22px">' + list.filter(Boolean).map((b, k) =>
    '<a href="' + esc_(b[0]) + '" style="display:inline-block;margin:0 8px 8px 0;padding:13px 20px;border-radius:12px;font-weight:700;font-size:14px;text-decoration:none;' +
    (k === 0 ? 'background:linear-gradient(100deg,#b69cff,#7fe3ff);background-color:#b69cff;color:#0b0718' : 'background:#f3f0ff;color:#3b2f6b') + '">' + b[1] + '</a>').join('') + '</div>';
}
function shell_(title, intro, body) {
  return '<div style="background:#f6f4fc;padding:32px 14px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">' +
    '<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 12px 40px rgba(60,40,120,.12)">' +
    '<div style="padding:28px 30px;background:#0b0718;background-image:linear-gradient(120deg,#1a1236,#0b0718 60%,#2a1440)">' +
    '<div style="display:inline-block;padding:8px 10px;border-radius:10px;background:linear-gradient(100deg,#b69cff,#7fe3ff);background-color:#b69cff;color:#0b0718;font-weight:800;font-size:12px;letter-spacing:.1em">AE</div>' +
    '<h1 style="margin:18px 0 6px;color:#fff;font-size:24px;line-height:1.25">' + title + '</h1>' +
    '<p style="margin:0;color:#c9c2e6;font-size:14px;line-height:1.6">' + intro + '</p></div>' +
    '<div style="padding:22px 30px 30px">' + body + '</div>' +
    '<div style="padding:18px 30px;border-top:1px solid #eee9fb;color:#8a84a3;font-size:12px">' + CONFIG.ownerName + ' · Web development, automation & tracking</div></div></div>';
}
