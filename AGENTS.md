# Project rules

- Never run `git push` or `prisma db push`. Change the database with `npx prisma migrate dev --name <name>`.
- Find a shop only by the domain (`getSite`) and a merchant's site only with `getMySite` or `getEditableSite`. Never trust an ID or price from the browser.
- Prices, stock and totals come from the ERP. Do not calculate an order total here.
- Every text goes in `src/i18n`, in Bangla and English.
- Themes only decide how pages look. Keep cart and checkout logic out of them.
- Comments explain why, not what.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
