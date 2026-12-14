# input-handling

A small Node.js module of input validation and output sanitizing functions for book data, with 73 Jest tests. It checks whether a string is an acceptable book title, compares two titles while ignoring accents and some ligatures, cleans page numbers, counts the pages in a page range string such as `1-3,5-6,p9`, and makes text safe to put into HTML using the sanitize-html library. The tests run the sanitizer output inside a jsdom page to check that injected markup and attributes do not reach the DOM.

## Course context

- Course: SWEN 331, Engineering Secure Software, Rochester Institute of Technology (RIT)
- Assignment: Project 2, "Input Handling" (part 5 of 5, the final stage)
- Term: not recorded in the source. The original README names Node.js 19.8.1 as the current release, which points to spring 2023.
- Course project by Addo Davies Jr. The assignment specification came from the course. The function comments in `src/book-validator.js` and parts of the test file (for example the `expectDomChildren` helper and the attribute XSS tests) read like course starter material.

There is no web page or command line interface. The module is used through its tests and, since 2026, through `demo/run-demo.js`.

## What it does

All functions are in `src/book-validator.js`.

| Function | Input | Returns |
| --- | --- | --- |
| `isTitle(str)` | a title | `true` if it has only letters (any script, composed or decomposed), digits, spaces, hyphens and single or double quotes, has no leading or trailing whitespace, and does not contain "Boaty McBoatface" in any letter case |
| `cleanPageNum(str)` | a page number such as `" p4 "` | the integer, after trimming and removing one leading `p`; `undefined` for anything that is not plain digits |
| `countPages(str)` | a page range such as `1-3,5-6,p9` | the number of pages, counting reversed ranges the same as forward ones; `0` for bad input, control characters or input over 1000 characters; `undefined` if the total passes `Number.MAX_SAFE_INTEGER` |
| `isSameTitle(a, b)` | two titles | `true` if they match after trimming, mapping the ligatures `æ` to `ae` and `ﬀ` to `ff`, mapping `ẞ` to `ss`, removing accents, and removing every character that is not a Latin or Devanagari letter |
| `cleanForHTML(str)` | untrusted text | text that is safe to embed in HTML: sanitize-html keeps only `<b>` and `<i>` (without attributes) and escapes every other tag, then single and double quotes are replaced with HTML entities so the text is also safe inside an attribute |
| `sum(a, b)` | two numbers | their sum (the course's setup check) |

## How it works

```mermaid
flowchart LR
    A["Untrusted input"] --> B["isTitle"]
    A --> C["countPages"]
    A --> D["isSameTitle"]
    A --> E["cleanForHTML"]
    C --> F["cleanPageNum for each page number"]
    B --> G["true or false"]
    D --> G
    F --> H["page count, 0 or undefined"]
    C --> H
    E --> I["sanitize-html: keep b and i, escape the rest"]
    I --> J["replace quotes with entities"]
    J --> K["HTML-safe string"]

    classDef input fill:#fee2e2,stroke:#b91c1c,color:#1f1f1f
    classDef fn fill:#dbeafe,stroke:#1d4ed8,color:#1f1f1f
    classDef out fill:#dcfce7,stroke:#15803d,color:#1f1f1f
    class A input
    class B,C,D,E,F,I,J fn
    class G,H,K out
```

How the XSS tests check `cleanForHTML` (from `src/book-validator.test.js`):

```mermaid
sequenceDiagram
    participant T as Jest test
    participant V as cleanForHTML
    participant D as jsdom document
    T->>V: dirty string, for example a script tag or a quote with onload
    V-->>T: sanitized string
    T->>D: put the string inside a span or a class attribute
    T->>D: count child elements and read attributes
    D-->>T: no extra elements and no onload attribute
    T->>T: assert the expected count or undefined
```

## Sample output

Real output of `npm run demo` (`node demo/run-demo.js`) from a local run on macOS with Node.js 25.9.0. Each row is a real call to the function:

#### isTitle(title)

| Input | Result |
| --- | --- |
| `"War and Peace"` | `true` |
| `"Ich weiß nichts"` | `true` |
| `"Boaty McBoatface"` | `false` |
| `"  leading space"` | `false` |
| `"tab\there"` | `false` |
| `"Dune: Part One"` | `false` |

#### countPages(range)

| Input | Result |
| --- | --- |
| `"p3"` | `1` |
| `"10-100"` | `91` |
| `"100-10"` | `91` |
| `"1-3,5-6,p9"` | `6` |
| `"1-3-5"` | `0` |
| `"abc"` | `0` |

#### cleanPageNum(text)

| Input | Result |
| --- | --- |
| `" p4\t"` | `4` |
| `"p09"` | `9` |
| `"1e7"` | undefined |
| `"-19"` | undefined |

#### isSameTitle(a, b)

| A | B | Result |
| --- | --- | --- |
| `"mañana"` | `"manana"` | `true` |
| `"ae"` | `"æ"` | `true` |
| `"ff"` | `"ﬀ"` | `true` |
| `"War and Peace"` | `"Peace and War"` | `false` |

#### cleanForHTML(text)

| Input | Output |
| --- | --- |
| `"<b>Bold</b> and <i>italic</i>"` | `"<b>Bold</b> and <i>italic</i>"` |
| `"<script>alert(1)</script>"` | `"&lt;script&gt;alert(1)&lt;/script&gt;"` |
| `"<a href=\"javascript:alert(1)\">link</a>"` | `"&lt;a&gt;link&lt;/a&gt;"` |
| `"\" onload=\"alert('x')\" \""` | `"&quot; onload=&quot;alert(&#x27;x&#x27;)&quot; &quot;"` |
| `"<3"` | `"&lt;3"` |

Jest results from the same machine (`npm test`):

```text
Test Suites: 1 passed, 1 total
Tests:       73 passed, 73 total
```

Coverage of `src/book-validator.js` reported by Jest: 99.16% of statements, 96.77% of branches, 100% of functions.

## How to run locally

Requires Node.js 22.12 or later (sanitize-html 2.18 loads ES-module-only dependencies with `require`, which Node.js supports from 22.12).

```bash
npm ci
npm test              # Jest once, with coverage
npm run test:watch    # Jest in watch mode, as used during the course
npm run demo          # sample input and output as Markdown tables
```

## How CI works

`.github/workflows/ci.yml` runs on every push to `main`, on pull requests and by hand. Every action is pinned to a commit SHA and the workflow token can only read the repo.

- **Install and run Jest**: `npm ci` on Node.js 22, then Jest in CI mode (no watch). `scripts/jest-summary.js` turns Jest's JSON results and coverage summary into a table in the job summary, with passed and failed counts per `describe` group.
- **Run the validators on sample input**: installs only the runtime dependency and writes the output of `demo/run-demo.js` to the job summary.
- **Secret scan**: downloads gitleaks 8.30.1, checks its SHA-256, and scans the full git history.

Dependabot checks the npm packages and the pinned actions weekly.

## Changes in 2026

- Updated sanitize-html from 2.10.0 to 2.18.2 to pick up fixes for published advisories. sanitize-html 2.18 depends on htmlparser2 12, which is published only as ES modules.
- Updated Jest and babel-jest from 27 to 30 and added `jest-environment-jsdom` (Jest 28 and later no longer bundle it). Jest 27 could not load the ES-module-only dependencies.
- Added `babel.config.js` and a `transformIgnorePatterns` entry in `jest.config.js` so Babel converts htmlparser2 and its helper packages for Jest.
- Moved `testEnvironment: "jsdom"` from the `jest` key in `package.json` into `jest.config.js`, because Jest reported "Multiple configurations found" with both.
- Removed the unused `init` package from the dev dependencies and refreshed `package-lock.json`.
- `npm test` now runs Jest once instead of the watch mode used during the course; `npm run test:watch` keeps watch mode.
- Added `demo/run-demo.js` and `scripts/jest-summary.js` for CI.
- Replaced the course GitLab CI file with the GitHub Actions workflow above.
- Rewrote this README, removed a personal contact address, and removed a local Windows user path from a comment in `jest.config.js`.
- Code in `src/` is unchanged.

## Limits

- This is a library of functions with tests, not an application. Nothing calls it except the tests and the demo script.
- `isSameTitle` removes every character that is not a Latin or Devanagari letter, so two titles written in other scripts (for example two different Arabic titles) always compare as the same. It also maps all five ligatures from U+FB00 to U+FB04 (ff, fi, fl, ffi, ffl) to `ff`, and it does not map the lowercase `ß` to `ss`.
- The comment above `countPages` says input over 1000 characters returns `undefined`, but the code returns `0`. The comment also says whitespace is allowed anywhere, but whitespace inside a number (`"1 0"`) returns `0`.
- `isTitle` uses `\d` with the `u` flag, which only matches ASCII digits.
- The remaining `npm audit` findings (moderate) are in `glob` and `minimatch` inside Jest 30's own dependencies, which are development-only. The runtime dependency, sanitize-html, has no open findings at the time of writing.
