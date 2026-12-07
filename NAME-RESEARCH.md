# Name selection & trademark research — skeinlet

> Research record. Not legal advice. Re-verify trademarks, domains and handles before
> filing anything.

## 1. Selection criteria

The name had to be:

1. **Registrable** — coined or arbitrary rather than descriptive of the product category,
   so it can function as a mark in class 9 (software) and class 42 (SaaS).
2. **Unclaimed** — no conflicting package, project, company or domain in the same space.
3. **Sayable** — short, unambiguous to spell from speech, no negative meaning in major
   languages.
4. **Memorable** — distinctive enough to survive search-result competition in a crowded
   AI-tooling market.

Generic, descriptive phrases fail criterion 1 outright: they are hard to register and
narrow to enforce, and the space is crowded with similarly named projects.

## 2. How candidates were checked

Every candidate was probed programmatically, in parallel, with recorded HTTP status codes
(404 = free at the time of the check):

| Surface | Endpoint | Rule |
|---|---|---|
| npm | `registry.npmjs.org/<name>` | 404 = unpublished |
| PyPI | `pypi.org/pypi/<name>/json` | 404 = unpublished |
| GitHub | `api.github.com/users/<name>`, `/orgs/<name>`, repo search | 404 / 0 results = free |
| MCP registry | `registry.modelcontextprotocol.io/v0/servers?search=<name>` | 0 servers = free |
| `.com` | Verisign RDAP | 404 = unregistered |
| `.dev` | Google Registry RDAP | 404 = unregistered |
| `.io` | Identity Digital RDAP | 404 = unregistered |
| `.sh` | `whois.nic.sh` | "Domain not found" = unregistered |

Roughly 150 candidates were swept across three rounds: single dictionary words (all
taken on `.com`/`.dev`/`.io`), nautical and craft vocabulary, and finally coined forms.
The sweep is what eliminated the attractive-but-colliding options — nearly every
dictionary word, and most two-part compounds, already had a `.dev` registration.

## 3. Result

`skeinlet` cleared every surface checked:

| Surface | Result |
|---|---|
| npm `skeinlet` | 404 — available |
| PyPI `skeinlet` | 404 — available |
| GitHub user / org `skeinlet` | 404 — available |
| GitHub repositories named `skeinlet` | 0 |
| MCP registry entries | 0 |
| `skeinlet.com` | unregistered |
| `skeinlet.dev` | unregistered |
| `skeinlet.io` | unregistered |
| `skeinlet.sh` | unregistered |

Why it fits the criteria: it is a coined diminutive of *skein* (a coiled length of
thread), which maps onto what the harness does — it takes a tangled body of packs and
context and draws out just the strand a step needs. It is fanciful rather than
descriptive of software, two syllables, spelling-transparent from speech, and carries no
known negative connotation.

## 4. Remaining steps before a commercial launch

1. **Attorney clearance** in the target markets: USPTO (class 9 and 42), EUIPO, UKIPO,
   WIPO Global Brand Database. These databases need an account, so they were not queried
   here — do not treat this document as clearance.
2. **Social handles** — X, LinkedIn, Reddit, YouTube — checked manually at launch time.
3. **File intent-to-use** before the marketing push if the mark clears.
4. **Register the domains** (`skeinlet.dev` primary, plus `.com` defensive) promptly;
   availability recorded above is a snapshot, not a reservation.

## 5. Brand usage

- The product mark is **skeinlet**, always lowercase in running text.
- Tagline: *an MCP harness for LLM agents* — descriptive copy, never the mark itself.
- Apply the name consistently across `package.json`, the CLI banner (`lib/ui.mjs`), the
  desktop deck (`ui/index.html`), the site (`docs/`, `index.html`), canonical URLs and
  structured data.
