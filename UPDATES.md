# Updates

## New Features
- 2026-12-22: ICB runs entirely on this PC again (AWS was retired 2026-12-20). The cloud backend now uses a built-in database stored in plain files (`data/icb-db`), nothing to install. Just run `start-icb-clean.bat`; the first start installs a few packages and asks you to choose an ICB sign-in. `stop-icb-clean.bat` closes the database cleanly. Old cloud counts are not recoverable; re-enter start numbers. See `docs/ICB-LOCAL-BACKEND.md`.

- 2026-12-20: Palia Clock Christmas theme. On `/palia-clock-control.html` the Theme list now has Christmas (red and green card, gold border, twinkling lights, falling snow; the big alarm pop-up matches). It is saved on this computer in `data/clock-theme.json` (`/api/clock-theme`), so it works before the cloud release. Needs a clean ICB restart; refresh the clock layer in Meld.
- 2026-12-20: Palia Clock alarms upgrade (`/palia-clock-control.html`). Up to 500 alarms, each with its own repeat (every Palia day, every 2-24 Palia days, or once), optional weekday limits (your own timezone), colour, sound (chime, bell, beeps, silent), banner length and a Big pop-up in the middle of the screen, and a "Stay on stream until I dismiss" switch that keeps an alarm up until you dismiss it. Ringing now card on the dashboard with Snooze and Dismiss for each alarm on stream, a Test button on every alarm, and two alarms at the same time now both ring. The clock now also lists the alarms that are set, with a countdown, until they ring (switch "Show on stream until it rings" on each alarm; timers and one-time alarms are on by default; turn the whole list off or change how many show under Look & sound). The alarm list and next-ring times also work before the cloud release (they are worked out on the page). The repeat, colour, sound, pop-up and stay-on-stream options need the cloud release (alarms live in the cloud) and a clean ICB restart.
- 2026-12-20: Font colour for every tracker. Each card on the Tracker Command Center has a Font colour row (12 swatches, or type a hex like `#ffcc00`, plus Reset). Works on all four looks (framed, icon under, icon on, multi-slot cards) and shows on stream within 2 seconds, no restart. Kept on this PC (`data/card-colors.json`). On a goal card the number still turns gold once the goal is reached. Needs a clean ICB restart once.
- 2026-12-20: Amber Echo tracker now shows `collected / goal` ON the icon (animated, same look as Plant Fiber and Infected Essence) instead of under it. Goal starts at 1,000 and text size at 150%; change both on the Tracker Command Center. Counting is unchanged. Needs a clean ICB restart.
- 2026-12-20: Text size for the number on icon-over trackers (Infected Essence, Plant Fiber, Spellcrafting, Sandy Paws Presents). On the Tracker Command Center each of those cards now has a Text size row (-10% / +10% or type a percent from 25 to 500) and the stream updates within 2 seconds, no restart. Infected Essence now starts at 150%. Kept on this PC (`data/card-text.json`). Needs a clean ICB restart once.
- 2026-12-19: Plant Fiber tracker with a goal (`/plant-fiber.html`, animated). Counts every Plant Fiber you gather (Inventory gained only, counts up) and shows `collected / goal` in the middle of the fibre ring (goal starts at 1,000; change it on the Tracker Command Center). Needs a clean ICB restart and a cloud release for the new card.
- 2026-12-19: Infected Essence now has a GOAL. The number on the icon reads collected / goal (e.g. `237 / 1,000`), counts up, and turns gold when you reach it. Change the goal any time on the Tracker Command Center (Infected Essence card: "Set goal"); you can also type what you have collected so far ("Set collected"). The goal is saved on this computer. Needs a clean ICB restart and a cloud release (the card changed from a countdown to a count-up).
- 2026-12-13: Spellcrafting skill tracker (`/spellcrafting.html`, animated: the level sits on the icon). The Palia log bridge now reads skill level-ups; each Spellcrafting level-up adds 1. The game's own number is one below the level you see, so set the start number on the dashboard to your on-screen level (7 today). Needs the bridge restarted (`start-palia-bridge.bat`), a clean ICB restart and a cloud release for the new card.
- 2026-12-10: Stream To-do list. One list per game (up to 4), each with its own Meld layer (`http://127.0.0.1:8790/stream-todo.html?list=1`, `?list=2`...) and its own theme: Candy Cane Christmas, Winterlights Glow, Cozy Cabin, Gingerbread, Frosted Snowfall, Neon Holiday, Mistletoe & Gold, Valentine / Spring, Halloween Spooky or Custom colours. Fill it from the dashboard (`/stream-todo-control.html`) or from chat: `!todo add Water crops`, `!todo 1 done`, `!todo 1 undo`, `!todo 1 remove`, `!todo edit 1 text`, `!todo clear done`. `!todo2 ...` always uses list 2 and `!todo list 2` switches the plain `!todo`. Only you can use the chat commands. Finished items stay with a check mark and a line through them. Needs a clean ICB restart; no cloud release.
- 2026-12-10: Infected Essence now has the animated look too: the essence orb floats and glows with the number on the heart, and the number pops when it counts down. Add ?anim=0 to the layer address to turn the motion off. Needs a clean ICB restart.

- 2026-12-10: Sandy Paws Presents now has an animated look: the gift floats and glows with the number on the gift, and the number pops (and the gift hops) when a present is collected. Add ?anim=0 to the layer address to turn the motion off. Needs a clean ICB restart.

- 2026-12-10: New Staircase Mushroom tracker (/staircase-mushroom.html): counts Staircase Mushrooms foraged (itemtype_forage_mushroom_staircase), counting up for life, in the picture-with-number-underneath look. Needs the cloud release and a clean ICB restart.

- 2026-12-10: New Brightshroom tracker (/brightshroom.html): counts Brightshrooms foraged (itemtype_forage_mushroom_brightshroom), counting up for life, in the picture-with-number-underneath look. Needs the cloud release and a clean ICB restart.

- 2026-12-10: New Cerulean Cicada tracker (/cerulean-cicada.html): counts Cerulean Cicadas caught (item itemtype_bug_cicada_u), counting up for life, in the picture-with-number-underneath look. Needs the cloud release and a clean ICB restart; the item name still needs checking on the first real catch.

- 2026-12-09: New Sandy Paws Presents tracker (/sandy-paws-presents.html): counts Sandy Paws presents collected (itemtype_winterlights_snowmanpresent), counting up for life. Needs the cloud release and a clean ICB restart before the number shows.

- 2026-11-19: New Chappa's tracker (/chappas.html): counts chappa meat from looted kills, all 3 chappa types together, counting up for life. Needs the cloud release and a clean ICB restart before the number shows; no commits made.

- 2026-11-16: Tracker artwork position and number colour now come from this computer's config for cards the cloud already knows, so a new art swap (e.g. Infected Essence GOAL, Clay) lines up and uses dark text on light panels right after an ICB restart, without waiting for a cloud release. Counts, modes and counting rules still come from the cloud.

- 2026-11-16: New Infected Essence GOAL card art on /essence.html with the number centered on its parchment panel (dark purple text so it reads on the cream). Same file name, so the art itself needs no setup; the new number position was deployed to the cloud (both Lambda hashes verified) on 2026-11-16 and needs a normal authorized ICB restart.

- 2026-11-16: The Infected Essence card (/essence.html) is now a countdown: set an amount with Set & restock now on the Tracker Command Center and it counts down by every essence you collect until it reaches 0. Your main Infected Essence total is unchanged. Cloud definition deployed (both Lambda hashes verified) on 2026-11-16, with unit coverage; target PCs need a normal authorized restart.

- 2026-11-16: Added a Profit Tracker card (/profit-tracker.html) for a hand-entered amount. On the Tracker Command Center type the amount and press Set, or use Add / Subtract; nothing in the game log moves it and a Palia login never resets it. Big numbers shrink to fit the card box. Artwork is on Cloudinary and the cloud definition was deployed (both Lambda hashes verified) on 2026-11-16; target PCs need current source/artwork and a normal authorized restart.

- 2026-11-16: Added a Sushi tracker (token itemtype_c_sushi). It counts down from 100, one per cook line whatever the stack size; selling or eating never moves it. Page: /sushi.html, listed in search and All Pages. Artwork uploaded to Cloudinary and cloud definition deployed (both Lambda hashes verified) on 2026-11-16; target PCs need current source/artwork and a normal authorized restart, and the first real cook is unconfirmed.

- 2026-11-08: Created baby-icb-deployer for updates to the two existing ICB Lambdas, their release files and their existing runtime roles. AWS resource creation/deletion and broad account reads are not permitted. Access keys stay in ignored local .env.aws with restricted Windows permissions.

- 2026-11-08: Added a Fish Tacos tracker (token itemtype_c_fishtacos). It counts down from 100, one per cook line whatever the stack size; selling or eating never moves it. Page: /fish-tacos.html. Cloud definition deployed and verified on 2026-11-08; target PCs need current source/artwork and a normal authorized restart.

- 2026-11-02: Added stop-icb-clean.bat to stop the local ICB server and confirm port 8790 is free, with an already-stopped message and a guard against stopping unrelated apps.

- 2026-11-01: Integrated main's daily Unicorn Jar check-in and jar/cloud/unicorn size sliders. Checked-in viewers bring their full saved ticket balance; absent viewers stay out of the jar, board and draws until they chat.

- 2026-11-01: Added the categorized operator sidebar, tight fuzzy page search with keyboard suggestions, an alphabetical All Pages directory and a last-opened Recent Pages table. Home shows responsive panels of four recent tools beneath its subtitle.

- 2026-11-01: Restored 339 missing project images from Cloudinary using download-cloudinary-images.bat, including the Poke Bowl tracker artwork.
- 2026-11-01: Implemented required Cloud sign-in for all pages, overlays, artwork and feature APIs, with Windows-protected fixed 14-day remembered sessions. Deployed the cloud session update; local activation requires a normal authorized restart.

## Improvements

- 2026-11-08: Added a code-only feature release command that automatically loads .env.aws and updates existing Lambdas without Terraform. Documented this workflow for Claude, private credential transfer and deliberate key rotation; infrastructure/SQL administration stays separate.

- 2026-11-08: Made tracker delivery requirements explicit for every contributor, including Claude: navigation, Cloudinary recovery/upload verification, cloud deployment, local activation and honest pending-step reporting.

- 2026-11-04: Restored the GitHub Actions Source policy workflow after briefly disabling it. Pushes and pull requests again run architecture checks, unit tests and formatting checks; local verification remains required.

- 2026-11-01: Moved the PostgreSQL guide into database/ and the AWS guide into terraform/; updated contributor instructions, documentation references and internal links.

- 2026-11-01: Expanded database/POSTGRES.md with an alphabetical, table-by-table data inventory.

- 2026-11-01: Merged origin/main through 902ec2f into log-adjust, adapting giveaway behavior to cloud transactions and current UI folders. Kept runtime JSON/logs untracked, stopped tracking the machine-specific bridge cursor, and retained current sidebar/authentication.

- 2026-11-01: Referenced the PostgreSQL data inventory from AGENTS.md and CLAUDE.md.

- 2026-11-01: Added database/POSTGRES.md with a compact inventory of stored account, activity, feature and operational data, plus what remains outside PostgreSQL.

- 2026-11-01: Removed Home's obsolete startup/custom-link tile section and editor code; saved links remain in Connections, search and All Pages. Audited all 116 catalog pages and 30 former built-in tiles for sidebar coverage.

- 2026-11-01: Replaced the Home button wall with shared navigation across operator dashboards. Startup ordering/custom links remain in collapsed settings. Recent UI history is browser-local and account-separated; automated Meld layers are excluded.

- 2026-11-01: Clarified all 113 Home directory labels by purpose: dashboards, sign-up overlays, cooking/resource/collection trackers, widgets and connection tools. Built-in tiles use the same labels; custom names stay intact.
- 2026-11-01: Cloudinary download verified all 613 images, updated six differing files with backups and skipped 268 identical files. A second comparison found nothing left to download.
- 2026-11-01: Kept Home navigation bars only on other dashboards; Home continues using its page directory.
- 2026-11-01: Simplified login to one centered form and removed its account/sync information panel.
- 2026-11-01: Dashboard navigation now contains only Home links. Home's account button is labeled Account & sign out.
- 2026-11-01: Launchers open sign-in, restored sessions validate online, and successful login returns to the requested page. Added real Windows encryption, restart, access-gate and PostgreSQL expiry coverage.

## Bug Fixes

- 2026-11-16: Profit Tracker passes the release checks: its navigation label now ends in Tracker, E2E requires manual cards to have no log tokens instead of rejecting them, and its test file is formatted.

- 2026-11-16: Sushi now ignores periodic lockbox dumps (inventory-only events, like Fish Tacos), so storing Sushi can't lower its countdown. Added unit coverage.

- 2026-11-08: Dedicated deployment credentials override the legacy Vox profile and clear stale session tokens. The dotenv loader rejects incomplete/unsupported settings without printing credentials; routine releases no longer depend on an expiring human login.

- 2026-11-08: Restored Fish Tacos and the eight previously missing tracker originals from Cloudinary. Kept new overlay URLs reachable during cloud rollout without inventing counts; Fish Tacos ignores lockbox dumps. Added rollout, cooking transport and browser regression coverage. Deployed the cloud package and verified Fish Tacos in the authenticated production feed. Target-PC activation and first real cook remain pending.

- 2026-11-02: Countdown dashboard edits made at the same moment all save. Writes now send one at a time, and a rejected write shows one error instead of being dropped silently.

- 2026-11-02: Countdown Start buttons work again. They sent the remembered input and the start as two requests with the same revision, so the cloud rejected the start without any message. They now send one command, and a rejected timer action shows an error.

- 2026-11-01: Same-window chat can re-enter an emptied jar without a second ticket award. Earlier queued presence cannot undo an explicit clear; the 06:00 account-timezone cutoff survives DST and cold cloud contexts.

- 2026-11-01: Kept Home randomizer, connection checks and saved-link navigation working after removing the legacy tile controls.

- 2026-11-01: Search input does not mark feature forms as edited or freeze their revisions. Recent history removes duplicate visits, ignores query strings and handles corrupt/blocked browser storage. No pinned-tools section or top-right Browse all pages button was added.

- 2026-11-01: Distinguished Poke Bowl and Bean Burger sign-up dashboards, sign-up overlays and cooking trackers, and identified the Plushie Jar draw dashboard and overlay by their actual purpose.
- 2026-11-01: Fixed missing Poke Bowl artwork: the original 2048 x 768 PNG now returns HTTP 200. The other eight tracker originals were subsequently restored on 2026-11-08.
- 2026-11-01: Removed redundant top/bottom ICB Home links from the Home page itself.
- 2026-11-01: Login status refresh now updates only authentication controls and feedback, without accessing removed diagnostics elements.
- 2026-11-01: Removed both navigation bars from login and redundant Cloud sign-in links from all dashboard headers/footers.
- 2026-11-01: Sign out and expiry lock open pages and close event streams; obsolete login/restore responses cannot reopen access. Prevented login feedback being erased by session-change reloads and native form submission putting passwords in URLs.
