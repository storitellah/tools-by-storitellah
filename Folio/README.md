# Folio

**An installable, cloud-editable CV by [Storitellah](https://storitellah.com).**

Folio turns a CV into a small web app. The public page keeps the CV's minimal structure (blue section labels on the left, entries on the right, thin rules between sections). Visitors can read it on any screen, save it as an A4 PDF and install it like an app. You edit it from any browser at `/edit.html`. When you publish, the live page updates straight away, with no redeploy needed.

It runs on **Cloudflare Pages**: static files plus three small Pages Functions, with the CV stored in **Workers KV**. There's no build step and no dependencies.

```
Folio/
├── public/                 ← the site (Pages "build output directory")
│   ├── index.html          ← the CV people see
│   ├── edit.html           ← the editor (password-protected publishing)
│   ├── cv.json             ← the starting CV, used until you first publish
│   ├── folio.js / .css     ← renderer and sheet styles, shared by both pages
│   ├── manifest.webmanifest, sw.js, icons/   ← installable PWA, works offline
│   └── _headers
├── functions/api/          ← cloud API (Cloudflare Pages Functions)
│   ├── cv.js               ← GET the published CV, PUT a new one
│   ├── history.js          ← list / fetch earlier versions
│   └── auth.js             ← password check for the editor
├── lib/shared.js
└── wrangler.toml
```

## Deploy on Cloudflare (once)

1. **Push this repo to GitHub** (done if you're reading this there).
2. In the Cloudflare dashboard, go to **Workers & Pages → Create → Pages → Connect to Git** and pick this repository.
   - **Production branch:** the branch you merge into (this repo's default branch)
   - **Framework preset:** None
   - **Build command:** *(leave empty)*
   - **Build output directory:** `public`
   - **Root directory (advanced):** `Folio`
3. **Create the KV store:** go to **Storage & Databases → KV → Create**, and name it `folio-cv`.
4. In your Pages project, go to **Settings → Bindings → Add → KV namespace**. Set the variable name to **`CV_STORE`** and choose `folio-cv`.
5. In **Settings → Variables and Secrets → Add**, choose type **Secret**, set the name to **`EDIT_PASSWORD`** and enter a long password of your choice.
6. **Redeploy** (Deployments → ⋯ → Retry deployment) so the binding and secret take effect.
7. *(Optional)* Under **Custom domains**, add something like `cv.storitellah.com`.

> Deploying from the CLI instead? Run `npx wrangler kv namespace create CV_STORE`, paste the id into `wrangler.toml`, then `npx wrangler pages deploy` from the `Folio` folder and `npx wrangler pages secret put EDIT_PASSWORD --project-name folio-cv`.

## Updating your CV

1. Open `https://<your-site>/edit.html` (also linked as **Edit** in the page footer, and as an app shortcut once installed).
2. Sign in with your `EDIT_PASSWORD`.
3. Edit the header, contacts and sections. The preview on the right updates as you type. You can add, remove and reorder entries and whole sections. Each section has a layout:
   - **Entries:** a bold title, a date on the right, an optional subtitle, then text.
   - **Lines:** one row per item with the date on the right (used for Grants).
   - **Inline list:** `a · b · c` (used for Skills).
4. Press **Publish** (or ⌘/Ctrl-S). The live page shows the new version on its next load.

More things you can do in the editor:
- **History** keeps the last 30 published versions. Load one, then publish to roll back.
- **Export / Import** downloads or loads the CV as `cv.json`. This gives you a backup, or a way to edit offline.
- **Drafts survive.** Unpublished edits are kept on the device you're editing on.
- **Edit without publishing** works anywhere, even without the cloud API. Export the result and commit it as `public/cv.json` if you like.

Until you publish for the first time, the site shows `public/cv.json` from the repo. After that, the cloud copy wins. Editing `cv.json` in Git and redeploying will **not** override a published cloud version, so use the editor (or Import) instead.

## Installing

- **Chrome / Edge / Android:** use the **Install app** button in the top bar, or the install icon in the address bar.
- **iPhone / iPad:** in Safari, tap **Share → Add to Home Screen**.

The app works offline with the last version it saw.

## Credit

The CV footer and the PDF carry a small "Made with Folio by Storitellah · storitellah.com" line. It's on by default. To turn it off, untick it under **Look** in the editor, where you can also change the accent colour.

## Security notes

- Only `PUT /api/cv` and `/api/history` need the password. The CV itself is public, as a CV should be.
- The password is a Cloudflare secret. It is never in the repo, and the editor keeps it only in that browser tab's session storage.
- Saves are validated and size-limited, so a bad save can't break the public page.

## Run it locally

```bash
cd Folio
echo 'EDIT_PASSWORD=dev' > .dev.vars
npx wrangler pages dev --kv CV_STORE
```

Then open http://localhost:8788 and http://localhost:8788/edit.html.

## Build chat

[`CHAT.md`](CHAT.md) is the conversation this tool was built in. A copy is embedded in `public/index.html`, so **Download the build chat** in the page footer always works. After editing `CHAT.md`, run `python3 Scripts/embed_chat.py Folio`.
