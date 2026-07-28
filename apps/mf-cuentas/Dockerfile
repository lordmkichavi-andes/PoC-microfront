# syntax=docker/dockerfile:1
FROM node:24-alpine AS builder
WORKDIR /workspace

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

RUN npx nx build mf-cuentas --configuration=production --parallel=1

FROM nginx:1.27-alpine AS runtime
COPY podman/nginx.conf /etc/nginx/conf.d/default.conf
COPY podman/entrypoint.sh /docker-entrypoint.d/40-federation-manifest.sh
COPY --from=builder /workspace/dist/apps/mf-cuentas /usr/share/nginx/html

RUN chmod +x /docker-entrypoint.d/40-federation-manifest.sh

EXPOSE 80
