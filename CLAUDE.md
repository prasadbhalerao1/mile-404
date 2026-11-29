@AGENTS.md

## Claude Code
- Subagents in `.claude/agents/`: `qa-reviewer` (hostile judge), `a11y-reviewer`, `horror-director` (pacing and restraint).
- Skills: Remotion skills (installed from remotion-dev/skills) and `verify-404`.
- Before saying any routing or deploy change is done, run `npm run verify:404` against the affected server and report the result.
- Git commit messages: plain, no AI attribution lines.
