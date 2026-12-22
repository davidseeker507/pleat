# Pleat launch kit

Live game: https://davidseeker507.github.io/pleat/
Everything below can be posted honestly by you, the creator. There are no fake accounts, no vote requests and no astroturfing. Post each piece once, in its own words, in the place it was written for.

Media files are in `launch/media/` (regenerate with `npm run media`):
- `pleat-clip.mp4`: 18 s, 1080×1920 vertical gameplay clip with on-screen captions (Reels, TikTok, Shorts, X, Bluesky, r/IndieGaming)
- `pleat-solve.gif` (1.2 MB, 360 px wide) and `pleat-solve-small.gif` (0.6 MB, 240 px wide): the same clip as GIFs for Reddit comments, Discord and Product Hunt
- `shot-1-puzzle.png` … `shot-5-tutorial.png`: phone screenshots (light and dark)
- `itch-cover.png` (630×500), `ph-logo-240.png`, `ph-gallery-1/2/3.png` (1270×760): store art
- `link-previews.png`: how the link unfurls in iMessage, Discord, X and Reddit (an approximation built from the live tags; all tag checks pass)
- itch.io upload: `launch/itch/pleat-itch.zip` (regenerate with `npm run build:itch`)

---

## 0. Checklist

### Already done (by Claude)
- [x] Share text ends with `Play today's puzzle: https://davidseeker507.github.io/pleat/?ref=share`. It is spoiler-free and under 280 characters
- [x] Link preview: title, description, a 1200×630 image, `summary_large_image` card, image alt text and theme colour. All checked on the live site
- [x] Privacy-friendly stats (GoatCounter) are wired in: page views, and events for solves, give-ups, shares and the tutorial. **It starts counting once you claim the account (step 1 below)**
- [x] Sitemap: https://davidseeker507.github.io/pleat/sitemap.xml, with robots.txt pointing to it
- [x] Clip, GIFs, screenshots, itch.io zip and cover, Product Hunt images
- [x] Every post below is written

### Your steps, in order
- [ ] 1. 🙋 Claim GoatCounter (5 min). Do this **today**, before you share the link anywhere
- [ ] 2. 🙋 Google Search Console (10 min)
- [ ] 3. Soft launch: Discord message to friends (Wed 23 Dec, evening)
- [ ] 4. 🙋 itch.io page (20 min, any day 26–30 Dec)
- [ ] 5. Main launch week, 4–8 Jan 2027 (see the schedule)
- [ ] 6. 🙋 Product Hunt (Mon 11 Jan 2027)
- [ ] 7. Review the numbers after one week, and again after two

---

## 1. 🙋 HUMAN NEEDED: claim the visitor stats (GoatCounter)

**Why:** the site already sends anonymous page views to `pleat.goatcounter.com`, but nothing is recorded until that account exists. GoatCounter is free for non-commercial sites. It uses no cookies and collects no personal data, so no cookie banner is needed.

1. Open https://www.goatcounter.com/signup
2. **Code:** type `pleat`. This must match exactly, because the site sends its data to `pleat.goatcounter.com`.
3. **Site domain:** `davidseeker507.github.io`
4. Enter your email and a password, then create the account. Confirm the email if asked.
5. Open https://davidseeker507.github.io/pleat/#toggle-goatcounter once on each phone and computer you use. This stops your own plays being counted. (It's a GoatCounter feature, and the same link turns counting back on.)
6. Open https://pleat.goatcounter.com. After you load the game in a private window, the visit should appear within about a minute.

**If `pleat` is already taken:** pick another code, such as `pleatgame`, and tell me which one. I'll change one line and redeploy. Don't share the game link until this is sorted.

**What you'll see in the dashboard**
- **Pages:** `/pleat/` is the page views (query strings are folded in thanks to the canonical tag).
- **Referrers:** where visitors came from. `share` means someone clicked a shared result; that's your viral loop. You'll also see news.ycombinator.com, reddit.com, t.co (X), bsky.app and so on.
- **Events:** `tutorial-done` and `tutorial-skip-N` (N is the step they skipped at), `solve-3star`, `solve-2star`, `solve-1star`, `give-up`, `share`, plus the same names prefixed `archive-` for archive games.

**The health checks that matter**
- Solves ÷ visits: are people finishing? Under about 40% means the puzzle is too hard or confusing at the start.
- `tutorial-skip-1` versus `tutorial-done`: are people bailing on the tutorial?
- Shares ÷ solves, and visits with referrer `share`: is it spreading on its own?
- Returning visits on later days show whether people are coming back.

---

## 2. 🙋 HUMAN NEEDED: Google Search Console (and Bing)

**Why:** this gets the site indexed so people searching "daily folding puzzle" or "Pleat puzzle" can find it, and shows you what they searched for.

1. Go to https://search.google.com/search-console and sign in with your Google account.
2. Click **Add property**, then choose **URL prefix** (not "Domain", which needs DNS access that github.io doesn't give you). Enter exactly `https://davidseeker507.github.io/pleat/` and click **Continue**.
3. In the verification options, open **HTML tag**. It shows `<meta name="google-site-verification" content="SOME_LONG_CODE" />`. Copy the whole line.
4. **Paste that line to me (Claude).** I'll add it to the page and deploy, which takes about 3 minutes. Don't close the Search Console tab.
5. Once I confirm it's live, click **Verify**.
6. In the left menu, open **Sitemaps**, type `sitemap.xml` in "Add a new sitemap" and click **Submit**. The status should say "Success".
7. Then open **URL inspection** from the top bar, paste `https://davidseeker507.github.io/pleat/`, and click **Request indexing**.
8. Optional, for Bing and DuckDuckGo: go to https://www.bing.com/webmasters, sign in, choose **Import from Google Search Console** and approve. It copies the site and the sitemap over.

Indexing usually takes a few days to two weeks. Search traffic for a new game is small at first; shares and posts will matter much more.

---

## 3. Posting schedule (and why)

Two facts drive the timing:
- **Holiday weeks are quiet** on Hacker News, Reddit's tech subreddits and Product Hunt, but people have free time for games. So do a friends-only soft launch now and the big launches when people are back at work.
- **Mondays are the easiest puzzle (par 2) and Tuesdays the next easiest (par 3).** A newcomer's first puzzle should be gentle, so the main posts go out on Monday and Tuesday.

All times are US Eastern (ET), because most of the audience on these sites is in the US. Plan to be online for 2–3 hours after each post to reply to comments. Replying is what keeps a post alive.

1. **Wed 23 Dec, 6–9 pm your time: Discord, friends (§4.6).** Ask for blunt feedback and fix anything confusing before strangers see it.
2. **Sat 26 – Wed 30 Dec: itch.io page (§5.1).** It's a listing, not a spike, so it's fine during the holidays. It gets you a second home and itch's "new games" traffic.
3. **Mon 4 Jan, 9–10 am ET: r/WebGames (§4.1).** Monday's puzzle is the easy one.
4. **Tue 5 Jan, 8–9 am ET: Show HN (§4.4).** Tuesday has a gentle puzzle and is a strong HN weekday. Submit once. If it gets no traction, don't resubmit for at least a few weeks.
5. **Tue 5 Jan, around noon ET: X and Bluesky thread (§4.5)**, with the clip attached. Link the HN post only if it's doing well, and never ask for votes.
6. **Wed 6 Jan, 9–11 am ET: r/IndieGaming video post (§4.2).**
7. **Wed 6 or Thu 7 Jan, 6–9 pm your time: TikTok and Instagram Reels (§4.7).** Evenings are when people scroll.
8. **Thu 7 Jan: Discord puzzle and game-dev servers (§4.6, second message)**, only in channels meant for sharing projects.
9. **Sat 9 Jan, around 10 am ET: r/puzzles, as an actual puzzle post (§4.3)**, only if its rules allow it.
10. **Mon 11 Jan, 12:01 am Pacific: Product Hunt (§5.2).** Product Hunt days start at midnight PT. Mondays are a little calmer than Tue–Thu, and it's the easy puzzle again.
11. **12–20 Jan: the other subreddits (§4.8)**, at most one a day, each rewritten for its community.

**Reddit ground rules for every post:**
- Before posting, open the subreddit's sidebar or "About" tab and read its rules and required flair. I couldn't load Reddit's rule pages from here, so these posts are written to the usual conventions but not checked against each subreddit's current rules.
- Follow Reddit's self-promotion guideline: most of your activity should be normal participation, not links to your own things. If your account is new, comment around those subreddits for a while first.
- Never post the same text in several subreddits on the same day. That reads as spam to both moderators and the spam filter.
- Say plainly that you made it.

---

## 4. Ready-to-paste posts

### 4.1 Reddit: r/WebGames (link post)

**Link:** `https://davidseeker507.github.io/pleat/`

**Title:**
> Pleat – a daily paper-folding puzzle: fold a two-sided grid until it matches the target picture (free, no login, works on phones)

**First comment (post it yourself right after submitting):**
> I made this. Each square on the sheet has a different colour on its back, so every fold flips part of the picture over. Fold the sheet down to a 2×2 that matches the little target, ideally in par.
>
> - One new puzzle a day, the same for everyone. Monday is the easiest (par 2) and Sunday is a 5×5 sheet (par 5)
> - There's a 3-step interactive tutorial the first time you visit, and a Flip button to peek at the underside
> - No ads, no account, no tracking cookies. Progress stays in your browser
>
> Most interested in: was the tutorial enough, and how did today's par feel? Happy to answer anything.

### 4.2 Reddit: r/IndieGaming (video post)

**Upload:** `launch/media/pleat-clip.mp4`

**Title:**
> I made a daily puzzle where every square has a different colour on its back, so each fold flips the picture

**First comment:**
> It's called Pleat and it runs in the browser (phone or desktop): https://davidseeker507.github.io/pleat/
>
> You get one sheet a day and fold it down to a 2×2 that matches the target. Undo is free, but every fold counts toward your score, so it rewards planning. Each puzzle is checked by a solver that proves its par is the true minimum.
>
> It's free with no ads or login, and you can share an emoji result like Wordle's (it doesn't give away the solution). Feedback very welcome, especially on difficulty.

### 4.3 Reddit: r/puzzles (an actual puzzle, not an ad)

Only post this if the subreddit's rules allow puzzles from games or puzzles you made. If they don't, skip it. Make it an image post with two images: `shot-1-puzzle.png` and `shot-3-underside.png`.

**Title:**
> Folding puzzle: fold this 4×4 sheet into the 2×2 shown top-right, in exactly 4 folds (second image shows the back of each square)

**Body (if it allows text):**
> Rules: each fold takes everything on one side of a grid line and flips it over onto the other side, so squares that move show their back colour. Folds can be uneven: a moved part may hang past the edge. Shapes match colours (circle = coral, triangle = teal, diamond = gold, cross = indigo), so it works without colour vision. The second image is the underside, mirrored as if you turned the sheet over.
>
> I made this, and it's an old puzzle (#3) from a daily game I built. I'll put a link in the comments for anyone who wants to try it interactively.

**Comment with the solution (spoiler-tagged with `>!…!<`):**
> Solution: >!fold the left column over to the right, then the top row down, then the left two columns over to the right, then the top row down!<
>
> Interactive version, plus a new one every day: https://davidseeker507.github.io/pleat/ (it's #3 in the archive)

### 4.4 Hacker News: Show HN

**Title** (submit it exactly like this):
> Show HN: Pleat – a daily puzzle where you fold paper to match a pattern

**URL:** `https://davidseeker507.github.io/pleat/`

**Text / first comment:**
> Hi HN, I made Pleat, a small daily puzzle. You get a grid of coloured squares, and every square has a different colour on its back. You fold the sheet along grid lines (drag on a phone, or Shift+arrow on a keyboard) until it's a 2×2 whose top matches the target. Fewest folds wins, and there's an emoji share like Wordle's.
>
> Some details that might be interesting:
>
> - The fold state is a grid of stacks. A fold mirrors one side across the crease, reverses each moved stack and flips every layer. Folds can be uneven, so a moved part can hang past the edge.
> - Every fold shrinks the sheet, so the reachable states form a small directed graph without cycles. A breadth-first search enumerates them (at most a few hundred thousand fold sequences for 5×5). The generator only accepts targets whose shortest solution is exactly that day's par and is unique or nearly unique. The test suite re-proves par for all 1,095 pre-made puzzles, and after those run out the same deterministic generator runs in the browser.
> - Static site: Vite + TypeScript, no framework, about 42 KB gzipped, everything stored in localStorage, hosted on GitHub Pages. Stats are cookieless (GoatCounter).
> - Accessibility: every colour also has a shape, the whole game works with the keyboard, and there are screen-reader announcements and a reduced-motion mode.
> - I built it with an AI coding assistant (Claude Code). I designed the game and directed the work, and it wrote much of the code.
>
> Source: https://github.com/davidseeker507/pleat
>
> I'd love feedback on whether the rules click without the tutorial, and whether the difficulty curve (easy Monday, 5×5 Sunday) feels right.

Notes: don't ask anyone to upvote or comment, since HN's rules forbid it and they detect voting rings. Reply to every comment the first day. Disclosing the AI assistance up front is the honest choice and avoids an argument in the comments.

### 4.5 X / Bluesky thread

Attach `pleat-clip.mp4` to the first post. Each post fits X's 280-character limit and Bluesky's 300.

1/
> I made a daily puzzle about folding paper 📄
>
> Every square has a different colour on its back, so each fold flips part of the picture. Fold the sheet into a 2×2 that matches the target, in as few folds as you can.
>
> Free, no login: https://davidseeker507.github.io/pleat/

2/
> One new sheet a day, the same for everyone.
>
> Monday is gentle (par 2). Sunday is a 5×5 monster (par 5).
>
> Undo is free, but every fold counts toward your score.

3/
> Every puzzle is checked by a solver that tries every possible fold sequence, so par is always the true minimum, never a guess.

4/
> Built for phones first: drag to fold, flip to peek at the underside.
>
> It also works fully with the keyboard, and every colour has its own shape, so colour-blind players aren't stuck.

5/
> If you play, I'd love to see your result (the share button doesn't spoil anything) and hear whether today's par felt fair 🙏

### 4.6 Discord

**To friends (DM or a friends' server):**
> hey! I made a little daily puzzle game and launched it this week 📄 you fold a grid of coloured squares (every square has a different colour on the back) until it matches the target picture. takes 2–5 min, new one every day, works on your phone, no signup:
> https://davidseeker507.github.io/pleat/
> I'd love brutally honest feedback: was anything confusing? too hard? anything broken? and if you solve it, drop your result here 👀

**To puzzle or game-dev servers (only in a #self-promo, #showcase or #share-your-work channel, or after asking a mod):**
> Hi all, I made a free daily browser puzzle called **Pleat**. Each square of a sheet has a different colour on its back; you fold the sheet along the grid until it's a 2×2 that matches the target, in as few folds as you can. A new puzzle every day, with an emoji share that doesn't spoil anything.
> https://davidseeker507.github.io/pleat/
> I made it myself and would really value feedback from puzzle people on the difficulty curve. Thanks!

### 4.7 TikTok / Instagram Reels / YouTube Shorts

**Video:** `launch/media/pleat-clip.mp4`. It's 9:16 with captions burned in, and the important parts sit in the middle, clear of the app buttons. Add a quiet, trending instrumental track in the app if you like.

**Hook (on-screen text for the first second, or the opening line if you record a voiceover). Pick one:**
- "Every square has a different colour on the back. Can you fold it to match?"
- "This puzzle has exactly one 4-fold solution."
- "POV: Wordle, but you fold paper"

**Caption:**
> I made a daily puzzle where you fold paper to match a pattern 📄 every square has a different colour on its back, so each fold flips the picture. New puzzle every day, free, no login. Link in bio: Pleat 🧩 How many folds did you need?
>
> #puzzle #dailypuzzle #puzzlegame #brainteaser #indiegame #gamedev #origami #logicpuzzle

**In-app steps:** put `https://davidseeker507.github.io/pleat/` in your bio first, since TikTok and Instagram captions aren't clickable. Pin a comment saying "link in bio, new puzzle every day". Reply to comments with short videos where you can.

### 4.8 Other subreddits to consider (one a day, read the rules first)

- **r/playmygame:** built for feedback; use the r/WebGames text and lead with what feedback you want.
- **r/SideProject:** frame it as "what I built and what I learned" (the solver, puzzle generation, the static-site setup). Use a text post with the link.
- **r/IndieDev:** dev-focused. Post the GIF with a short note on how the fold animation or the puzzle generator works.
- **r/browsergames:** the same angle as r/WebGames, reworded.
- **r/puzzlevideogames:** if it's active, use the clip and the r/IndieGaming wording.
- Check each subreddit exists, is active (posts in the last week) and allows self-made games before posting.

---

## 5. Listings

### 5.1 🙋 HUMAN NEEDED: itch.io

**Why:** itch.io is free, has a steady audience browsing new web games, and adds a second, more discoverable home for Pleat.

1. Sign up at https://itch.io/register, or log in.
2. Open https://itch.io/game/new.
3. Fill in the form:
   - **Title:** `Pleat`
   - **Project URL:** `pleat`
   - **Short description or tagline:** `A daily paper-folding puzzle: fold a two-sided grid to match the pattern`
   - **Classification:** Games. **Kind of project:** HTML. **Release status:** Released.
   - **Pricing:** No payments.
   - **Uploads:** upload `launch/itch/pleat-itch.zip` and tick **This file will be played in the browser**.
   - **Embed options:** Embed in page, viewport **430 × 860**. Tick **Mobile friendly** with orientation **Portrait**, tick **Fullscreen button**, and leave **Automatically start on page load** unticked.
   - **Description:** paste the text below.
   - **Genre:** Puzzle.
   - **Tags** (up to 10): `puzzle`, `daily`, `casual`, `minimalist`, `colorful`, `logic`, `short`, `singleplayer`, `2d`, `paper`
   - **App store links:** none.
   - **Custom noun:** leave blank.
   - **Cover image:** `launch/media/itch-cover.png`
   - **Screenshots:** `shot-1-puzzle.png`, `shot-2-folding.png`, `shot-3-underside.png`, `shot-4-solved.png`, `shot-5-tutorial.png`
   - **Gameplay video:** if you upload the clip to YouTube, paste its link here.
   - **Visibility:** Draft. Then click **Save**, then **View page** and check it plays.
4. When it looks right, edit the page, set **Visibility** to **Public**, and save.

**Description to paste:**
> **Fold today's paper to match the pattern.**
>
> Every square on the sheet has a different colour on its back, so each fold flips part of the picture over. Drag any part of the paper across a crease to fold it, and keep folding until the sheet is a 2×2 that matches the target. Fewest folds wins.
>
> - A new puzzle every day, the same for everyone (it changes at your local midnight)
> - Monday is gentle (par 2); Sunday is a big 5×5 sheet (par 5)
> - 3-step interactive tutorial, a Flip button to peek at the underside, and hints if you're stuck
> - Streaks, stats, an archive of recent days, and a spoiler-free emoji result to share
> - Colour-blind friendly (every colour has a shape), full keyboard play, dark mode
> - Every puzzle is machine-checked to be solvable in exactly par
>
> Also playable full-page at https://davidseeker507.github.io/pleat/
>
> Note: progress saved here on itch.io is separate from progress on the main site.

### 5.2 🙋 HUMAN NEEDED: Product Hunt (Mon 11 Jan 2027, 12:01 am PT)

**Why:** a Product Hunt launch brings a one-day burst of curious early adopters and a lasting listing page.

1. Sign up at https://www.producthunt.com with your personal account (not a company account). New accounts sometimes need a few days before they can post, so **sign up by 1 Jan**.
2. Click **Submit** (or **Launch** / **Post a product**) and enter `https://davidseeker507.github.io/pleat/`.
3. Fill in the form:
   - **Name:** `Pleat`
   - **Tagline** (60 characters max): `A daily puzzle: fold paper to match the pattern`
   - **Description** (500 characters max):
     > Pleat is a free daily puzzle game. Every square on a sheet of paper has a different colour on its back, so every fold flips part of the picture. Fold the sheet into a 2×2 that matches the target in as few folds as you can, then share a spoiler-free emoji result. One new puzzle a day, the same for everyone: easy on Monday, a big 5×5 on Sunday. Works great on phones. No login, no ads, colour-blind friendly, and every puzzle is machine-checked to be solvable in par.
   - **Topics** (up to 3): choose the closest matches to Games, Web App and Puzzle.
   - **Logo:** `launch/media/ph-logo-240.png`
   - **Gallery** (first image is the hero): `ph-gallery-1.png`, `ph-gallery-2.png`, `ph-gallery-3.png`, then `pleat-solve.gif`
   - **Video:** optional; the YouTube link to the clip if you uploaded it.
   - **Pricing:** Free.
   - **Makers:** you.
   - **Launch date:** schedule for Mon 11 Jan 2027 (the day starts at 12:01 am PT).
4. On launch day, post this as your **first (maker) comment** straight away:
   > Hi Product Hunt! I'm the maker of Pleat 👋
   >
   > I wanted a daily puzzle that feels physical, so instead of letters or numbers you fold paper. The twist is that every square has a different colour on its back, so each fold flips part of the picture and you have to think a fold or two ahead.
   >
   > A few things I cared about: it takes 2–5 minutes, it works one-handed on a phone, the share result never spoils the solution, and every puzzle is checked by a solver so par is always fair. There's no login, no ads, and stats are cookieless.
   >
   > I built it with the help of an AI coding assistant, and I'm happy to talk about how that went.
   >
   > What I'd love to know: did the rules click straight away, and how did today's par feel?
5. Spend the day replying to comments. Share the launch with your own followers, but **never ask anyone to upvote**: Product Hunt's rules forbid it ("Ask for feedback, never for upvotes").

### 5.3 Other free places (optional, later)

- **Game Jolt** and **Newgrounds** both accept free HTML5 games. Reuse the itch.io zip, description and images. Each needs an account (🙋).
- **CrazyGames and Poki:** skip these. They require their SDK and ads, which conflicts with the game being ad-free.

---

## 6. After one week, and after two

- In GoatCounter, compare visits, solves (`solve-*`), shares and referrers by source. Double down on whichever source brought visitors who **solved and shared**, not just the one with the most visits.
- If `tutorial-skip-1` is high or solves ÷ visits is low, tell me. I can make the first puzzle easier for newcomers or shorten the tutorial.
- Re-share in a place only when there's something genuinely new, such as a feature people asked for, never the same post again.
- When the puzzle list nears its end in 2029, run `npm run generate -- 1825` (see CLAUDE.md).
