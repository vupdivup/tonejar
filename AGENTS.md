# AGENTS.md

Tone Jar gives randomized piano practice prompts: keys, scales, chords, progressions and solfege. It is a Vite + TypeScript app, installable as a PWA, with no UI framework.

## Commands

- `npm run dev`: dev server
- `npm test`: unit tests (Vitest)
- `npm run typecheck`: type check only
- `npm run build`: type check, then production build to `dist/`
- `npm run icons`: regenerate PWA icons from `public/icon.svg`

Run `npm test` and `npm run typecheck` before you call a change done.

## Git workflow

`main` is protected by a GitHub ruleset ("Protect main") with no bypass, admins included:

- Never commit or push straight to `main`: a direct push is rejected. Work on a branch and open a pull request.
- PRs need no approvals, but every review thread must be resolved before merging.
- Squash merge is the only merge method. The PR title becomes the commit title and the PR description its body, so write both as the final commit message.
- History stays linear: no merge commits, no force-pushes to `main`, and `main` can't be deleted.
- Merged branches are deleted automatically. Merging to `main` deploys to GitHub Pages.

## Design guidelines

The app is used at the piano, on a phone or tablet propped on the music stand. Its visual language is the Lead Sheet design system: read `DESIGN.md` before changing any UI.

1. **Mobile and PWA first.** Design for a small touch screen in portrait first, then make sure it scales up to desktop. Respect safe areas, work offline, and never depend on hover.
2. **Primary controls in reach, in as few taps as possible.** The main action (next prompt) must be one tap, large, and easy to hit without looking. Keep common actions on screen; put rarely changed options in settings, not in the way of practice.
3. **Readable like sheet music.** The current prompt is read from a distance mid-performance: large type, high contrast, and a clear hierarchy so the eye finds it at a glance. Keep the screen uncluttered, and make secondary information (the upcoming row, labels) visibly quieter than the prompt.
4. **Light and dark both work.** Check new UI in both color schemes, and use the CSS custom properties in `style.css` instead of hard-coded colors.
5. **Portrait and landscape.** A tablet on a music stand is often in landscape; layouts must hold up in both orientations.
