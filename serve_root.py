#!/usr/bin/env python3
"""Serve the whole hxh/ folder so the site can reach local files (images, manga pages, anime episodes):
   http://localhost:8000/site/  (active site; hxh-reference/site is an older snapshot)
Run:  python serve_root.py   (Ctrl+C to stop)

يدعم طلبات Range (ضرورية للتقديم والتأخير داخل الفيديو) ويخدم كل اتصال في خيط مستقل
حتى لا يتوقف الموقع أثناء بث حلقة."""
import http.server, os, re, sys, webbrowser
os.chdir(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
RANGE = re.compile(r'bytes=(\d*)-(\d*)$')


class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def send_head(self):
        rng = self.headers.get('Range')
        path = self.translate_path(self.path)
        if not rng or not os.path.isfile(path):
            return super().send_head()
        m = RANGE.match(rng.strip())
        if not m or (not m.group(1) and not m.group(2)):
            return super().send_head()
        size = os.path.getsize(path)
        if m.group(1):
            start = int(m.group(1)); end = int(m.group(2)) if m.group(2) else size - 1
        else:
            start = max(0, size - int(m.group(2))); end = size - 1
        end = min(end, size - 1)
        if start >= size or start > end:
            self.send_response(416); self.send_header('Content-Range', f'bytes */{size}'); self.end_headers(); return None
        try:
            f = open(path, 'rb')
        except OSError:
            self.send_error(404); return None
        f.seek(start)
        self._left = end - start + 1
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length', str(self._left))
        self.end_headers()
        return f

    def copyfile(self, source, outputfile):
        left = getattr(self, '_left', None)
        self._left = None
        try:
            if left is None:
                return super().copyfile(source, outputfile)
            while left > 0:
                chunk = source.read(min(1 << 20, left))
                if not chunk:
                    break
                outputfile.write(chunk); left -= len(chunk)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass  # المتصفح أغلق الاتصال (تقديم/تأخير) — طبيعي


http.server.ThreadingHTTPServer.allow_reuse_address = True
http.server.ThreadingHTTPServer.daemon_threads = True
http.server.ThreadingHTTPServer.request_queue_size = 128  # الافتراضي 5: كان يُسقط بعض ملفات الموقع حين تُطلب كلها معاً
with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), H) as s:
    url = f"http://localhost:{PORT}/site/"
    print(url)
    try:
        webbrowser.open(url) if os.environ.get('HXH_NO_BROWSER')!='1' else None
    except Exception:
        pass
    s.serve_forever()
