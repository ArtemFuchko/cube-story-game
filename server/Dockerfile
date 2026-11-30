FROM golang:1.24-alpine AS build
WORKDIR /src
COPY go.mod ./
COPY *.go ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /leaderboard .

FROM alpine:3.20
RUN apk add --no-cache ca-certificates && adduser -D -u 10001 app && mkdir -p /data && chown app /data
USER app
COPY --from=build /leaderboard /leaderboard
ENV DB_PATH=/data/scores.json AVATAR_DIR=/data/avatars ADDR=:8080
VOLUME ["/data"]
EXPOSE 8080
ENTRYPOINT ["/leaderboard"]
