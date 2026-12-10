/* Site settings. This is the only file to edit to change the booking calendar.

   BOOKING_URL   The page shown inside the "Book a meeting" section.
                 - Google Calendar appointment schedule: the address inside the
                   embed code Google gives you (Calendar > your booking page >
                   Share > "Website embed"). It starts with
                   https://calendar.google.com/calendar/appointments/schedules/
                 - Calendly or Cal.com: your event link, e.g.
                   https://calendly.com/your-name/30min
                 Leave it "" to show the placeholder with the email button.
   BOOKING_LINK  The short share link, opened in a new tab by the
                 "Open in Google Calendar" button. Optional.                    */
window.SITE_CONFIG = {
  BOOKING_URL: "https://calendar.google.com/calendar/appointments/schedules/AcZssZ1oFrN-VcVQJOMFCtxGdQpRScYOs1Uu5GnVbliHZp8wgl3btL9Fs9SVp4y5mhqbfoumwUwC-xA5?gv=true",
  BOOKING_LINK: "https://calendar.app.google/KdTVsNQo8w34Y8wRA",
  EMAIL: "mohamed.azouz@torontomu.ca",
  TIME_ZONE: "America/Los_Angeles",
  PLACE: "San Jose, CA",
  WORK_HOURS: [9, 18] // local hours, Monday to Friday, used for the availability hint
};
