# syntax=docker/dockerfile:1
# Build any app in this Nx workspace by passing --build-arg APP=<shell|mf-cuentas|mf-gestion>

FROM node:24-alpine AS builder
WORKDIR /workspace

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG APP
# --parallel=1: the shell build also triggers its mf-* dependencies; running them
# concurrently can OOM under the default Podman machine memory (2GiB).
RUN npx nx build ${APP} --configuration=production --parallel=1

FROM nginx:1.27-alpine AS runtime
ARG APP
ENV APP=${APP}

COPY podman/nginx.conf /etc/nginx/conf.d/default.conf
COPY podman/entrypoint.sh /docker-entrypoint.d/40-federation-manifest.sh
# Native Federation (@angular/build:application) emite en dist/apps/<app>/browser
COPY --from=builder /workspace/dist/apps/${APP}/browser /usr/share/nginx/html

RUN chmod +x /docker-entrypoint.d/40-federation-manifest.sh

EXPOSE 80
