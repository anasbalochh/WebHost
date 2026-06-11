# Viva / Demo Notes

Quick reference for the lab exam. Memorize the headers — the rest is talking points.

## 1. What does the project do? (30-second pitch)

"MiniHost is a self-hosted web hosting platform — like a stripped-down Vercel or DigitalOcean App Platform. Users sign up through a control panel and deploy real websites that each run inside their own isolated Docker container. The platform handles routing, resource limits, live monitoring, and Git-push auto-deploys."

## 2. Why not just use Cloudflare? (the question the teacher asked)

Cloudflare Pages is a **CDN + edge proxy** — it caches static files at the edge. It does **not** run arbitrary containers, it does **not** give you per-site CPU/RAM quotas, it does **not** let you SSH into a real Linux environment.

MiniHost is closer to **Vercel + DO App Platform + cPanel** combined: actual container hosting with full control.

## 3. Three killer features (when the examiner asks "what's special?")

| # | Feature                       | One-line proof                                                                           |
|---|-------------------------------|------------------------------------------------------------------------------------------|
| 1 | Live container monitoring     | WebSocket streams `docker stats` at 1 Hz → CPU%, mem%, net I/O graphs in the UI         |
| 2 | One-click app templates       | Pick Static / Node / PHP / WordPress, get a running container in <10s                    |
| 3 | Git webhook auto-deploy       | POST to `/webhooks/<token>` triggers pull + rebuild — works with GitHub/GitLab          |

## 4. Tech stack (memorize the words)

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Node.js + Express, `dockerode` for Docker SDK, `better-sqlite3` for DB, `ws` for WebSockets, `jsonwebtoken` + `bcrypt` for auth
- **Infrastructure**: Docker, Nginx, Docker Compose
- **Hosted-app stacks**: nginx:alpine (static), node:20-alpine, php:8-apache, wordpress:latest

## 5. Standard exam questions + answers

**Q: How does isolation work?**
Each hosted site is a separate Docker container with `--memory=256m --cpus=0.5` limits set via the Docker Engine API. Containers can't see each other's processes or filesystem. They share an internal bridge network only so Nginx can reach them.

**Q: How does the subdomain routing work?**
When a site is created, the backend writes an Nginx server block to `/etc/nginx/conf.d/sites/<subdomain>.conf` that proxies `<subdomain>.localhost` to the container's internal hostname. Then it sends `nginx -s reload` via `docker exec`. Browsers resolve `*.localhost` to 127.0.0.1 automatically — no hosts file edits.

**Q: What's the database schema?**
Two tables: `users` (id, email, password_hash, role, created_at) and `sites` (id, user_id, name, subdomain, template, container_id, status, webhook_token, cpu_limit, mem_limit, created_at).

**Q: How does the backend talk to Docker?**
Through the Docker Engine API, exposed as `/var/run/docker.sock` and bind-mounted into the backend container. The `dockerode` npm package wraps the HTTP API.

**Q: Security concerns?**
1. Mounting docker.sock = root on host. Mitigation in production: use a docker-socket-proxy that only exposes specific endpoints.
2. JWT secret is in env — must be rotated in production.
3. No rate limiting on auth — would add `express-rate-limit` for production.
4. SSL not enabled in localhost demo — Nginx template is Let's Encrypt-ready.

**Q: What if two users pick the same subdomain?**
DB has a UNIQUE constraint on `sites.subdomain`. Backend returns 409 Conflict and the UI shows an inline error.

**Q: How do you handle a container that crashes?**
Containers are created with `RestartPolicy: { Name: 'unless-stopped' }` — Docker restarts them automatically. Backend polls status every 10s and updates the DB.

**Q: How does the live monitoring not kill performance?**
The WebSocket only opens while the user has the site-detail page open. Backend uses Docker's streaming `stats` endpoint (long-lived HTTP, no polling). One stream per open page.

## 6. Live demo script (5 minutes)

1. `docker compose ps` — show all three services running (1 min)
2. Open dashboard, register, log in (30s)
3. Click **New Site**, pick **Static HTML**, subdomain `demo` → **Deploy** (30s)
4. `docker ps` in another terminal — show the new container appeared (30s)
5. Visit `http://demo.localhost:8080` — show the placeholder page (30s)
6. Back in dashboard, click into the site — show the **live CPU/RAM graphs** updating in real time (1 min)
7. Click **Logs** tab — show streaming Nginx access logs (30s)
8. Stop the site → show container disappears from `docker ps` (30s)

## 7. Future work (impresses the examiner)

- Replace SQLite with Postgres + connection pooling
- Replace direct docker.sock with docker-socket-proxy
- Add Prometheus + Grafana for historical metrics
- Add Let's Encrypt cert-bot integration for real HTTPS
- Multi-host: replace local Docker with a Kubernetes cluster — same UI, different orchestrator
- Billing module: cost = (CPU × hours) + (RAM × hours) + bandwidth
