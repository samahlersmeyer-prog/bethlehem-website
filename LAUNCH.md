# Running blcfw.org

The site is live at **https://www.blcfw.org** on IONOS Web Hosting. Luke manages the IONOS account.

## How changes go live
- Push to `main` on GitHub. The **Deploy Bethlehem Website to IONOS** workflow (`.github/workflows/deploy.yml`)
  uploads `index.html`, `404.html`, `robots.txt`, `.htaccess`, the icons, `images/`, `media/` and `files/` over SFTP
  to `/public/bethlehem-live/`. It takes under a minute. It can also be run by hand from the Actions tab.
- The SFTP login and host key are repository secrets (`SFTP_HOST`, `SFTP_USERNAME`, `SFTP_PASSWORD`,
  `SFTP_KNOWN_HOSTS`). If IONOS changes the server key, run **Check IONOS SSH Host Key** and update `SFTP_KNOWN_HOSTS`.
- The upload never deletes anything on IONOS. A file removed from the repo stays on the server until removed there.
- `.htaccess` sends `http://` and the bare `blcfw.org` to `https://www.blcfw.org`.

## Old site (bethlehemlcms.org)
- [x] Old bulletins and Messengers copied into `files/` (BULLETINS and MESSENGER), linked from the News page.
- [x] Old `.cfm` page addresses forward to the matching section through `404.html`.
- [ ] Church email still uses @bethlehemlcms.com. Before cancelling anything on the old domain, move email
      (or keep the domain's MX, TXT/SPF/DKIM records exactly as they are) and send a test message.

## Livestream
- Set `YT_CHANNEL` in `index.html` to the church's YouTube channel ID (starts with `UC`). During the Sunday 9:00
  service the Visit page then plays the stream. Left empty, the site points to Facebook.

## Weekly upkeep (no code)
- **This Sunday, order of service and calendar** update themselves every night from the worship planner.
  The order of service appears once Pastor Ben marks the weekend final.
- **Bulletin:** Akasha pastes the Canva public view link into the weekend's **Website** card in the planner.
  It shows up on the site the next morning, or right away with **Publish now**.
- **The Messenger:** Akasha pastes its Canva link into the **Website** card on the first weekend of the month.
- **Seasonal banner, announcements, food bank needs:** the planner's **Website** tab → Save to website.
  Live on the next page load. Announcements come down by themselves after their "Show until" date.
