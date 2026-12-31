# 0xViccari Last Check

[![Tests](https://github.com/0xViccari/last-check/actions/workflows/testes.yml/badge.svg)](https://github.com/0xViccari/last-check/actions/workflows/testes.yml) [![Release](docs/selos/version.svg)](https://github.com/0xViccari/last-check/releases) [![MIT license](docs/selos/license.svg)](LICENSE) ![zero dependencies](docs/selos/dependencies.svg)

**[Português](README.md)** · Free · No account · No dependencies · AI only if you want it, and it is yours

<a href="https://www.viccari.com.br/last-check"><picture><source media="(max-width: 600px)" srcset="docs/cover-mobile.svg"><img alt="Built with AI? Check it before you ship. The test walks through a shop and stops at three flaws: a leaked key, an open database and a price the buyer can change. Once all three are fixed, the verdict goes from Not yet to Ship it." src="docs/cover.svg" width="860"></picture></a>

Working and safe look the same on screen. The difference is usually one of these three:

- <img src="docs/fantasma.svg" width="18" height="18" alt=""> **The leaked key.** Anyone who opens your site's code spends on your account.
- <img src="docs/fantasma.svg" width="18" height="18" alt=""> **The open database.** Anyone reads your customers' orders.
- <img src="docs/fantasma.svg" width="18" height="18" alt=""> **The price that comes from the browser.** The buyer picks what to pay.

It finds all three and checks more than 100 other points. For each one it says what a stranger would do and how to fix it. With Node 20 or newer:

```
npx github:0xViccari/last-check
```

Security only, no legal or search checks: add `--only=security`. Or [run it in your browser](https://www.viccari.com.br/last-check) (page in Portuguese)

Your code never leaves your machine. Only names and versions of packages and GitHub actions do, to look up known flaws; with `--offline`, nothing.

### The report you get

<a href="https://www.viccari.com.br/last-check-example"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/report.webp"><source media="(max-width: 600px)" srcset="docs/report-vivo-celular.webp"><img alt="The report on a demo shop, moving: it scans and says Not yet; a stranger walks off with the key; you mark it as fixed, a wall drops and the stranger bumps into it; once all are marked, the screen turns green and says: Run it again" src="docs/report-vivo.webp" width="100%"></picture></a>

**[Open it and play →](https://www.viccari.com.br/last-check-example)** Mark what you fixed and the verdict changes.

Yours is a single file, with the request for your AI one tap away from being copied. The PDF is for printing or sending to a client.

```
npx github:0xViccari/last-check --html=report.html
npx github:0xViccari/last-check --pdf=report.pdf
```

### Passed? Show it

A card to post, and a badge for your README or your site's footer.

```
npx github:0xViccari/last-check --card=card.png
npx github:0xViccari/last-check --badge
```

<p align="center"><a href="https://github.com/0xViccari/last-check"><img alt="Card to post: Checked before I shipped. 43 points fine, nothing blocking" src="docs/card.webp" width="320"></a></p>

[![Checked with 0xViccari Last Check](docs/selos/checked.svg)](https://github.com/0xViccari/last-check)

Both only come out when nothing blocks, and carry neither the project name nor what is still open. They say you checked that day, not that you are secure.

<details><summary>What the terminal shows, on the same shop</summary>

<picture><source media="(max-width: 600px)" srcset="docs/example-mobile.svg"><img alt="Output on a shop with deliberate flaws" src="docs/example.svg"></picture>

</details>

No project at hand? Run it on that shop, broken on purpose:

```
npx github:0xViccari/last-check demo
```

<p align="center"><img src="docs/trilha.svg" width="860" alt=""></p>

## Start from what you use

**Claude Code, Codex, Cursor.** Paste this:

> Run npx github:0xViccari/last-check in this project. Explain every blocking item, fix it and write the missing tests. If you find a leaked key, tell me where to rotate it before touching the code.

To make it a habit: `npx skills add 0xViccari/last-check`

**GitHub.** Runs on every change, stops the ones that bring a blocking flaw, and shows the fix on the line of code:

```yaml
- uses: actions/checkout@v7
  with: { fetch-depth: 0 }
- uses: 0xViccari/last-check@v2.26.0
  with: { lang: en, so: security } # drop "so" to also check legal, search and mobile
```

**Someone else's skill or project, before you install it.** Looks for invisible orders to your AI, hidden downloads and folders that run when opened. Downloads, reads, deletes. The code is **never executed**, and any config inside it is ignored:

```
npx github:0xViccari/last-check https://github.com/owner/project
```

**Your live site.** Plain visits only: it never attacks and never submits a form.

```
npx github:0xViccari/last-check https://yoursite.com
```

**Both at once.** Inside the project folder, a single run checks the code and the site, then opens the report in your browser:

```
npx github:0xViccari/last-check . https://yoursite.com --open
```

It is worth it: a key in the code, a vulnerable package and an open database only show in the files. Certificate, speed and fake email in your name, only on the live site.

## Why you can trust it

| What I decided | Why |
|---|---|
| **Zero dependencies** | A security tool must not bring one more way in. |
| **Same answer from every entrance** | Link, zip, folder and terminal go through the same scenarios on every change: 114, counting the live-site ones. |
| **A stranger's project cannot forgive itself** | It can mark its own flaw as a false alarm. Here it still counts. |
| **"Could not check" is shown** | Silence is not approval. |
| **A false alarm is a bug** | When one showed up on my own site, the fix shipped in the next version. |
| **It never says you are secure** | It says what it looked at, what it did not, and [what it has already missed](docs/scorecard.md). |

## Already on Gitleaks or Semgrep? Keep them

They know more keys and more code patterns. This one looks at what tends to fall in between:

- **The route that opened yesterday.** It keeps [a map of ways in](#the-map-of-ways-in) and warns when a new one opens or one loses its login.
- **The order hidden for your AI**, in a skill, a `CLAUDE.md` or a project you were about to open.
- **The business rule with no proof.** "Customer B cannot open customer A's order" points to [the test that proves it](#the-rule-that-matters-needs-proof). The test is gone: it blocks.
- **What is already live.** An internal file that opens, a key inside the JavaScript, a script from an address that changed hands.

## Deep, with your own AI

**What has a known shape it looks for alone, with no AI:** an exposed key, a `.env` in git, a vulnerable package, an open table. In the latest blind test it found 43 of 50 keys and passwords left in code, with none of the 50 correct projects accused.

**A logic mistake almost always needs someone who understands the system:** the invite that is never used up, the refund that returns the money and leaves the access. It looks for 64 of those alone, but a new kind gets through. So your AI reads along, in one command:

```
npx github:0xViccari/last-check --with-ai
```

It calls the Claude Code you already have, on your account, and checks every answer against the code: findings with made-up code are dropped, unread files show up. The AI only reads, and only the project folder: it runs no command, writes nothing and does not open `.env`. What it reads goes to the AI, like any chat of yours.

| New logic mistakes, in 18 systems | Found |
|---|---|
| The check alone | 9 of 90 |
| With your AI reading | **89 of 90** |

The same AI without it also found 30 of 30 in the test where I compared. For logic, the AI does the finding. The check adds what the AI does not open: keys in Git history, vulnerable packages, the live site, the screen measured at six widths and proof that every file was read. [How I measured, and what this does not guarantee](docs/scorecard.md).

Using another AI? `--deep` writes a script with 20 questions. Tell it: **"Read security-test-roteiro.md and do what it asks"**, then run again so the tool can check.

## Why use it, if the AI already checks?

Because the same AI that aces the test forgets on delivery. I measured both on 31 December 2026, with an ordinary request and no training.

**When the task is finding flaws, it beats the tool.** Out of 40 new flaws, the AI found 39 and the tool 20.

**When it builds, nobody asked it to look.** Six systems made from a business owner's request:

| | Points the tool still raises |
|---|---|
| As the AI delivered them | 44 |
| After the same AI "checked everything and fixed it" | **44** |
| After it fixed them with the tool's list in hand | **27** |

None was a serious flaw. They were privacy policy, terms, who owns the site, pinned versions, link card. On its own it fixed other things, which the tool does not see. Some of the 27 only the owner can solve.

Its answer changes from run to run. The tool asks the same questions every time, on your computer, with no account and without sending the code to anyone. Use both: one does not forget, the other understands. [Numbers, limits and what it finds that the tool misses](docs/scorecard.md#if-the-ai-already-checks-why-this).

## The map of ways in

The AI opens a new route and nobody notices. The map does.

```
npx github:0xViccari/last-check --map
```

It lists every address and action in the system and says what it saw checking the caller: a login, a signature, a key or nothing. Commit `security-test-mapa.json`. From then on, the normal run warns when **a new entry opens** or **one loses the check it had**.

It reads Next.js, SvelteKit, Nuxt, Express, Fastify, Hono, Supabase, Vercel, Cloudflare, FastAPI, Flask, Django and Laravel. The map says what is written in the code, not that it is protected.

## The project already has findings

Nobody stops everything to fix 40 old warnings. Save today's and block only what is new.

```
npx github:0xViccari/last-check --baseline
```

Commit `security-test-base.json`. It records where each finding is, never the code itself.

- **The file only shrinks.** Running it again removes what you fixed and adds nothing. Your AI cannot silence a new finding by repeating the command.
- **A pull request cannot forgive itself.** In the Action, the target branch's file is the one that counts. So the first one goes in through the main branch, or in a red PR that you choose to merge.
- **Some never get in:** keys in the code, attacks on your AI, and rules marked as required with no test.
- **Nothing disappears.** Every run says how many old ones are still open, and `--all` lists them.

When a check looks at a whole file, a second finding of the same kind in that file does not show up as new. For injection, it goes line by line.

## In GitHub's Security tab

Each finding becomes an alert with file, line and fix, and GitHub tracks it until it is gone.

```yaml
permissions:
  contents: read
  security-events: write
steps:
  - uses: actions/checkout@v7
    with: { fetch-depth: 0 }
  - uses: 0xViccari/last-check@v2.26.0
    with: { lang: en, sarif: security-test.sarif }
  - uses: github/codeql-action/upload-sarif@v4
    if: always()
    with: { sarif_file: security-test.sarif }
```

On private repositories GitHub requires Code Security, which is paid. Without it, the Action still marks the line on the pull request.

## The rule that matters needs proof

Code scanners find a leaked key. They do not find that **customer B can open customer A's order**, or that **the same payment event credits twice**. Only a test proves that.

Here, every business rule points at the test that proves it. The test is gone, skipped or failing: it blocks.

```json
{
  "proofs": {
    "owner":   { "file": "tests/order.test.js", "snippet": "B cannot open A's order" },
    "webhook": { "file": "tests/pay.test.js",   "snippet": "the same event twice", "command": "npm test -- pay" },
    "coupon":  { "notApplicable": "we have no coupons" }
  }
}
```

This command writes the file with the rules that fit your project. `--prove` also runs the commands you wrote there.

```
npx github:0xViccari/last-check init
```

## What it checks

Another AI wrote 100 flaws to try to get past it, and I ran it on three well-known projects built to be broken into. [See what it found and what it missed](docs/scorecard.md).

**Blocks shipping**

- **Customer data left open:** an address your page calls hands out ID numbers, e-mails or stored passwords to people who never signed in.
- **Secrets:** 96 kinds of key in your files and in the whole git history, keys from unknown services by variable name or by use, any `.env` that ever reached git, secrets in public variables (`NEXT_PUBLIC_`, `VITE_`) or in Cloudflare `vars`.
- **Database:** Supabase tables without RLS, policies that let everyone write, Firebase in test mode.
- **Injection:** outside text written inside a database query, a command or an `eval`.
- **Accounts and payments:** AI keys shipped to the browser, forgeable login tokens, passwords stored unprotected, sign-in secrets written in code, people refused who still get in.
- **Packages:** known severe holes in nine languages, with the version that fixes them, and packages the AI made up that do not exist.

**Warns**

- **Injection through a variable:** query, command, file path, address (SSRF), HTML (XSS) and redirects to another site, MCP servers included.
- **The odd one out:** four routes check the login and the fifth, which deletes, does not.
- **One person inside another's account:** the signed-in user kept in a variable everyone shares, or their reply sitting in the public cache.
- **Payments:** unverified payment events, prices coming from the browser.
- **Law:** who runs the site, privacy policy, trackers with no notice. Brazilian consumer rules apply only to Brazilian sites.
- **Being found:** robots.txt, sitemap, llms.txt, title, description, a forgotten `noindex`, AI crawlers blocked by accident.
- **Phone, access and speed:** screen fit, images with no description, buttons with no name, heavy images, a slow server.
- **What drives customers away:** a link preview image that does not open, social or WhatsApp buttons that do not lead to you, a phone number that cannot be tapped, a certificate about to expire.

<details><summary>The full list, by kind of project</summary>

| Part | What it looks at |
|---|---|
| **Keys it knows** | OpenAI, Anthropic, Gemini, OpenRouter, Groq, xAI, Hugging Face, Stripe, Mercado Pago, Asaas, Supabase, AWS, Google, DigitalOcean, GitHub, GitLab, npm, PyPI, Shopify, Telegram, Discord, Slack, Resend, SendGrid, webhook secrets, database passwords and private keys |
| **What AI gets wrong while looking right** | A route that refuses and carries on, server actions with no sign-in, the customer id coming from the browser, the whole request saved to the database, plan or price picked by the browser, optional payment signature, open AI routes, AI-written SQL, passwords checked without `await`, orders marked paid from the address, negative quantities, balances spent twice, sign-in links built from the request `host` |
| **AI instructions** | Skills, `CLAUDE.md`, `AGENTS.md`, Cursor and Copilot rules: invisible or commented-out orders, hidden downloads, secrets sent away, orders to keep things from you, MCP servers given another service's key, lookalike extensions, projects that run when opened, permission prompts switched off |
| **The AI inside your app** | Use with no per-person limit, tool loops with no maximum number of rounds, model or instructions picked by the visitor, search and chat history that show one customer's text to another |
| **Database** | Supabase without RLS, open policies, permissions people can edit, `security definer` or `verify_jwt = false` functions that never check the caller, views that bypass RLS; Firebase rules that are open or trust an unverified email |
| **Packages** | npm, pnpm, Yarn, Bun, Deno, Composer, pip, Poetry, uv, Go, Ruby, Rust, Dart, .NET and Gradle |
| **Mobile** | Debuggable Android builds, plain http on Android and iOS, `.env` bundled in a Flutter app |
| **Desktop** | Electron with Node access, no isolation or no web security; Tauri without a policy |
| **Browser extensions** | Access to every site, `unsafe-eval` |
| **Server** | Django and Flask debug, certificate checks turned off, `phpinfo()`, keys baked into Docker images, Docker databases open to the internet, Next optimizing images from any site, uploaded zips that write outside their folder, visitor objects that run when opened (`pickle`, `unserialize`), `.env` inside the Docker image |
| **Outside code** | Scripts from a hijacked address (`polyfill.io` and its family) and from a domain that no longer exists, which anyone could register |
| **GitHub Actions** | Strangers' code running with your secrets, issue titles or commit messages becoming commands, hijacked actions or ones with a known hole, third-party actions that can change by themselves, conditions that are always true, typed passwords, every key handed to one step |
| **Install** | A project that downloads and runs something hidden during `npm install` |
| **Live site** | https, certificate about to expire, headers, login cookie, CORS, internal files that open (`.env`, `.git`, database dumps), open panels, keys in the code browsers download, personal data at an address the page calls, broken links, made-up addresses that open, slow server, phone numbers that cannot be tapped, link preview image, SPF and DMARC, abandoned subdomains |
| **Business rules** | Data owner, admin, login attempts, payment events, price, coupons, uploads, AI, personal data |

</details>

<details><summary>Options</summary>

| Option | What it does |
|---|---|
| `--ai[=file]` | the list of what is missing, in order, ready to paste into your AI |
| `--open` | opens the interactive report in your browser as soon as it finishes |
| `--html=file` | the interactive report, in one file that opens on a phone |
| `--screen` | opens the site in Chrome at six widths, with fonts arriving late, and measures: sideways scroll, cut text, overlapping menus, prices or codes split in half, small buttons, squashed images, layout jumps and trackers before consent. `--screen=folder` keeps the screenshots |
| `--pages=30` | `--screen` across the whole site: besides the home page, opens the pages in `sitemap.xml`, one from each folder at a time. `--pages=all` opens all of them (up to 300) |
| `--clean` | shows what AI left behind in the code and is safe to remove; add `--apply` to remove it |
| `--pdf=file` | the report to hand over: cover, summary, status by area, risk and fix. It ends with the request ready to paste into your AI. Add `--by="Your name" --client="Client name"` to put both on the cover and get the client version: only the flaws and what they can cause. `--with-fixes` brings the fixes back; `--findings-only` drops them in any case. Uses the Chrome, Edge or Brave you already have |
| `--card=file.png`, `--badge` | the image to post and the badge for your README and site: [only when nothing blocks](#passed-show-it) |
| `--handover` | the [sheet for your client](#handing-over-to-a-client): only comes out with no serious finding open |
| `--only=security` | leaves out search, law and appearance |
| `--prove` | runs the tests you pointed at |
| `--all` | also lists what is fine |
| `--log[=file]` | one line per run, never the detail, and what changed since last time. Keep it out of Git |
| `--baseline` | saves today's findings and blocks only what is new |
| `--sarif=file` | the result for GitHub's Security tab |
| `--json=file`, `--summary=file` | the result for another program, or in Markdown |
| `--offline`, `--no-history` | stays off the internet; skips the git history |

Exits with `1` when something blocks.

</details>

## Handing over to a client

Built a site or system for someone? The handover sheet says, in plain language, what was checked, what is still open and what moves to the client's name: domain, hosting, code, data backup, paid accounts and who to call.

```bash
npx github:0xViccari/last-check --handover --client="Sun Bakery" --by="Ana"
```

Open the file, fill in the fields and save it as PDF. With a serious finding open it does not come out, not even if that finding is saved in the baseline. It never says the system is secure: it says what was looked at on that day.

## What it does not do

- It does not say you are secure. It says what was checked and what was not.
- It does not follow data through your whole code: only when it arrives directly or through a nearby variable. Use [Semgrep](https://github.com/semgrep/semgrep) to go further.
- It does not know every kind of secret. [Gitleaks](https://github.com/gitleaks/gitleaks) knows far more; this one keeps formats that almost never raise a false alarm.
- It never attacks what is live.

**What leaves my machine?** Package names and versions, and the names of the GitHub actions you use, sent to the open database [osv.dev](https://osv.dev). In the terminal, the name of any package not yet in your lockfile also goes to npm or PyPI, to learn whether it exists. When it checks a live site, it also asks public DNS about that domain and the addresses the page loads scripts from. With `--offline`, nothing. **Does it print the key it found?** Never: only the service, the file and the commit. **False alarm?** [Tell us](https://github.com/0xViccari/last-check/issues/new?template=alarme-falso.yml), without the key. It counts as a bug.

Made by [0xViccari](https://www.viccari.com.br), who builds sites and systems with AI and puts every one through this door first. Also the author of [AFK](https://afk.ia.br), AI that works on your own computer. If it helped, leave a star: that is how the next person finds it before shipping. MIT. [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)
