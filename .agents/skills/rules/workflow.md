# Svelte UI & Git PR Workflow

1. **One Branch per Task:** Never commit directly to `main`. Before starting each task, run `git checkout main && git pull` and create a dedicated branch:
   - Bug fixes: `git checkout -b fix/<short-kebab-name>`
   - UI changes: `git checkout -b feat/ui-<short-kebab-name>`
2. **Design System Integration (Svelte):**
   - Follow layout hierarchy and spacing rules from `.agent/skills/oil-ui/SKILL.md`.
   - Apply Apple Liquid Glass effects from `.agent/skills/apple-liquid-glass/SKILL.md` strictly to floating navigation, toolbars, modals, and cards (never on main text/content). Adapt `assets/tokens.css` and `assets/refraction.js` cleanly into Svelte.
3. **Verify & Open PR:**
   - Run `npm run check` and `npm run build` (fix any TypeScript/Svelte errors before committing).
   - Commit with a clean conventional message (`fix: ...` or `feat(ui): ...`).
   - Push (`git push -u origin HEAD`) and open a PR using `gh pr create --title "<title>" --body "<summary>"`.
   - Switch back to `main` (`git checkout main`) before starting the next task.