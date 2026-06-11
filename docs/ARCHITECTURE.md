# MiniHost Architecture

## High-level flow

```
                  ┌──────────────┐
   Browser ─────► │  React UI    │  :3000  (Vite dev / Nginx static build)
                  └──────┬───────┘
                         │ REST + WebSocket
                         ▼
                  ┌──────────────┐    Docker Engine API
   Webhook  ────► │  Express API │ ─────────────────► spins/stops/queries
                  │  (Node.js)   │                    user containers
                  └──────┬───────┘
                         │ writes
                         ▼
                  ┌──────────────┐
                  │ Nginx proxy  │  :8080 ─► routes *.localhost to right container
                  └──────────────┘
```

## Components

| Component  | Tech                       | Role                                            |
|------------|----------------------------|-------------------------------------------------|
| Frontend   | React + Vite + Tailwind    | Control panel UI                                |
| Backend    | Node.js + Express + dockerode | Auth, site CRUD, container orchestration     |
| Database   | SQLite (better-sqlite3)    | Users + sites metadata                          |
| Proxy      | Nginx                      | Subdomain → container routing                   |
| Hosted apps| Docker containers          | Each user site runs in its own container        |

## Container lifecycle

1. **Create**: User picks a template (static / node / php / wordpress). Backend pulls/builds the image, creates a container on `minihost_net`, assigns a subdomain like `mysite.localhost`.
2. **Route**: Backend writes `/etc/nginx/conf.d/sites/mysite.conf` and signals Nginx to reload (`docker exec nginx -s reload`).
3. **Monitor**: WebSocket endpoint `/ws/stats/:siteId` streams `docker stats` for that container at 1 Hz.
4. **Deploy**: Webhook URL `/webhooks/:token` triggers a `git pull` + `docker restart` on the container.
5. **Destroy**: Backend stops + removes the container, removes the Nginx vhost, reloads.

## Resource isolation

Containers are created with `HostConfig.Memory` and `HostConfig.NanoCpus` set per the user's quota (default: 256 MB RAM, 0.5 CPU). Network is shared internally via the `minihost_net` bridge so Nginx can reach them by container name.

## Security notes (lab-scope)

- JWT auth, bcrypt password hashing.
- Docker socket mounted into backend — in production this would be replaced by a privileged proxy (e.g. tecnativa/docker-socket-proxy). Documented as a known limitation in the viva notes.
- SQLite for simplicity; would be Postgres in production.
- SSL is omitted for the localhost demo but the Nginx template is Let's Encrypt-ready.
