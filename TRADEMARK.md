# Trademark and naming policy

This note records what was checked, what is still unchecked, and the rules that keep the name safe
to use. It is not legal advice. Re-verify before you file anything or spend money on marketing.

## 1. What the name is, in trademark terms

`skeinlet` is a coined diminutive of *skein*, a coiled length of yarn. It is arbitrary with respect
to software, which is the strongest category of mark: arbitrary and fanciful marks are the easiest to
register and the easiest to defend. It is not descriptive of an MCP server, so it does not need to
acquire secondary meaning before it can function as a mark.

Recommended classes if you file:

| Class | Covers | Why |
|---|---|---|
| 9 | Downloadable software | The CLI and server, distributed as source and tarball |
| 42 | Software as a service, design and development of software | The hosted-ish use of the same code, and support services |

## 2. Clearance checks done

| Surface | Result |
|---|---|
| npm `skeinlet` | unclaimed (registry returned 404) |
| PyPI `skeinlet` | unclaimed |
| GitHub user and org `skeinlet` | unclaimed |
| GitHub repositories named `skeinlet` | none besides this project |
| MCP registry | no entries |
| `skeinlet.com`, `.dev`, `.io`, `.sh` | unregistered at the time of the check |
| USPTO full-text (informal) | no `skeinlet` record surfaced |
| Justia trademark index | no `skeinlet` record |

One near neighbour is worth knowing about: **SKAILET**, USPTO serial 99335512, filed August 2025 by
INFOLEXA LLC in class 42 for database-management SaaS. It is a different word (SKAI-let against
SKEIN-let), a different sound, and a different product category. It is a low risk, not a zero risk.
If you plan to spend real money on the brand, have an attorney confirm this specific comparison.

## 3. Checks still outstanding

These were not possible without paid or account-gated access. Treat the name as *probably* clear, not
*confirmed* clear:

- USPTO Trademark Search (structured search with an account) and TSDR status checks.
- EUIPO and UKIPO registers.
- WIPO Global Brand Database.
- Common-law use search: company registries, app stores, and product hunt style listings.
- Whether any unregistered mark has been used in commerce in the same class.

## 4. Rules for using the name

Follow these or the mark weakens over time:

1. **Write it lowercase** in running text: `skeinlet`, not `Skeinlet` or `SKEINLET`. A sentence that
   opens with the name can stay lowercase; that is deliberate.
2. **Never pluralise or possessivise awkwardly.** Write "the skeinlet server", not "skeinlets".
3. **Do not use it as a common noun.** "Install skeinlet", not "install a skeinlet".
4. **Keep it an adjective next to the product noun** on first use in a document: "skeinlet, an MCP
   harness". After that, the bare name is fine.
5. **Do not alter it.** No `SkeinLet`, `skein_let`, `SkeinletJS`, `skeinlet.io` style variants in
   product naming.
6. **Use `™` sparingly** while unregistered. One use in the README header is enough. Switch to `®`
   only after a registration issues, and only for the registered classes.
7. **Forks keep their own name.** If you fork and ship, rename. Say "forked from skeinlet".
8. **Do not imply endorsement.** "Compatible with Claude Code" is fine. "Claude Code certified" is not.

## 5. Third-party marks

The project names other companies' products because it integrates with them. That is nominative fair
use, and it stays fair while the following hold:

- No logo of another company in this repo or on the site.
- No implication of partnership, certification or sponsorship.
- A plain disclaimer (already present in the site footer): not affiliated with Anthropic, OpenAI,
  GitHub, Microsoft, Upstash or any other vendor.
- Client names appear only in factual lists ("registers into the config file for Cursor").
- No vendor name in the project name, domain or package name.

## 6. Actions worth taking, in order

1. **Publish the npm package now.** The name is unclaimed today; a squatter can take it. Publishing
   claims the name in the ecosystem where this project actually lives. (Requires your npm login.)
2. **Register `skeinlet.dev`** and renew it. Add `.com` defensively if cheap.
3. **File intent-to-use for classes 9 and 42** before any paid marketing push, if the attorney
   clearance comes back clean.
4. **Keep this file updated** with the date of each check. Availability decays.

## 7. What this means for launch

Launching now under this name is reasonable. The mark is arbitrary, no identical mark surfaced in the
software classes, and the project is open source under MIT, which limits commercial exposure at this
stage. The risk you are carrying is a *cease and desist* risk, not a criminal one, and it is small for
a small open-source project. Filing a trademark and registering the domain is what converts "small
risk" into "managed risk". Do those before you monetise.
