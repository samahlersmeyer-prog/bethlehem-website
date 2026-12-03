# Bethlehem Lutheran Church website

Static website for Bethlehem Lutheran Church (LCMS), 3705 S. Anthony Blvd., Fort Wayne, IN.

- `index.html` is the whole site (home, Church Life, News and Our Story pages).
- `images/` holds the photos; `files/` holds the older bulletins and Messengers copied from the old site.
- `404.html` forwards old bethlehemlcms.org page addresses to the matching section.
- The This Sunday box, order of service, calendars and new bulletins come from the worship planner feed
  (`bethlehem-worship.web.app/public/this-sunday.json`), refreshed nightly. If it is down, the calendars fall back to the weekly schedule.
  A Sunday that has already passed is skipped, so Monday mornings show the coming Sunday even before the rebuild.
- The seasonal banner, home-page announcements and food bank "Current needs" are typed by the office in the planner's
  **Website** tab (Firestore `site/website`, public read) and show on the next page load. If that can't load, the
  banner in `index.html` is shown instead.
- Everything else (service times, staff, history, photos) is edited in `index.html`.
- `tools/check-site-content.js` checks the planner-fed parts against fake data (see the comment at its top).
- `LAUNCH.md` covers deploys, the old site, the livestream and weekly upkeep.

Hosted on IONOS. Every change pushed to `main` is uploaded by the **Deploy Bethlehem Website to IONOS** workflow
(GitHub Actions) and goes live in a couple of minutes. It can also be run by hand from the Actions tab.
