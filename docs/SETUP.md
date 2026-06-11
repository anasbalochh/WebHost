# Setup

## Prerequisites

- Docker Desktop (Windows / Mac / Linux) — tested with Docker 29.x
- 4 GB free RAM
- Free ports: 3000 (dashboard), 4000 (API), 8080 (Nginx proxy)

## Run it

```powershell
cd C:\Users\Anasss\Downloads\minihost
docker compose up -d --build
```

Wait ~30 seconds for builds to finish. Then:

- Dashboard: http://localhost:3000
- API health: http://localhost:4000/health
- Hosted sites: http://<subdomain>.localhost:8080  (e.g. http://demo.localhost:8080)

> **Note on `*.localhost`**: Modern browsers (Chrome, Edge, Firefox) automatically resolve `anything.localhost` to `127.0.0.1`. No hosts-file editing required.

## First-time use

1. Open http://localhost:3000
2. Click **Register** — create an account (first account becomes admin)
3. Click **+ New Site**
4. Pick a template, give it a subdomain (e.g. `demo`)
5. Hit **Deploy** — backend pulls the template image, starts the container, wires up Nginx
6. Visit http://demo.localhost:8080

## Stopping / cleanup

```powershell
docker compose down            # keep data
docker compose down -v         # wipe everything including hosted sites
```

## Troubleshooting

| Problem                                              | Fix                                                                 |
|------------------------------------------------------|---------------------------------------------------------------------|
| "permission denied on docker.sock"                   | On Linux: add your user to the `docker` group. On Windows: Docker Desktop handles this automatically. |
| Site shows 502 Bad Gateway                           | Container still booting — wait 5s and refresh. Check logs in dashboard. |
| `docker compose up` fails on port 3000/4000/8080     | Edit the port mappings in `docker-compose.yml`.                     |
