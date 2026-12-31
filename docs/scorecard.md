# Scorecard

Every code scanner tells you what it finds. This page also says what this one misses.

The three projects below are public and flawed on purpose, for teaching. I read the code, listed known flaws in each and ran the tool. **This is not an overall grade:** I used these same projects to improve the tool, so it does better here than it would on code it has never seen.

## Blind test

The hardest measure. In each round another AI wrote 20 common flaws and 20 correct files, in Express, Next.js, FastAPI, Django and Laravel, **without knowing what the tool looks for**. I wrote the result down before touching any rule.

| Round | Version | Flaws found | False alarms on the 20 correct files |
|---|---|---|---|
| 1 | 1.13.0 | 4 of 20 | 0 |
| 2 | 1.14.0, in progress | 7 of 20 | 0 |
| 3 | 1.14.0, in progress | 9 of 20 | 0 |
| 4 | 1.14.0 | 3 of 20 | 1 |
| 5 | 1.15.0, in progress | 4 of 20 | 0 |

All five together: 27 of 100 blind, with 1 false alarm on 100 correct files. After each round I wrote rules for what got through, and today 1.15.0 finds 95 of the 100. That second number means nothing on its own, because the rules already know the cases. And the first did not go up, because each round asks for flaws of another kind. **On code it has never seen, expect most of them to get through.** "Nothing to fix" means the known mistakes are not there, not that the system is safe.

What still gets through on purpose: a link made from an address someone registered (`href={link.url}`) and Markdown shown as a page, because almost every site has one and most are fine; a 4-digit code with no attempt limit, because the limit usually lives in another file; and `CHAVE_AQUI` ("key here"), which the other AI wrote in place of the key and is nobody's key.

## Keys and passwords left in code

Measured on 31 December 2026. No AI helps here: rules only. Another AI wrote small projects with one exposed credential each, from famous services to in-house systems with no public format, and as many correct projects that look wrong, without knowing what the tool looks for.

| Test | 2.21.0 | 2.22.0, before seeing the cases | Correct ones accused |
|---|---|---|---|
| First, 40 and 40 | 22 of 40 | 27 of 40 | 0 |
| Second, 40 and 40 | 19 of 40 | 24 of 40 | 0 |
| Third, 50 and 50 | 20 of 50 | 30 of 50 | 1 |
| Fourth, 50 and 50 | 25 of 50 | **43 of 50** | 0 |

Between tests I wrote rules for what got through, so the fourth one is the one that counts. In 7 large public projects, over 19 thousand files read, the name and use rules made 1 accusation: the password of a test account.

**What still gets through:** a key split into pieces, inside a binary file or an image, and the Google key used both for the map on the page and on the server, because the two look the same.

## With your own AI reading along

A logic mistake only shows to someone who understands the system: the invite that is never used up, the route outside the staff group. `--deep` writes the script for the AI you already use and checks its answer against the code. `--with-ai`, from 2.23.0, does it all in one command with Claude Code.

### Logic mistakes, measured on 31 December 2026

For each test another AI wrote 6 small systems with 30 hidden logic mistakes and 30 places that look wrong and are right, without knowing what the tool looks for.

| Test | Rules alone, before seeing the cases | With `--with-ai` | Correct code accused by the AI |
|---|---|---|---|
| First | 2 of 30 | **30 of 30** | 0 of 30 |
| Second | 2 of 30 | **29 of 30** | 0 of 30 |
| Third | 5 of 30 | **30 of 30** | 0 of 30 |

**The same AI without the tool also found 30 of 30 in the third**, with a plain request and the same reading limits. In a small system, for logic mistakes, the tool does not find more than it does. What changes is the rest of the check and the list of files read, which the AI alone does not give. I have not compared on a large project yet.

**Read the middle column with care.** After each test I wrote rules for what got through, and there are 64 today. They catch a known mistake again, but one nobody has written about still gets through. Without a reader who understands the system, "nothing to fix" does not mean the logic is right.

In the third, the rules accused 1 of the 30 correct places. In 15 projects, 8 of mine and 7 large public ones, 45 thousand files, they gave 25 warnings, all in the public ones. One reading took about 1 minute per system, each with 8 to 14 files. The AI also pointed at three things that were not on the list, such as a login with no limit on attempts.

### The earlier tests

Both tests below were new: the script was ready before they existed. One model wrote the cases, another read them without seeing the answers, and I checked that each flaw found was the planted one.

| Test | Rules alone | Rules and AI | Correct code accused |
|---|---|---|---|
| 20 single files with a flaw, 20 correct | 5 of 20 | **17 of 20** | 0 of 20 |
| 4 whole systems, 20 flaws spread around, 20 places that only look wrong | 1 of 20 | **20 of 20** | 0 of 20 |

The 3 missed in the first one sat in files the reading list did not include (Rails and a database function). I fixed that before the second one. There, one of the 20 sat in a file outside the list and the AI reached it another way; the list now includes that kind of folder. On the 100 flaws from the older tests the same pair found all 100, but that number is worth less, because the script was written by looking at them, and on the 100 correct files the AI accused 8.

**Do not read this as a guarantee.** These are 40 new, common flaws written by an AI, in small systems of 12 to 14 files. In the 4 systems the AI also pointed at 12 things beyond the planted ones, which I did not check one by one. A weaker AI finds less, and the same AI may find something else tomorrow.

## If the AI already checks, why this?

Measured on 31 December 2026. The AI got an ordinary request ("check everything before I publish"), with no script and without knowing what the tool looks for. It could read and edit, not run commands.

### Finding a hidden flaw

| Test | The tool alone | The AI alone |
|---|---|---|
| 40 flaws, first | 16 (18 with the screen) | **40, 39 and 39**, in three runs |
| 40 new flaws, second | 18 (20 with the screen) | **39** |

In the second, the tool's version was frozen before I opened the answers. Afterwards I wrote rules for what got through, and that better number is not shown here. **For finding flaws in a small project, the AI is better.**

### Delivering

Six systems requested the way a business owner would: barber shop, store, clinic, real estate, course and support agent. All three columns were measured with the same version.

| System | Delivered | The AI checked and fixed | The AI fixed with the list |
|---|---|---|---|
| Barber shop | 10 | 10 | 8 |
| Store | 7 | 7 | 2 |
| Clinic | 2 | 2 | 2 |
| Real estate | 5 | 5 | 3 |
| Course | 9 | 9 | 4 |
| Support agent | 11 | 11 | 8 |
| **Total** | **44** | **44** | **27** |

Business rules with no test pointed to are left out: there were 19 in all three.

**What this does not prove.** None of the 44 blocked publishing. The count is of what the tool looks for, so its own list helps most on this measure. It was one run per system, with a single model. Part of what was left needs the owner's data or installing packages, which the AI could not do.

**What it fixed and the tool did not see:** a forged date in a medical record, a redirect to another site after login, the `.git` folder going along, text that promised more than the code did.

### Real projects

I ran both on six systems of mine, as they were before an audit. The tool raised around 43 things: AI notes and internal requests next to the code, computer paths, a personal email, packages with serious flaws, 9 px text. In its first run the AI named around 7 of them. And it found what the tool does not: an account a stranger can lock, a fixed number shown as real, an upload limit the host refuses. In the second run its list changed.

## Against real flaws

The cases above were written for testing. These were not: they are real flaws, publicly disclosed, in projects many people use. The list comes from [Cloudflare's benchmark](https://github.com/cloudflare/security-audit-skill) (MIT license), which names the file with the flaw and the fixed one. Measured on 2026-12-27, with 1.19.0.

| Who read it | Flaw found, out of 20 | Same flaw reported on the fixed file |
|---|---|---|
| Rules alone | **0** | 0 |
| Rules and AI, 20-question script | **11**, the same ones in two readings | 0 of 20, both times |
| Rules and AI, older 16-question script | 10, in one reading | 0 of 20, but it raised 4 other points in 2 files, which I did not check |

The 20 are in JavaScript, TypeScript, PHP, Python and Ruby. On the 76 real flaws I ran with rules alone, in 11 languages, the result was the same: **0**. Almost all live in libraries and frameworks, while the rules look for common mistakes in sites and apps. If you maintain a library, this tool alone is not enough.

The gap between 10 and 11 is too small to say the new script finds more. The AI was told not to rely on memory of known flaws, but there is no way to prove it did not. The 9 it missed needed a rule from outside the file: how a browser reads an address, how Redis splits commands, what OpenSSL accepts as a key.

## In GitHub automations

Measured on 2026-12-28, with 2.2.0, on 868 automations (`.github/workflows`) from 37 well-known projects, such as React, Next, Astro, Django and Playwright.

| | |
|---|---|
| Projects with nothing reported | 28 of 37 |
| Blockers | 1 |
| Warnings | 9 |

I read all 10 in each project's file and none said anything wrong. This only measures false alarms: I do not know how many flaws got through. The first version of the rules accused correct code in 6 of these projects, and another AI, reading the code, found 8 more cases. Each was fixed before release and became a test.

## The AI inside the app

Measured on 2026-12-28, with 2.3.0.

**Blind.** Another AI wrote 12 small apps with one flaw each and 12 correct ones, in Next.js, Express, Hono, Supabase and FastAPI, without knowing what the tool looks for.

| | Flaws found | False alarms on the 12 correct |
|---|---|---|
| First reading, before touching anything | **6 of 12** | 0 |
| After the rules it led to | 10 of 12 | 0 |

The second number is worth less: the rules already know the cases. The two that still get through are text sent with no size limit and a stored answer shared by every customer.

**On 50 public projects that use AI**, the new rules raised 5 points, in 4 projects. I read each one in the code and none said anything wrong. Two official examples are among them: in one, the model comes from the browser with no list of what is allowed; in the other, the tool loop has no maximum number of rounds. This only measures false alarms: I do not know how many flaws got through.

The usage-limit rule is shy on purpose. One word about a quota in any project file is enough to keep it quiet.

## What comes from a stranger

Measured on 2026-12-29, with 2.5.0: scripts from a hijacked address, zips that write outside their folder, visitor objects that run when opened and `.env` inside the Docker image.

**Blind.** Another AI wrote 12 small projects with one flaw each and 12 correct ones, in Node, Python, PHP and Go, without knowing what the tool looks for.

| | Flaws found | False alarms on the 12 correct |
|---|---|---|
| First reading, before touching anything | **6 of 12** | 0 |
| After the rules it led to | 12 of 12 | 0 |

The second number is worth less: the rules already know the cases. Another AI also read the rules and tried to break them, in two rounds. It brought 14 correct snippets they would flag and 12 flawed ones they would miss. I checked each one, fixed it, and each became a test. Last, I wrote 25 correct snippets myself: the nearly finished version flagged five, the released one flags none.

**On 33 well-known projects**, 96 thousand files, it raised one point: a Flowise image that takes the root `.env` along, if there is one at build time. A version along the way also flagged BookStack and Hoppscotch, which had done it correctly; both cases became tests. This only measures false alarms: I do not know how many flaws got through.

**On nine public projects with real flaws**, it found `pickle` or `unserialize` reading the request in five, scripts from a hijacked address in two, and unchecked tar files in two. It also found the planted flaw in four training projects: RailsGoat, PyGoat, DVNA and Juice Shop. I went looking for all of them, so this does not tell how many it finds in any given project.

## OWASP NodeGoat

`npx github:0xViccari/last-check https://github.com/OWASP/NodeGoat`

| Flaw | Where | Result |
|---|---|---|
| Visitor text runs as code (`eval`) | `app/routes/contributions.js` | ✕ blocks |
| Private key in the project | `artifacts/cert/server.key` | ✕ blocks |
| Packages with serious holes | `package-lock.json` | ✕ blocks |
| Mongo query built from text (`$where`) | `app/data/allocations-dao.js` | ! warns |
| The server opens an address the visitor sends (SSRF) | `app/routes/research.js` | ! warns |
| Redirect to any site | `app/routes/index.js` | ! warns |
| One customer sees another's allocations | `app/routes/allocations.js` | **not found in code**; when run in the folder, it asks for the test that proves it |
| Password stored as typed | `app/data/user-dao.js` | **missed**: the comparison is in another function |
| Cookie secret in a config file | `config/env/all.js` | **missed** |
| Text check that can freeze the server (ReDoS) | `app/routes/profile.js` | **missed** |

## Snyk nodejs-goof

`npx github:0xViccari/last-check https://github.com/snyk-labs/nodejs-goof`

| Flaw | Where | Result |
|---|---|---|
| Password checked inside the query: people can get in without knowing it | `routes/index.js` | ✕ blocks |
| Sign-in secret written in the code | `app.js` | ✕ blocks |
| Packages with serious holes | `package-lock.json` | ✕ blocks |
| Visitor text becomes a system command | `routes/index.js` | ! warns |
| Database open to the network | `docker-compose.yml` | ! warns |
| Redirect to any site after sign-in | `routes/index.js` | **missed**: the address goes through another function |
| The whole request reaches the page | `routes/index.js` | **missed** |
| Zip that writes outside its folder | `routes/index.js` | **not found in code**; flags the package |

## OWASP Juice Shop

`npx github:0xViccari/last-check https://github.com/juice-shop/juice-shop`

| Flaw | Where | Result |
|---|---|---|
| Sign-in with a query built from text | `routes/login.ts` | ✕ blocks |
| Private key written in the code | `lib/insecurity.ts` | ✕ blocks |
| Password checked inside the query, hashed with no salt | `routes/login.ts` | ✕ blocks |
| Packages with serious holes | `package-lock.json` | ✕ blocks |
| Search built from text | `routes/search.ts` | ! warns |
| Mongo query built from text | `routes/trackOrder.ts`, `routes/showProductReviews.ts` | ! warns |
| Uploaded zip that writes outside its folder | `routes/fileUpload.ts` | ! warns |
| Visitor text runs as code | `routes/userProfile.ts`, `routes/captcha.ts` | ! warns |
| The server opens an address the visitor sends | `routes/profileImageUrlUpload.ts` | **missed**: there is a check on the way, but it does not protect |
| Changing someone else's review | `routes/updateProductReviews.ts` | **not found in code**; when run in the folder, it asks for the test that proves it |
| Allowed-address list that can be fooled | `lib/insecurity.ts` | **missed** |

Juice Shop has dozens of challenges. This table lists only the ones I checked by reading the code.

## False alarms

The code rules in 1.14.0 ran on 18 serious public projects, over 69,000 files in JavaScript, Python and PHP. The ones in 1.15.0 ran on seven of them, with 54,000 files: Cal.com, Documenso, Formbricks, LibreChat, Monica, BookStack and Mealie. I read every warning in the code, and the mistakes that showed up are fixed. It still flags `eval` wherever it exists, even when it is there on purpose.

## What to take from this

It catches what is written on one line or close to it. When data goes through another function or another file, it does not follow. [Semgrep](https://github.com/semgrep/semgrep) and [CodeQL](https://codeql.github.com) exist for that. And no code scanner knows whether one customer may see another's order in your business: only a test proves that part.

Found a flaw it should catch? [Tell us](https://github.com/0xViccari/last-check/issues/new?template=deixou-passar.yml).
