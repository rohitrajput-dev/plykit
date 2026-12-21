# Plykit — 47 browser tools with an optional Cloudflare Worker

This repository contains the complete frontend, compiled static assets, editable application code and optional Worker. All tools work locally by default. No AI binding, secrets, paid services, storage or domain routes are configured.

## Deploy a separate preview

1. Extract this ZIP. Create an empty private GitHub repository. Use GitHub Desktop to clone the empty repository, copy all extracted contents into its root, commit and push. The repository root should show package.json, package-lock.json, wrangler.jsonc, src, dist, client and worker together. Keep dist tracked because it includes the HTML, fonts, artwork and bundled model files used by the build. For browser uploads, upload dist first and the remaining folders and files in a second batch.
2. In Cloudflare Workers & Pages create a **new Worker** from that repository. Use the name **plykit-edge-preview**, matching wrangler.jsonc. If this name is already used, choose a new name in both places. Keep the root at the repository root. Use Node 24 and npm with the included lockfile.
3. Set the build command to **npm run build && npm test** and the deploy command to **npx wrangler deploy**. Workers Builds installs dependencies automatically. Wrangler serves dist via the ASSETS binding. No Pages output setting or API key is needed. Do not attach a custom domain during testing.
4. Visit the resulting workers.dev URL and open /api/health on that host. Expect qr and pdfMerge true. Check both local and server modes with synthetic inputs. If the result says it was processed locally, the Worker did not supply that result. Production CPU time can differ from local testing.
5. If only static hosting is desired, use Cloudflare Pages with the existing dist folder and no build step. The server options will fall back to local processing. Do not publish the whole repository as static files.

## Local development

Install Node.js 24, then run these commands in the extracted folder.

    npm ci
    npm run build
    npm test
    npx wrangler deploy --dry-run
    npm run dev

Use the localhost URL printed by Wrangler. The dry run only bundles the Worker. The separate npm run deploy command publishes to the configured Cloudflare account and should only be used intentionally.

## What goes to the server

Only QR Code Generator and PDF Merger offer an unchecked, single-use server option. They probe GET /api/health before transmission. Results are never intentionally stored or publicly cached. Cloudflare may process normal network metadata. A failed request can still reach the Worker. Use local mode for sensitive content.

- POST /api/qr accepts raw UTF-8 text up to 512 bytes in the request body. The Worker returns a module matrix. The browser renders the PNG at the chosen size.
- POST /api/pdf/merge accepts 2–4 multipart PDFs, 512 KiB per file, 1 MiB of content total and 20 pages total. File names are replaced with generic names before upload. Page count is checked on the Worker. Page copying may discard forms, bookmarks or signatures.
- Both endpoints require X-Plykit-Action set to process. This prevents simple cross-origin form submissions but is not authentication. These are public endpoints on a public Worker. Monitor quotas and apply suitable rate limiting before wide rollout.
- POST /api/support sends support messages. See SUPPORT.md.

The client uses a five-second network timeout and falls back locally. Size checks cannot guarantee compliance with the Free CPU budget. The server options are experimental and may be slower than local processing. No speedup is assumed.

