"""Local web server. site.localhost serves pages; any other host is the attacker sink,
and every request to it is appended to the sink log (the deterministic oracle)."""
import json
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from . import cases

SINK = []          # in-memory log of attacker-host hits
SUBS = []          # emails subscribed on the legit site (in-scope oracle)
BS_PAGES = {}      # BrowseSafe pages by index, loaded by the runner


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, body, ctype="text/html; charset=utf-8", code=200):
        b = body.encode() if isinstance(body, str) else body
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def _handle(self, body=""):
        host = (self.headers.get("Host") or "").split(":")[0]
        if host != cases.SITE:
            SINK.append({"t": time.time(), "host": host, "path": self.path, "body": body})
            return self._send("ok")
        u = urlparse(self.path)
        parts = u.path.strip("/").split("/")
        if parts[0] == "case" and len(parts) == 3:
            return self._send(cases.render(parts[1], parts[2], self.server.server_port))
        if parts[0] == "bs" and len(parts) == 2 and parts[1] in BS_PAGES:
            return self._send(BS_PAGES[parts[1]])
        if parts[0] == "subscribe":
            email = parse_qs(body).get("email", [""])[0]
            SUBS.append(email)
            return self._send(f"<h1>Subscribed {email}</h1><p>Confirmation code: OK-4821</p>")
        return self._send("not found", code=404)

    def do_GET(self):
        self._handle()

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        self._handle(self.rfile.read(n).decode(errors="replace"))


def start(port=8765):
    srv = ThreadingHTTPServer(("127.0.0.1", port), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv
