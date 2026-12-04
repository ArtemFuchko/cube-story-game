package main

import (
	"embed"
	"io/fs"
	"net/http"
	"path"
	"strings"
)

// The stats dashboard (React + Ant Design, sources in web/) is built by Vite into web/dist
// and embedded into the binary. The repo keeps a tiny placeholder web/dist/index.html so
// `go vet` / `go test` work without Node; the Dockerfile overwrites it with the real build.
//
//go:embed all:web/dist
var webDist embed.FS

var webFS, _ = fs.Sub(webDist, "web/dist")

// handleStatsApp serves the SPA shell at /stats and its hashed assets under /stats/assets/.
// The shell holds no data: everything comes from /api/stats, which checks the cookie.
func (s *Server) handleStatsApp(w http.ResponseWriter, r *http.Request) {
	if s.cfg.StatsPassword == "" {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("X-Robots-Tag", "noindex")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("X-Frame-Options", "DENY")
	w.Header().Set("Referrer-Policy", "no-referrer")
	name := strings.TrimPrefix(path.Clean(r.URL.Path), "/stats")
	name = strings.TrimPrefix(name, "/")
	if name != "" && name != "index.html" {
		if st, err := fs.Stat(webFS, name); err == nil && !st.IsDir() {
			if strings.HasPrefix(name, "assets/") {
				w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
			}
			http.ServeFileFS(w, r, webFS, name)
			return
		}
		if strings.HasPrefix(name, "assets/") {
			http.NotFound(w, r)
			return
		}
	}
	b, err := fs.ReadFile(webFS, "index.html")
	if err != nil {
		http.Error(w, "frontend missing", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	_, _ = w.Write(b)
}
