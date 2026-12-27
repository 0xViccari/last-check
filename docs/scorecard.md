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

After each round I wrote rules for what got through. With them, 1.14.0 finds 58 of the 60. That number means nothing on its own, because the rules already know the cases: **on code it has never seen, expect more than half to get through.** The next round will tell whether it improved.

What still gets through on purpose: a link made from an address someone registered (`href={link.url}`), because almost every site has one and most are fine; and a 4-digit code with no attempt limit, because the limit usually lives in another file.

## OWASP NodeGoat

`npx github:0xViccari/security-test https://github.com/OWASP/NodeGoat`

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

`npx github:0xViccari/security-test https://github.com/snyk-labs/nodejs-goof`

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

`npx github:0xViccari/security-test https://github.com/juice-shop/juice-shop`

| Flaw | Where | Result |
|---|---|---|
| Sign-in with a query built from text | `routes/login.ts` | ✕ blocks |
| Private key written in the code | `lib/insecurity.ts` | ✕ blocks |
| Password checked inside the query, hashed with no salt | `routes/login.ts` | ✕ blocks |
| Packages with serious holes | `package-lock.json` | ✕ blocks |
| Search built from text | `routes/search.ts` | ! warns |
| Mongo query built from text | `routes/trackOrder.ts`, `routes/showProductReviews.ts` | ! warns |
| Visitor text runs as code | `routes/userProfile.ts`, `routes/captcha.ts` | ! warns |
| The server opens an address the visitor sends | `routes/profileImageUrlUpload.ts` | **missed**: there is a check on the way, but it does not protect |
| Changing someone else's review | `routes/updateProductReviews.ts` | **not found in code**; when run in the folder, it asks for the test that proves it |
| Allowed-address list that can be fooled | `lib/insecurity.ts` | **missed** |

Juice Shop has dozens of challenges. This table lists only the ones I checked by reading the code.

## False alarms

The code rules in 1.14.0 ran on 18 serious public projects, among them Cal.com, Supabase, Directus, Medusa, Saleor, BookStack, Monica, Koel, Open WebUI and Documenso. That is over 69,000 files in JavaScript, Python and PHP. I read every warning from the new rules in the code. Two kinds of mistake showed up and are fixed in this version. It still flags `eval` wherever it exists, even when it is there on purpose.

## What to take from this

It catches what is written on one line or close to it. When data goes through another function or another file, it does not follow. [Semgrep](https://github.com/semgrep/semgrep) and [CodeQL](https://codeql.github.com) exist for that. And no code scanner knows whether one customer may see another's order in your business: only a test proves that part.

Found a flaw it should catch? [Tell us](https://github.com/0xViccari/security-test/issues/new?template=deixou-passar.yml).
