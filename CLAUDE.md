## Skills (check these first)
This repo ships skills in `.claude/skills/` (brainstorming executing-plans hallmark ponytail ponytail-audit ponytail-review systematic-debugging verification-before-completion writing-plans match-and-fix ui-feel ). Before starting a task, check which apply, read that SKILL.md, and follow it.
- **ponytail** — every coding task: smallest change that fully works; reuse what's already here. `ponytail-review` / `ponytail-audit` to trim bloat.
- **brainstorming → writing-plans → executing-plans** — new features or anything bigger than a quick fix.
- **systematic-debugging** — any bug: find the root cause before changing code.
- **verification-before-completion** — test it before calling it done.
- **hallmark** — any new page, section or redesign (`hallmark audit` scores without editing). Prefer it over frontend-design.
- **match-and-fix** — rebuild a screen to match a screenshot or URL and keep fixing until the match score passes ("make it look like this").
- **ui-feel** — any screen, button, form, sheet or animation: how it responds and moves (tap feedback, loading/empty/error states, iPhone Safari quirks); the design skill owns how it looks.

## Model routing
The main session runs on Sonnet (`.claude/settings.json`). Hand work to the subagents in `.claude/agents/`:
- Searching, reading, lookups → **scout** (Haiku)
- Building and fixing → **builder** (Sonnet)
- Design, mystery bugs, auth/payments/security → **architect** (Opus) first, then **builder**
