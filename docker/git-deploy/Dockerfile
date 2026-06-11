FROM node:20-alpine
RUN apk add --no-cache git \
  && npm install -g serve@14 --no-audit --no-fund \
  && npm cache clean --force
WORKDIR /site
