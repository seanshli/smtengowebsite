# enGo website: notes for coding agents

This repository is public. Keep secrets, internal paths, account names and customer details out of it.

Vue 3 + Vite + TypeScript + vue-i18n; Vercel functions in `api/`. Read `DESIGN.md` before UI work and
`DEPLOYMENT.md` before deploy or env work.

**A merge to `main` is a production deploy.** Work on a branch and open a PR; never push to `main`.

## Gates (run before every PR; CI runs the same once the PR is ready)

```bash
npm run type-check
npm run lint:ci          # errors block; `npm run lint` also autofixes
npx vitest run
npm run build            # Vercel runs this, CI does not
```

## Rules the tests enforce

- **Every string in every locale**: `src/locale/{zh,zhCN,en,ja,fr,es}.ts` and the localized fields in `src/data/*.json`.
- **Legal pages are controlled documents.** After changing `public/terms*`, `privacy*` or `return-policy*`, run
  `node scripts/legal-register.mjs bump <id> <A.n> "<change>"`. Wording changes need legal review first.
- **Run `npm run sitemap:bump`** after editing a view or a data file.
- **Runtime and prerendered `<head>` must match** (`seoParity.test.ts`, `shellParity.test.ts`).
- **`designTells.test.ts`** guards the design system and the wording that public copy may not use.

## Generated files: regenerate, do not edit

`docs/LEGAL_DOCUMENT_REGISTER.md` (`legal:register`), the knowledge markdown (`gen:knowledge`), the manual index
(`gen:manuals`) and `scripts/sitemap-lastmod.json` (`sitemap:bump`).

## Public copy

Never state a capability, number, customer or status that has not been confirmed. Generated pictures carry 示意圖.
