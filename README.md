# xmlking/ui

A [shadcn GitHub registry](https://ui.shadcn.com/docs/registry/github) of component suites for shadcn's `ui-sdk-*` styles, built on [Vercel UI SDK](https://ui-sdk.dev):

```bash
bunx shadcn@latest add xmlking/ui/form-fields          # the whole form suite
bunx shadcn@latest add xmlking/ui/text-field#v0.1.0    # one item, pinned to a release
```

| Suite | Installs to        | What's in it                                                                                                                                                  |
| ----- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| form  | `components/form/` | 20 TanStack Form fields, `useAppForm`, form components                                                                                                        |
| sumo  | `components/sumo/` | Primitives the ui-sdk styles don't ship: rating, segmented control, file upload, toaster                                                                      |
| auth  | `components/auth/` | Better Auth views, user menu and settings, with 17 plugins: passkeys, two-factor, organizations, admin, API keys, billing, AI agents and more, on `lib/auth/` |

## Repository

| Path            | What it is                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------- |
| `registry.json` | The registry manifest the shadcn CLI reads. Generated; commit it with the code                  |
| `packages/ui`   | The registry source (`src/`), demos, browser specs and the generator                            |
| `apps/docs`     | The docs site (Fumapress on Astro): home page, docs, and the live demos in `src/examples/`      |
| `apps/web`      | A TanStack Start app: a form using every field, and the auth suite on a real Better Auth server |

## Development

A Vite+ monorepo on bun. Run everything from the root:

```bash
vp install                               # install dependencies
vp run dev                               # docs at http://localhost:4321
vp run web#dev                           # web app at http://localhost:3000
vp test                                  # browser specs (Chromium), and server plugin specs (Node)
vp check                                 # format, lint, typecheck
vp run @xmlking/ui#registry:generate     # rewrite registry.json after changing a suite
vp run ready                             # all checks, the registry check and both app builds
```

`apps/web` runs Better Auth on SQLite (Node's built-in `node:sqlite`, in `apps/web/.data/`), with every auth plugin. Its emails are sent with [Email SDK](https://email-sdk.dev): through Resend or SMTP when `apps/web/.env` sets one, else to a development mailbox at <http://localhost:3000/mail>. Copy `apps/web/.env.example` to `apps/web/.env` to set its variables: GitHub sign in shows up when `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are set, `ADMIN_EMAILS` (comma-separated) names the accounts that get the Admin tab, besides the first one, Cloudflare Turnstile guards sign in and sign up with Cloudflare's always-passing testing keys unless `VITE_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are set, the Billing tab works once Stripe's test-mode `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `STRIPE_PRO_PRICE_ID` are set, and production needs `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`.

The docs deploy to GitHub Pages at <https://xmlking.github.io/ui/> when you run the **Deploy Docs** workflow from the Actions tab (Settings → Pages → Source must be "GitHub Actions"). It builds with `SITE_URL` and `DOCS_BASE_PATH` taken from the Pages settings, so the site moves to the root by itself if you add a custom domain.

Behind a TLS-inspecting proxy, point Node at your organization's root certificate with `NODE_EXTRA_CA_CERTS` so `shadcn` can read from GitHub.

## Releases

GitHub registries don't pass a ref on to an item's dependencies, so a release pins them:

```bash
REGISTRY_REF=v0.1.0 vp run @xmlking/ui#registry:generate   # internal deps → xmlking/ui/<item>#v0.1.0
git commit -am "chore: release v0.1.0" && git tag v0.1.0
vp run @xmlking/ui#registry:generate                       # back to unpinned on main
```

See [packages/ui/README.md](packages/ui/README.md) for the layout rules and how to add an item or a suite.
