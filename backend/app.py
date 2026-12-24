import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

from firebase_service import create_firestore_client, verify_firebase_token


HOST = "127.0.0.1"
PORT = 8000
FIREBASE_DB = create_firestore_client()


class StockSenseRequestHandler(BaseHTTPRequestHandler):
    def send_json(self, status_code, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_cors_headers(self):
        origin = self.headers.get("Origin", "")
        if origin.startswith("http://127.0.0.1:") or origin.startswith("http://localhost:"):
            self.send_header("Access-Control-Allow-Origin", origin)
        elif not origin:
            self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")

    def end_headers(self):
        self.send_cors_headers()
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path

        if path == "/health":
            self.send_json(
                200,
                {
                    "status": "ok",
                    "service": "StockSense backend",
                    "firebase_connected": FIREBASE_DB is not None,
                },
            )
            return

        if path == "/":
            self.send_json(
                200,
                {
                    "name": "StockSense",
                    "message": "Backend is running.",
                    "health_endpoint": "/health",
                },
            )
            return

        self.send_json(404, {"error": "Not found"})

    def do_POST(self):
        path = urlparse(self.path).path
        if path != "/api/auth/verify":
            self.send_json(404, {"error": "Not found"})
            return

        authorization = self.headers.get("Authorization", "")
        if not authorization.startswith("Bearer "):
            self.send_json(401, {"error": "Missing or invalid Authorization header"})
            return

        id_token = authorization[7:].strip()
        if not id_token:
            self.send_json(401, {"error": "Missing Firebase ID token"})
            return

        try:
            decoded_token = verify_firebase_token(id_token)
        except Exception:
            self.send_json(401, {"error": "Invalid or expired Firebase ID token"})
            return

        self.send_json(
            200,
            {
                "authenticated": True,
                "uid": decoded_token["uid"],
                "email": decoded_token.get("email"),
                "emailVerified": decoded_token.get("email_verified", False),
            },
        )

    def log_message(self, format_string, *args):
        print("%s - %s" % (self.address_string(), format_string % args))


if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), StockSenseRequestHandler)
    print("StockSense backend running at http://%s:%d" % (HOST, PORT))
    print("Health check: http://%s:%d/health" % (HOST, PORT))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping StockSense backend.")
    finally:
        server.server_close()
