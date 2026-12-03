# Abdullah Ejaz Portfolio V8

Upload index.html, styles.css, script.js, scene.js and the tools folder to the repository root.
Keep your existing assets folder (assets/abdullah-ejaz.png is still used). GitHub Pages: main / (root).

## What's new
- Full-screen Three.js 3D scene (iridescent morphing core, wire shell, orbit rings, particle galaxy)
  that reacts to the mouse and travels across the page as you scroll.
- Smooth scrolling (Lenis) and scroll-driven animations (GSAP ScrollTrigger): split-line headline
  reveals, word-by-word statement highlight, 3D card flip-ins, timeline line drawing, velocity skew marquee.
- Preloader, custom cursor, magnetic buttons, 3D tilt + glare cards, auto-hiding glass navbar.
- Project cards are now browser-window mockups showing each site's real homepage; hovering
  scrolls the screenshot and tilts the card.
- "Motion on/off" button and prefers-reduced-motion are respected everywhere.

## Project banners (screenshots)
By default banners load live from WordPress mShots (free, no key). The first visit can take
a few seconds per site while mShots generates them; after that they are cached.

For instant, permanent banners, generate local screenshots once:
    npm i -D playwright && npx playwright install chromium
    node tools/capture-screenshots.mjs
Then commit the new assets/shots folder (images + manifest.json). The site uses them automatically.

## V6.1 additions
- Pinned horizontal 3D "Featured work" gallery (edit the FEATURED list at the top of script.js).
- Sticky stacking service cards with animated 3D illustrations.
- Aurora colour lighting, cursor spotlight, animated gradient borders, glowing 3D halo, giant footer name.

## V7 — new theme + booking calendar
- New lavender / cyan / pink theme across the site and the 3D scene.
- "Book a call" section (booking.js): visitors pick a date and time shown in their own time zone,
  fill in their details, and the request reaches you on WhatsApp or by email. They get an
  "Add to Google Calendar" button. No backend needed, so it works on GitHub Pages.
- Change your hours, working days and notice period in the CONFIG block at the top of booking.js.
- Bookings are requests: confirm each one and send the meeting link yourself.

## V8 — Google Calendar, email alerts, reminders, bubble cards
- google-apps-script/: a free backend that runs in your Google account. Follow google-apps-script/SETUP.md,
  then paste the web app URL into `endpoint` at the top of booking.js. Once connected:
  bookings go into Google Calendar with a Meet link, you get an email, clients get a confirmation
  plus reminders 24 h and 1 h before, and your busy times disappear from the site.
- Until `endpoint` is set, the calendar keeps working through WhatsApp and email as before.
- Project cards redesigned as floating glass "bubble" cards.
