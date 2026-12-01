"""Static file server for local dev — identical to `python3 -m http.server`
except it sends Cache-Control: no-store on every response. Plain
http.server has no explicit cache headers, so browsers fall back to
heuristic caching and can keep serving a stale js/css file across reloads
after an edit, which made testing changes unreliable.
"""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
    ThreadingHTTPServer(("", port), NoCacheHandler).serve_forever()
