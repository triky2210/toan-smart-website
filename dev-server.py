"""Local development HTTP server for Toan Smart.

Serves static files identically to `python -m http.server` while adding a
localhost-only secrets persistence API (`/__local/health` and
`/__local/save-secrets`) so Gemini API keys configured in the web UI are
automatically persisted to `js/local-secrets.js` (gitignored).
"""

from __future__ import annotations

import json
import os
import sys
import tempfile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT_DIR = Path(__file__).resolve().parent
SECRETS_REL_PATH = "js/local-secrets.js"
SECRETS_PATH = ROOT_DIR / "js" / "local-secrets.js"
LOCALHOST_ADDRS = {"127.0.0.1", "::1", "::ffff:127.0.0.1"}
MAX_SECRET_BODY_BYTES = 8192

DEFAULT_SECRETS_JS = (
    "// File cấu hình bí mật cục bộ (được đưa vào .gitignore, tự động cập nhật bởi dev-server.py).\n"
    "window.TOAN_SMART_LOCAL_SECRETS = {\n"
    "    geminiApiKey: \"\",\n"
    "    geminiModel: \"\",\n"
    "    updatedAt: 0\n"
    "};\n"
)


def render_secrets_js(api_key: str, model: str, updated_at: int) -> str:
    """Render deterministic JS assignment for window.TOAN_SMART_LOCAL_SECRETS."""
    payload = {
        "geminiApiKey": api_key,
        "geminiModel": model,
        "updatedAt": updated_at,
    }
    return (
        "// File cấu hình bí mật cục bộ (được đưa vào .gitignore, tự động cập nhật bởi dev-server.py).\n"
        f"window.TOAN_SMART_LOCAL_SECRETS = {json.dumps(payload, ensure_ascii=False, indent=4)};\n"
    )


def write_secrets_atomic(api_key: str, model: str, updated_at: int) -> None:
    """Atomically write js/local-secrets.js in UTF-8."""
    SECRETS_PATH.parent.mkdir(parents=True, exist_ok=True)
    content = render_secrets_js(api_key, model, updated_at)
    fd, tmp_name = tempfile.mkstemp(
        prefix="local-secrets-", suffix=".tmp", dir=str(SECRETS_PATH.parent)
    )
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(content)
        os.replace(tmp_name, SECRETS_PATH)
    except Exception:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise


class ToanSmartDevHandler(SimpleHTTPRequestHandler):
    """Static handler with localhost-only /__local/* endpoints and no-store for secrets."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def _is_localhost(self) -> bool:
        client_ip = (self.client_address[0] if self.client_address else "") or ""
        return client_ip in LOCALHOST_ADDRS

    def _clean_path(self) -> str:
        return urlsplit(self.path).path

    def end_headers(self) -> None:
        clean_path = self._clean_path()
        if clean_path == f"/{SECRETS_REL_PATH}" or clean_path.startswith("/__local/"):
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
            self.send_header("Pragma", "no-cache")
        elif clean_path.endswith((".html", ".js", ".css")) or clean_path == "/":
            self.send_header("Cache-Control", "no-cache, must-revalidate")
        super().end_headers()

    def _send_json(self, status_code: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _send_js(self, status_code: int, text: str) -> None:
        raw = text.encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/javascript; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        clean_path = self._clean_path()
        if clean_path == "/__local/health":
            if not self._is_localhost():
                self._send_json(403, {"ok": False, "error": "Forbidden: localhost only"})
                return
            self._send_json(
                200,
                {
                    "ok": True,
                    "mode": "local-dev-server",
                    "secretsFile": SECRETS_REL_PATH,
                },
            )
            return

        if clean_path == f"/{SECRETS_REL_PATH}" and not SECRETS_PATH.is_file():
            self._send_js(200, DEFAULT_SECRETS_JS)
            return

        super().do_GET()

    def do_POST(self) -> None:
        clean_path = self._clean_path()
        if clean_path != "/__local/save-secrets":
            self._send_json(404, {"ok": False, "error": "Not found"})
            return

        if not self._is_localhost():
            self._send_json(403, {"ok": False, "error": "Forbidden: localhost only"})
            return

        try:
            content_len = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"ok": False, "error": "Invalid Content-Length"})
            return

        if content_len <= 0 or content_len > MAX_SECRET_BODY_BYTES:
            self._send_json(400, {"ok": False, "error": "Request body size out of bounds"})
            return

        try:
            body_bytes = self.rfile.read(content_len)
            data = json.loads(body_bytes.decode("utf-8"))
        except Exception as exc:
            self._send_json(400, {"ok": False, "error": f"Invalid JSON: {exc}"})
            return

        if not isinstance(data, dict):
            self._send_json(400, {"ok": False, "error": "JSON object expected"})
            return

        api_key = str(data.get("geminiApiKey") or "").strip()
        model = str(data.get("geminiModel") or "").strip()
        try:
            updated_at = int(data.get("updatedAt") or 0)
        except (TypeError, ValueError):
            updated_at = 0

        try:
            write_secrets_atomic(api_key, model, updated_at)
        except Exception as exc:
            self._send_json(500, {"ok": False, "error": f"Failed to write secrets: {exc}"})
            return

        self._send_json(
            200,
            {
                "ok": True,
                "savedToFile": True,
                "path": SECRETS_REL_PATH,
            },
        )


def main() -> None:
    port = 8000
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            port = 8000

    server_address = ("", port)
    ThreadingHTTPServer.allow_reuse_address = True
    httpd = ThreadingHTTPServer(server_address, ToanSmartDevHandler)
    print(f"Toan Smart Dev Server listening on http://localhost:{port} (secrets -> {SECRETS_REL_PATH})", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
