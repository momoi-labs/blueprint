---
name: kiso-review
description: Read-only review of a diff, pull request, or changed files (web or terminal UI) against Kiso contracts and docs/kiso.md. Use when reviewing UI changes for Kiso compliance or before a release. For a whole-product web console audit (ConsoleShell, ListPage, FormPage, DetailPage), use kiso-audit.
---

# Review against Kiso

Find where a diff, pull request, or set of changed files breaks the installed
Kiso contracts or the project's `docs/kiso.md`. Report the findings. Do not
fix them unless the user asks.

## 1. Load the context

1. Read the project's `docs/kiso.md`. If it does not exist, report the
   missing file, suggest the `kiso-adopt` skill, and stop before running
   steps that depend on Contracts, Paths, and Pattern choices.
2. Read `kiso/AGENTS.md` from the Contracts path in `docs/kiso.md`: the
   installed package for web or mixed projects, or the
   `@momoi-labs/kiso@<version>` GitHub tag named in Contracts for
   terminal-only projects. Never read from a blueprint checkout or `main`.
3. Check that the Contracts version matches the lockfile (`package-lock.json`
   for web; `Cargo.lock` or `Cargo.toml` for `kiso-tokens`). A stale version
   in `docs/kiso.md` is a finding.
4. For terminal views in scope, also read `kiso/docs/terminal-interfaces.md`.
5. Set the scope: the diff, pull request, or specified files. For a
   whole-product web console migration audit, use `kiso-audit` instead. Never
   check out another branch to run checks.

## 2. Run the mechanical checks

For web console code in scope when the change is on the current checkout, run
`npx @momoi-labs/kiso-check <source folder>` in static mode. Read the flagged
lines before calling a candidate a finding. For a diff or pull request, keep
only findings introduced or exposed by the change; for an explicit file
review, keep findings in the reviewed files. Summarize all other findings in
one line: `N findings outside this change; use kiso-audit.` Run live mode
only if the app is already running. If the PR is not checked out or the app
is not running, list the unrun checks in the report.

Search web files in scope for:

- Raw colors: hex, `rgb(`, `hsl(` and `oklch(` values outside a token.
- Raw spacing, radius and font sizes where a token exists.
- Classes that exist neither in `@momoi-labs/kiso/ui.css` nor in the product
  CSS listed in Paths.
- Product components that restate a Kiso component. Compare them with
  `kiso/docs/components/README.md`.
- New CSS files missing from Paths.

Search terminal UI files in scope for:

- Raw color names, palette steps (such as `dark.700`), or `kiso_tokens`
  constants outside the single palette module listed in Paths.
- An accent that disagrees with Contracts.

## 3. Check each screen or view

For each screen or view in scope:

1. Find its row in Pattern choices. Respect explicit no-pattern rows; an
   unlisted screen is a finding.
2. Read the pattern file and the component contracts it links to. When shell
   chrome changed, also read `kiso/docs/patterns/shell-layout.md`. For
   console list, detail, or form (create, edit, and account) screens, check
   against the console page rules in `kiso-page`'s `console-pages.md`
   reference.
3. For web screens, compare placement, loading, empty and error states,
   responsive behavior and keyboard flow. Check copy against
   `kiso/docs/voice-and-tone.md` and every state against
   `kiso/docs/accessibility.md`.
4. For terminal views, check against `kiso/docs/terminal-interfaces.md`, and
   note its Verify steps as not run if only reviewing a diff.

## 4. Sort the findings

- A break listed in Exceptions, in the exact place its row names, is not a
  finding.
- Flag an exception for removal only when Kiso shipped the fix (not merely an
  issue closed as not planned) and the installed or pinned version covers it,
  or its removal condition is met.
- Never create an exception during review.
- A break of a contract without an exception row is a bug.
- A need no contract covers is a gap. Suggest the `kiso-propose` skill.
- A rule in `docs/kiso.md` that restates or contradicts a contract is a bug
  in `docs/kiso.md`.

## 5. Report

One line per finding, most severe first: `file:line`, the rule broken, and
the contract file that holds it. Report automated `kiso-check` results apart
from manual findings, and state which checks ran and which did not (including
live and terminal runtime checks).
