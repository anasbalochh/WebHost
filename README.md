# WebHost (MiniHost)

A self-hosted mini web hosting platform — deploy sites from Git URLs or templates into isolated Docker containers with dynamic subdomain routing.

Built as an Information Technology Infrastructure lab project.

## Features

- **Container isolation** — each site runs in its own Docker container with CPU/RAM limits
- **Git deploy** — paste a public repo URL; MiniHost clones, builds, and serves it automatically
- **App templates** — Static HTML, Node.js, PHP, WordPress
- **Live stats** — CPU, RAM, and network graphs over WebSockets
- **Webhook redeploy** — push to Git and trigger a rebuild
- **Dynamic routing** — `http://<subdomain>.localhost:8081` via auto-generated Nginx configs

## Quick start

**Requirements:** Docker Desktop, Git

```powershell
git clone https://github.com/anasbalochh/WebHost.git
cd WebHost
docker compose up -d --build
```

| Service | URL |
|---------|-----|
| Dashboard | http://localhost:3000 |
| API | http://localhost:4000 |
| Hosted sites | http://\<subdomain\>.localhost:8081 |

Register the first account in the dashboard — it is promoted to admin automatically.

## Deploy a site

1. Open http://localhost:3000 and sign in
2. Click **Deploy** → paste a public Git URL (e.g. `https://github.com/user/my-site`)
3. Pick a subdomain and click **Deploy**
4. Open `http://<subdomain>.localhost:8081` when the build finishes

For a full step-by-step guide, see [`DEPLOY-GUIDE.md`](DEPLOY-GUIDE.md).

## Project structure

```
WebHost/
├── backend/          # Express API, Docker orchestration, Nginx vhost writer
├── frontend/         # React dashboard (Vite + Tailwind)
├── nginx/            # Edge reverse proxy for hosted sites
├── docker/           # Site runtime images (git-deploy, static, node, php)
├── docs/             # Architecture and viva notes
└── docker-compose.yml
```

## Docs

- [Deployment guide](DEPLOY-GUIDE.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Viva / demo notes](docs/VIVA-NOTES.md)

## License

MIT
