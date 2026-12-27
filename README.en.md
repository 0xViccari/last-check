# 0xViccari Security Test

**Ready to ship?** The last check before you publish a site, app or system. One command, nothing to install:

```
npx github:0xViccari/security-test
```

[Português](README.md) · No dependencies · No account · No AI · Your code never leaves your machine

![Output on a shop with deliberate flaws](docs/example.svg)

## Why it exists

Code scanners find a leaked key. They do not find that **customer B can open customer A's order**, or that **the same payment event credits twice**. Only a test proves that.

Here, every business rule points at the test that proves it. The test is gone, skipped or failing: you do not ship.

```json
{
  "provas": {
    "dono":    { "arquivo": "tests/order.test.js", "trecho": "B cannot open A's order" },
    "webhook": { "arquivo": "tests/pay.test.js",   "trecho": "the same event twice", "comando": "npm test -- pay" },
    "cupom":   { "naoSeAplica": "we have no coupons" }
  }
}
```

The keys are in Portuguese: `provas` proofs, `dono` owner, `arquivo` file, `trecho` text to look for, `comando` command, `naoSeAplica` does not apply.
`npx github:0xViccari/security-test init` writes this file with the rules that fit your project. `--prove` also runs the commands you wrote there.

## What it checks

| Part | What it looks at |
|---|---|
| **Secrets** | 27 kinds of key (OpenAI, Anthropic, OpenRouter, Groq, xAI, Hugging Face, Stripe, Mercado Pago, Asaas, Supabase, AWS, Google, DigitalOcean, GitHub, GitLab, npm, PyPI, Shopify, Telegram, Discord, Slack, Resend, SendGrid, webhook secrets, database passwords and private keys) in your files and in **the whole git history**; any `.env` that ever reached git; secrets in public variables (`NEXT_PUBLIC_`, `VITE_`, `EXPO_PUBLIC_`...); certificates and keystores |
| **Dependencies** | Known holes in npm, pnpm, Yarn, Composer, pip, Poetry, uv, Go, Ruby, Rust, Dart, .NET and Gradle, with the version that fixes them |
| **Database** | Supabase tables without RLS, policies that let everyone write, Firebase rules left open or in test mode |
| **Mobile** | Debuggable Android builds, plain http on Android and iOS, `.env` bundled in a Flutter app |
| **Desktop** | Electron with Node access, no isolation or no web security; Tauri without a policy |
| **Browser extensions** | Access to every site, `unsafe-eval` |
| **Server** | Django and Flask debug, certificate checks turned off (Node, Python, Go, PHP, Ruby), `phpinfo()`, keys baked into Docker images, Docker databases open to the internet |
| **GitHub Actions** | Strangers' code running with your secrets, issue titles becoming commands, workflows with too much power, third-party actions with no fixed version |
| **Injection** | Outside data (`req.body`, `req.query`, `$_GET`, tool arguments in an MCP server...) reaching a database query, a system command, a file path, a fetch address (SSRF), `eval` or HTML (XSS) directly |
| **Accounts & payments** | AI key shipped to the browser, AI output becoming a command, login tokens that can be forged (JWT), CORS lending your customer's login, Supabase session not verified on the server, unverified payment events, price coming from the browser, login cookie within reach of scripts |
| **Install** | A project that downloads and runs something hidden during `npm install`. Useful before you use someone else's repository |
| **Discoverable (search & AI)** | robots.txt, sitemap.xml, **llms.txt** (so ChatGPT and Claude summarize your site right — few have it), title and description per page, Open Graph, structured data (JSON-LD), a single H1 and the declared language, a forgotten `noindex`, a wrong canonical address, a title left over from the template, AI search crawlers blocked by accident |
| **Legal (identity & privacy)** | Who is responsible (company id, name, address, contact) and the company id a store must display, terms of use, a privacy policy page, a notice before tracking (Google Analytics, Meta Pixel, Hotjar...), personal data leaking through the URL or the log. **Depending on what the site does** (Brazil): how to cancel a purchase or a subscription, full price next to installments, affiliate disclosure, raffle authorization, doctor's license number |
| **Appearance (visual & mobile)** | Fits the phone (viewport meta), how many fonts the page makes the browser download (one or two is ideal) and a tab icon (favicon), draft text and links that go nowhere. It does not judge taste — that is the eye, not a program |
| **Accessibility** | Blocked zoom, images with no description, fields and buttons with no name |
| **Speed** | Images over 500 KB and, when live, pages sent uncompressed and too much code on the home page |
| **Business rules** | Nine ready-made rules, each with what the test must prove: data owner, admin, login attempts, payment events, price, coupons, uploads, AI, personal data |

Secrets, dependencies and the security rules **block** shipping. Discoverable, Legal and Appearance only **warn**: they are what is missing for the site to be found, in order and to open well on a phone, not a leak.

And the live site, from the outside:

```
npx github:0xViccari/security-test https://yoursite.com
```

It looks at https, headers, the login cookie, CORS, internal files that open (`.env`, `.git`, database dumps, `/actuator/env`), an open internal panel or metrics (`/server-status`, `/metrics`) and keys inside the code browsers download — and whether the site is discoverable (robots, sitemap, llms.txt, meta tags), its legal signals (identity, policy, tracker notice) and its appearance on mobile (viewport, fonts, favicon). A live site is not asked "ready to ship?" — the question becomes "what to improve?". Plain GET visits only: it never attacks and never submits a form. Use it on your own sites.

And a repository by its link, yours or someone else's, before you use or install it:

```
npx github:0xViccari/security-test https://github.com/owner/project
```

It downloads to a temporary folder, reads, shows the result and deletes it. Downloaded code is **never executed**, and any config inside it is ignored: it could silence a finding. Works with GitHub, GitLab and Bitbucket.

## Every day

**With Claude Code, Codex or Cursor.** [SKILL.md](SKILL.md) teaches the assistant to run it before shipping and to write the missing test instead of ticking a box: `npx skills add 0xViccari/security-test`

**On GitHub**, on every change:

```yaml
- uses: actions/checkout@v7
  with: { fetch-depth: 0 }
- uses: 0xViccari/security-test@v1.7.1
```

**Fix it with your AI:** `--ai` writes the list of what is missing, in the right order, ready to paste into Claude, Cursor or Lovable. The `--html` report ends with the same list.

**Options:** `--all` also lists what is fine · `--ai[=file]` list for your AI · `--prove` runs the tests you pointed at · `--offline` stays off the internet · `--no-history` skips the git history · `--json=file` saves the result · `--html=file` writes a report you open and save as PDF · `--diario[=file]` (`--log`) appends one line per run (each item's count and level, **never the detail**) so you can track progress — keep the file out of Git · `--lang=en`. Exits with `1` when something blocks.

## What it does not do

- It does not say you are secure. It says what was checked and what was not.
- It does not follow data through your code. Use [Semgrep](https://github.com/semgrep/semgrep) for that.
- It does not know every kind of secret. [Gitleaks](https://github.com/gitleaks/gitleaks) knows far more; this one keeps only formats that almost never raise a false alarm.
- It never attacks what is live.

**What leaves my machine?** Package names and versions, sent to the open database [osv.dev](https://osv.dev). With `--offline`, nothing. **Does it print the key it found?** Never: only the service, the file and the commit.

Made by [0xViccari](https://www.viccari.com.br), author of [AFK](https://afk.ia.br). MIT.
