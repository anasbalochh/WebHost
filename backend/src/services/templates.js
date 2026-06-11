// Vercel-style universal deploy script: clone a public Git repo, install deps,
// build if a build script exists, then serve the build output (or repo root).
// Runs inside minihost-git-deploy image (git + serve pre-installed).
export const GIT_DEPLOY_SCRIPT = `set -e
export GIT_TERMINAL_PROMPT=0

echo "[minihost] cloning $REPO_URL ..."
rm -rf /site && git clone --depth 1 --single-branch --filter=blob:none "$REPO_URL" /site
cd /site

# Detect the app directory. Supports monorepos where the web app lives in a
# common subfolder (e.g. a Vite/React app under ./frontend).
APP_DIR=/site
for d in frontend client web www app; do
  if [ -f "/site/$d/package.json" ]; then APP_DIR="/site/$d"; break; fi
done
echo "[minihost] app directory: $APP_DIR"

# Pure static repo — skip npm entirely.
if [ ! -f "$APP_DIR/package.json" ]; then
  if [ -f "$APP_DIR/index.html" ]; then
    echo "[minihost] static site, serving $APP_DIR"
    exec serve -s "$APP_DIR" -l 3000
  fi
  echo "[minihost] nothing buildable found, serving repo root"
  exec serve -s /site -l 3000
fi

echo "[minihost] installing dependencies in $APP_DIR ..."
(
  cd "$APP_DIR"
  if [ -f package-lock.json ]; then
    npm ci --no-audit --no-fund --loglevel=error
  else
    npm install --no-audit --no-fund --loglevel=error
  fi
)

# Only run build when package.json defines a build script.
if node -e "const s=require('$APP_DIR/package.json').scripts; process.exit(s&&s.build?0:1)" 2>/dev/null; then
  echo "[minihost] running build..."
  ( cd "$APP_DIR" && npm run build --loglevel=error )
else
  echo "[minihost] no build script, skipping build"
fi

# Find a static build output to serve (checked in the app dir and repo root).
SERVE_DIR=""
for base in "$APP_DIR" /site; do
  for d in dist build out public .output/public; do
    if [ -z "$SERVE_DIR" ] && [ -f "$base/$d/index.html" ]; then SERVE_DIR="$base/$d"; fi
  done
done

if [ -n "$SERVE_DIR" ]; then
  echo "[minihost] serving static build from $SERVE_DIR"
  exec serve -s "$SERVE_DIR" -l 3000
fi

if [ -f "$APP_DIR/index.html" ]; then
  echo "[minihost] serving static files from $APP_DIR"
  exec serve -s "$APP_DIR" -l 3000
fi

if node -e "const s=require('$APP_DIR/package.json').scripts||{}; process.exit(s.start||s['start:production']?0:1)" 2>/dev/null; then
  echo "[minihost] running npm start"
  cd "$APP_DIR"
  exec npm start
fi

echo "[minihost] nothing buildable found, serving repo root"
exec serve -s /site -l 3000`;

export const GIT_DEPLOY_IMAGE = process.env.GIT_DEPLOY_IMAGE || 'minihost-git-deploy:latest';

export const TEMPLATES = {
  git: {
    label: 'Git Repository (Vercel-style)',
    description: 'Paste a public Git URL — we clone, build, and host it automatically',
    image: GIT_DEPLOY_IMAGE,
    internalPort: 3000,
    env: { PORT: '3000' },
    cmd: ['sh', '-c', GIT_DEPLOY_SCRIPT],
  },
  static: {
    label: 'Static HTML',
    description: 'Plain HTML/CSS/JS served by Nginx',
    image: 'nginx:alpine',
    internalPort: 80,
    env: {},
    cmd: null,
  },
  node: {
    label: 'Node.js (Express)',
    description: 'Hello-world Express server on port 3000',
    image: 'node:20-alpine',
    internalPort: 3000,
    env: {},
    cmd: [
      'sh', '-c',
      `mkdir -p /app && cd /app && cat > server.js <<'EOF'
const http = require('http');
const port = 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end('<h1>Hello from MiniHost — Node.js template</h1><p>Edit /app/server.js inside the container or push code via the webhook.</p>');
}).listen(port, () => console.log('listening on', port));
EOF
node server.js`,
    ],
  },
  php: {
    label: 'PHP 8 (Apache)',
    description: 'Classic LAMP-style PHP stack',
    image: 'php:8-apache',
    internalPort: 80,
    env: {},
    cmd: null,
  },
  wordpress: {
    label: 'WordPress',
    description: 'WordPress with bundled SQLite plugin (no separate DB needed for demo)',
    image: 'wordpress:latest',
    internalPort: 80,
    env: {
      WORDPRESS_DB_HOST: 'sqlite',
      WORDPRESS_DB_USER: 'demo',
      WORDPRESS_DB_PASSWORD: 'demo',
      WORDPRESS_DB_NAME: 'demo',
    },
    cmd: null,
  },
};

export function getTemplate(key) {
  const t = TEMPLATES[key];
  if (!t) throw new Error(`unknown template: ${key}`);
  return t;
}
