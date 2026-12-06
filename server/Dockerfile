# 1) stats dashboard (React + Ant Design), built once into static files
FROM node:22-alpine AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
# keep the build within a 1 vCPU / 2 GB VPS
ENV NODE_OPTIONS=--max-old-space-size=1024
RUN npm run build

# 2) the game's level list (id, name) read from the game scripts; compose passes the repo root as the «game» context
FROM node:22-alpine AS levels
WORKDIR /lv
COPY levels.mjs ./
COPY --from=game game.js levels*.js ./game/
RUN node levels.mjs game > levels.json

# 3) Go server with the dashboard and the level list embedded (go:embed web/dist, levels.json)
FROM golang:1.24-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
COPY --from=web /web/dist ./web/dist
COPY --from=levels /lv/levels.json ./levels.json
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /leaderboard .

FROM alpine:3.20
RUN apk add --no-cache ca-certificates && adduser -D -u 10001 app && mkdir -p /data && chown app /data
USER app
COPY --from=build /leaderboard /leaderboard
ENV DB_PATH=/data/scores.json AVATAR_DIR=/data/avatars ADDR=:8080
VOLUME ["/data"]
EXPOSE 8080
ENTRYPOINT ["/leaderboard"]
