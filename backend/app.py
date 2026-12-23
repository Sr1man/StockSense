import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

from firebase_service import create_firestore_client


HOST = "127.0.0.1"
PORT = 8000
FIREBASE_DB = create_firestore_client()


class StockSenseRequestHandler(BaseHTTPRequestHandler):
    def send_json(self, status_code, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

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
