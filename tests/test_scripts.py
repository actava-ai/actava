"""Exercise the installed scripts as users invoke them. All network traffic is local."""
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import unittest

SKILLS = Path(__file__).resolve().parents[1] / "plugins" / "actava-cloud" / "skills"
RUN = SKILLS / "run-agent/scripts"
UPLOAD = SKILLS / "create-agent/scripts/platform_files.py"


class ScriptTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.cwd = Path(temp.name)
        (self.cwd / ".git").mkdir()  # stop project setting discovery at this boundary

    def script(self, path, *args, **settings):
        env = {"HOME": str(self.cwd), "ACTAVA_HOME": str(self.cwd / "auth"),
               "PATH": os.defpath, "NO_PROXY": "*", **settings}
        return subprocess.run([sys.executable, "-I", str(path), *args], cwd=self.cwd, env=env,
                              capture_output=True, text=True, timeout=10)

    def test_analyzer_uses_structured_results_and_keeps_error_data_private(self):
        events = [{"payload": {"name": "watch", "result": value}} for value in [
            {"accepted": True}, '{"ok": true}',
            {"content": [{"type": "text", "text": '{"success":true}'}]},
            {"ok": True, "error": "private payload"}, {"accepted": False},
            {"isError": True, "content": []}, "says it succeeded", ["ok"],
        ]]
        run = {"events": events, "status": "COMPLETED", "tools_counts": {"watch": 8},
               "run_json": {"token_usage": {"output_tokens": "invalid"}}}
        (self.cwd / "run_0.json").write_text(json.dumps({"runs": [run, None]}))
        (self.cwd / "_results.jsonl").write_text(
            '{"final":"COMPLETED","export_ok":true,"cost_ou":0.2}\n'
            '{"final":"AWAITING_APPROVAL","session_id":"waiting"}\n'
            '{"final":"COMPLETED","export_ok":false,"cost_ou":true}\nnull\n{"torn":')
        result = self.script(RUN / "analyze_runs.py", ".", TOOL="watch")
        self.assertEqual(result.returncode, 0, result.stderr)
        for expected in ["3  accepted", "3  rejected", "2  other", "unreadable row",
                         "completed (with export): 1/3", "never re-run it", "partial cost",
                         "0.2000 credits", "export FAILED"]:
            self.assertIn(expected, result.stdout)
        self.assertNotIn("private payload", result.stdout + result.stderr)

    def test_invalid_destinations_and_credential_export_fail_locally(self):
        key = "synthetic-only"
        for url in ("https://user:secret@example.invalid", "https://example.invalid/?private",
                    "http://example.invalid", "https://example.invalid:bad", "https://["):
            result = self.script(UPLOAD, "whoami", ACTAVA_API_KEY=key, ACTAVA_BASE_URL=url)
            self.assertEqual(result.returncode, 2)
            self.assertNotIn(url, result.stdout + result.stderr)
            self.assertNotIn(key, result.stdout + result.stderr)
        result = self.script(RUN / "actava_run.py", "--resolve-env", ACTAVA_API_KEY=key, ACTAVA_ENV="prod")
        self.assertEqual(result.returncode, 2)
        self.assertNotIn(key, result.stdout + result.stderr)

    def test_redirect_is_not_followed_and_error_body_is_private(self):
        requests = []

        class Redirect(BaseHTTPRequestHandler):
            def log_message(self, *args):
                pass

            def do_GET(self):
                requests.append(self.path)
                self.send_response(302)
                self.send_header("Location", "/another-destination")
                self.end_headers()
                self.wfile.write(b"private payload")

        with HTTPServer(("127.0.0.1", 0), Redirect) as server:
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                base = f"http://127.0.0.1:{server.server_port}"
                result = self.script(UPLOAD, "whoami", ACTAVA_API_KEY="sample", ACTAVA_BASE_URL=base)
            finally:
                server.shutdown()
                worker.join(timeout=2)
        self.assertEqual(result.returncode, 1)
        self.assertEqual(len(requests), 1)
        self.assertIn("Redirect refused", result.stderr)
        self.assertNotIn("private payload", result.stdout + result.stderr)
