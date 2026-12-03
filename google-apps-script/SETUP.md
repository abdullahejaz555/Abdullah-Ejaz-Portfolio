# Connect the booking calendar to Google Calendar (about 10 minutes, free)

What you get once connected:
- Every booking is added to your Google Calendar with a Google Meet link, and the client gets a calendar invite.
- You get an email for every new booking.
- The client gets a confirmation email, plus reminder emails 24 hours and 1 hour before the call.
- Times you're busy in Google Calendar (including booked calls) disappear from the website automatically.

## 1. Create the script
1. Sign in to **abdullahejaz.tech2003@gmail.com** (the account whose calendar you want to use), and open https://script.google.com. If you have several Google accounts open, check the account picture in the top-right corner.
2. Click **New project** and rename it to **Portfolio Booking**.
3. Delete everything in `Code.gs` and paste in the contents of **Code.gs** from this folder.
4. Check the `CONFIG` block at the top (your email, time zone, reminder hours).

## 2. Turn on the Google Calendar service
1. In the left sidebar, click **Services ＋**.
2. Choose **Google Calendar API**, then click **Add**. It must appear as `Calendar`.

## 3. Authorise it and install the reminders
1. In the function dropdown at the top, choose **setup**, then click **Run**.
2. Click **Review permissions**, choose your account, then **Advanced → Go to Portfolio Booking (unsafe) → Allow**.
   Google shows the "unsafe" warning for any script you write yourself. It only runs in your account.
3. Optional: run **testEmails** to receive a sample of all three emails in your inbox.

## 4. Publish it as a web app
1. Click **Deploy → New deployment**, click the ⚙ icon and choose **Web app**.
2. Set **Execute as: Me** and **Who has access: Anyone**.
3. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.

## 5. Connect the website
In `booking.js`, paste the URL into the CONFIG block:

    endpoint: 'https://script.google.com/macros/s/XXXXXXXX/exec',

Commit and push. The calendar now shows "Synced with Google Calendar", and bookings go straight into your calendar.

## Making changes later
After you edit Code.gs, go to **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**.
The URL stays the same.

## Good to know
- Free Gmail accounts can send about 100 emails a day through Apps Script. That's plenty for booking alerts.
- To cancel a call, delete the event in Google Calendar and choose to notify the guest. Reminders stop automatically.
  Reminders also stop if the client declines the invite.
- Keep the opening hours in `booking.js` and your real Google Calendar in step: the website only offers the hours
  you set there, and then hides anything that's busy in your calendar.
