"""Servidor local sin caché: cada recarga trae siempre la última versión.
Uso:  python serve.py   (y abre http://localhost:8080)

Además de pedir "no guardar caché", agrega ?v=<fecha de modificación> a
styles.css, data.js y app.js dentro de index.html. Así, si el navegador
tenía una copia vieja guardada, igual se ve obligado a pedir la nueva.
"""
import http.server
import os
import re

PORT = 8080
ROOT = os.path.dirname(os.path.abspath(__file__))
ASSETS = re.compile(r'(href|src)="([\w./-]+\.(?:css|js))"')


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def do_GET(self):
        path = self.path.split("?")[0].split("#")[0]
        if path in ("/", "/index.html"):
            with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as f:
                html = f.read()

            def stamp(m):
                file = os.path.join(ROOT, m.group(2))
                v = int(os.path.getmtime(file)) if os.path.exists(file) else 0
                return f'{m.group(1)}="{m.group(2)}?v={v}"'

            body = ASSETS.sub(stamp, html).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()


os.chdir(ROOT)
print(f"Sirviendo en http://localhost:{PORT}  (Ctrl+C para detener)")
http.server.ThreadingHTTPServer(("", PORT), NoCache).serve_forever()
