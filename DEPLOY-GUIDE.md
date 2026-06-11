# MiniHost — Step-by-Step Manual Deployment Guide

This guide walks you through deploying a **complete public Git repository** on MiniHost
from scratch, manually, with every single step explained. Follow it top to bottom and
your site will be live and running in its own Docker container.

> If you only want the short version: start the stack → open the dashboard → register →
> "Deploy a site" → paste your Git URL → wait for the build → open
> `http://<subdomain>.localhost:8081`. The rest of this document explains every detail
> and how to fix things when they go wrong.

---

## Table of contents

1. [How MiniHost deploys a repo (the big picture)](#1-how-minihost-deploys-a-repo-the-big-picture)
2. [Prerequisites](#2-prerequisites)
3. [Step 1 — Start the platform](#3-step-1--start-the-platform)
4. [Step 2 — Verify everything is running](#4-step-2--verify-everything-is-running)
5. [Step 3 — Open the dashboard and create your account](#5-step-3--open-the-dashboard-and-create-your-account)
6. [Step 4 — Check that your repo is "MiniHost-ready"](#6-step-4--check-that-your-repo-is-minihost-ready)
7. [Step 5 — Deploy from a Git URL (field by field)](#7-step-5--deploy-from-a-git-url-field-by-field)
8. [Step 6 — Watch the first build](#8-step-6--watch-the-first-build)
9. [Step 7 — Open your live site](#9-step-7--open-your-live-site)
10. [Step 8 — Updating your site (redeploy)](#10-step-8--updating-your-site-redeploy)
11. [Step 9 — Managing the site](#11-step-9--managing-the-site)
12. [Troubleshooting (read this if you see 502)](#12-troubleshooting-read-this-if-you-see-502)
13. [Appendix — Doing it fully by hand with raw Docker commands](#13-appendix--doing-it-fully-by-hand-with-raw-docker-commands)

---

## 1. How MiniHost deploys a repo (the big picture)

When you deploy a Git repo, MiniHost does the following automatically inside a fresh,
isolated Docker container (`node:20-alpine`):

1. **Installs git** in the container.
2. **Clones** your public repo into `/site`.
3. **Detects the app folder** — if your app lives in a subfolder like `frontend/`,
   `client/`, `web/`, `www/`, or `app/`, it uses that; otherwise it uses the repo root.
4. **Installs dependencies** (`npm install`) in that folder.
5. **Builds** the app (`npm run build`) if a `build` script exists.
6. **Serves** the result on **port 3000** inside the container:
   - If a static build is found (an `index.html` in `dist`, `build`, `out`, `public`,
     `.output/public`, or the same folders under your subfolder), it serves those files.
   - Otherwise, if there's a root `index.html`, it serves the repo as static files.
   - Otherwise, it runs `npm start` (your app must then listen on port **3000**).
7. **Generates an Nginx config** that maps `http://<subdomain>.localhost:8081` to your
   container, and reloads Nginx.

So a deploy "runs perfectly" when **something ends up listening on port 3000** inside the
container — either a static file server (for built/static sites) or your own server
(`npm start`).

---

## 2. Prerequisites

You need these installed and running on your machine (Windows):

- **Docker Desktop** — must be **started and fully running** (whale icon steady in the
  tray). MiniHost runs entirely in Docker.
- A **modern browser** (Chrome, Edge, or Firefox). These automatically resolve any
  `*.localhost` address to your own machine — that's how subdomain routing works without
  editing any hosts file.
- A **public Git repository URL** (GitHub/GitLab), e.g.
  `https://github.com/yourname/your-repo`. Private repos are not supported.

> The project lives at `C:\Users\Anasss\Downloads\minihost`. All commands below assume you
> run them from that folder in **PowerShell**.

---

## 3. Step 1 — Start the platform

Open PowerShell and run:

```powershell
cd C:\Users\Anasss\Downloads\minihost
docker compose up -d --build
```

What this starts (4 containers):

| Container | Purpose | Address |
|---|---|---|
| `minihost-db` | PostgreSQL database (stores users + sites) | internal only |
| `minihost-backend` | Control-plane API (auth, creates site containers) | `http://localhost:4000` |
| `minihost-frontend` | The dashboard UI | `http://localhost:3000` |
| `minihost-nginx` | Reverse proxy that routes site subdomains | `http://localhost:8081` |

The first run downloads images and builds, so it can take a few minutes. Subsequent
starts are fast.

---

## 4. Step 2 — Verify everything is running

```powershell
docker compose ps
```

You want to see `minihost-db`, `minihost-backend`, `minihost-frontend`, and
`minihost-nginx` all **Up** (the db should say **healthy**). Then confirm the API is
alive:

```powershell
curl.exe http://localhost:4000/health
```

Expected response:

```json
{"ok":true,"uptime":...}
```

If the backend is not `Up`, see [Troubleshooting](#12-troubleshooting-read-this-if-you-see-502).

---

## 5. Step 3 — Open the dashboard and create your account

1. Open **http://localhost:3000** in your browser.
2. **Register** an account (email + password, at least 6 characters).
   - The **first account ever registered automatically becomes the admin**.
3. You'll land on the dashboard, which lists your sites (empty at first).

---

## 6. Step 4 — Check that your repo is "MiniHost-ready"

Before deploying, make sure your repo is one of the supported shapes. This is the single
most important step for it to "run perfectly".

Your repo will work if it is **any** of these:

- **A plain static site** — has an `index.html` at the repo root (and CSS/JS next to it).
- **A frontend build tool app** (Vite, CRA, etc.) — running `npm run build` produces a
  static folder named `dist`, `build`, `out`, or `public`.
  - Monorepo is fine: if the app is in a subfolder (`frontend/`, `client/`, `web/`,
    `www/`, `app/`), MiniHost builds inside it and serves its `dist`/`build`/etc.
- **A long-running Node server** — `npm start` works **and the server listens on port
  3000** (read `process.env.PORT` and default to 3000).

It will **fail** if:

- There's no build output **and** no `start` script (nothing to serve) → you'll get a 502.
- Your server listens on a port other than **3000**.
- The repo is private or the URL is wrong.

> Tip: open your repo's `package.json` and confirm you have a `build` script (for static
> apps) or a `start` script that binds to port 3000 (for servers).

---

## 7. Step 5 — Deploy from a Git URL (field by field)

1. Click **Deploy a site** (or **New site**) in the dashboard.
2. Make sure the **From Git URL** tab is selected.
3. Fill in each field:

| Field | What to enter | Notes |
|---|---|---|
| **Git repository URL** | `https://github.com/yourname/your-repo` | Must be a **public** http(s) URL. The `.git` suffix is optional. |
| **Site name** | Any label, e.g. `My Portfolio` | Just for display. Auto-filled from the repo name. |
| **Subdomain** | lowercase letters/numbers/hyphens, e.g. `myportfolio` | Your site will live at `http://myportfolio.localhost:8081`. Must be unique. Use the **random** button if unsure. |
| **CPU limit (cores)** | `1.0` recommended for builds | Range 0.1–2. Higher = faster build. |
| **RAM limit (MB)** | **see below** | Range 64–2048. |

### Choosing the RAM limit (important!)

The default **256 MB is too small to *build* most React/Vite apps** and the build will be
killed (leading to a 502). Use:

- **Static HTML site (no build):** 128–256 MB is fine.
- **Vite / React / Next / CRA build:** set **1024–1536 MB**. You can lower it later; the
  build is the memory-hungry part.
- **Node server app:** 256–512 MB is usually enough.

4. Click **Deploy**. The button shows "Deploying — provisioning container, wiring
   Nginx…", then takes you to the **site detail page**.

---

## 8. Step 6 — Watch the first build

The first deploy is the slow one. On a typical connection it takes **2–10 minutes**
because the container must install git, `npm install` all dependencies, and build. Until
the build finishes, **nothing is listening yet**, so the site URL will show **502 Bad
Gateway** — this is normal during building.

Watch progress on the site detail page:

- The **Container logs** panel → click **Refresh** to see live output. You're looking for:
  - `app directory: /site` or `app directory: /site/frontend`
  - `installing dependencies ...`
  - `building ...` → a Vite/webpack build summary
  - `serving static build from /site/dist` (or `/site/frontend/dist`)
  - `Accepting connections at http://localhost:3000` ✅ — this means it's ready.

Or from PowerShell (replace the name with your subdomain):

```powershell
docker logs -f minihost-site-<your-subdomain>
```

Press `Ctrl+C` to stop following the logs.

---

## 9. Step 7 — Open your live site

Once the logs say `Accepting connections at http://localhost:3000`, open:

```
http://<your-subdomain>.localhost:8081
```

Example: `http://myportfolio.localhost:8081`

- Use a **browser** — it resolves `*.localhost` automatically. (Command-line tools like
  `curl` don't, so for a quick CLI check use:
  `curl.exe -H "Host: <subdomain>.localhost" http://localhost:8081/`.)
- The link is also shown clickable at the top of the site detail page.

Your site is now hosted in its own isolated container with live CPU/RAM/network graphs on
the detail page.

---

## 10. Step 8 — Updating your site (redeploy)

When you push new commits to your repo, pull them into MiniHost in either way:

- **Manual:** open the site detail page → click **Redeploy**. This destroys the old
  container, re-clones the latest commit, rebuilds, and re-wires Nginx.
- **Automatic (Git webhook):** on the site detail page, copy the **Git deploy webhook**
  URL (looks like `http://localhost:4000/webhooks/<token>`). Add it as a push webhook in
  your GitHub/GitLab repo settings. Every push then triggers a redeploy. You can also fire
  it manually:

```powershell
curl.exe -X POST http://localhost:4000/webhooks/<your-token>
```

---

## 11. Step 9 — Managing the site

From the site detail page:

- **Stop** — stops the container (frees CPU/RAM; site goes offline).
- **Start** — starts it again.
- **Restart** — restarts the container.
- **Redeploy** — rebuild from the latest commit (Git sites only).
- **Delete** — stops, removes the container, deletes the Nginx route, and removes the site
  from the dashboard. This is permanent.

---

## 12. Troubleshooting (read this if you see 502)

A **502 Bad Gateway** means Nginx reached the platform but your site's container is not
serving on port 3000. Work through these in order.

### A) "It's probably still building"
First deploys are slow. Check the logs (Step 6). If you see `installing dependencies` or
`building`, just **wait** — the 502 will clear once you see `Accepting connections`.

### B) Build was killed / out of memory
If the logs stop abruptly during `npm install` or `building`, or the container keeps
restarting, you likely ran out of RAM. **Delete the site and redeploy with RAM set to
1024–1536 MB** (see Step 5).

### C) `npm error Missing script: "start"`
Your repo has no build output **and** no `start` script, so there's nothing to serve.
Fix the repo so that it either:
- produces a static build in `dist`/`build`/`out`/`public` (or the same under your app
  subfolder), **or**
- has a `start` script that runs a server listening on **port 3000**.

### D) Server runs but still 502
Your `npm start` server is probably listening on the wrong port. Make it listen on
**3000** (e.g. `const port = process.env.PORT || 3000`).

### E) The subdomain doesn't load at all
- Use a real browser (not `curl`) — `*.localhost` only auto-resolves in browsers.
- Confirm you used the right subdomain and the `:8081` port.

### F) First deploy is extremely slow
This environment can be slow reaching the Alpine/npm download servers (installing git
alone can take ~1–2 minutes). This is network speed, not a bug — be patient on the first
build. Redeploys reuse nothing inside a fresh container, so they're slow too.

### G) Useful inspection commands

```powershell
# All site containers and their state
docker ps -a --filter "name=minihost-site"

# Logs for a specific site
docker logs --tail 50 minihost-site-<subdomain>

# Is the app actually listening on 3000 inside the container?
docker exec minihost-site-<subdomain> sh -c "netstat -tln | grep :3000"

# Nginx errors (shows which upstream failed)
docker logs --tail 30 minihost-nginx
```

---

## 13. Appendix — Doing it fully by hand with raw Docker commands

You normally never need this — the dashboard does it for you. But to understand what
MiniHost performs under the hood, here's the equivalent done manually for a Vite app:

```powershell
# 1. Make sure the shared network exists (compose already creates it)
docker network create minihost_net 2>$null

# 2. Run a build+serve container for your repo (serves on container port 3000)
docker run -d --name minihost-site-demo --network minihost_net `
  --memory 1536m --cpus 1 `
  -e REPO_URL=https://github.com/yourname/your-repo `
  node:20-alpine sh -c "apk add --no-cache git; git clone --depth 1 \$REPO_URL /site; cd /site; (cd frontend 2>/dev/null && npm install && npm run build) || (npm install && npm run build); npx --yes serve -s frontend/dist -l 3000 || npx --yes serve -s dist -l 3000"

# 3. Create an Nginx vhost that proxies demo.localhost -> the container
#    (MiniHost writes this file into the nginx_sites volume automatically)
```

The dashboard automates all of the above plus the Nginx config generation and reload, the
resource limits, the webhook token, and the live stats — which is the whole point of
MiniHost.

---

Happy hosting. If a deploy misbehaves, the **Container logs** panel on the site detail
page is almost always the fastest way to see exactly what went wrong.
