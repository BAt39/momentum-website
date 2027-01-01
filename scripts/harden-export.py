"""Apply a minimal static-site CSP and reject unintended publication files."""
import argparse
import base64
import hashlib
import html
import re
from html.parser import HTMLParser
from pathlib import Path


class InlineScripts(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.scripts = []
        self.pending = None

    def handle_starttag(self, tag, attrs):
        if tag == 'script' and not dict(attrs).get('src'):
            self.pending = []

    def handle_data(self, data):
        if self.pending is not None:
            self.pending.append(data)

    def handle_endtag(self, tag):
        if tag == 'script' and self.pending is not None:
            self.scripts.append(''.join(self.pending))
            self.pending = None


def harden(path):
    body = path.read_text(encoding='utf-8')
    parser = InlineScripts()
    parser.feed(body)
    hashes = sorted({"'sha256-" + base64.b64encode(hashlib.sha256(s.encode('utf-8')).digest()).decode() + "'" for s in parser.scripts})
    csp = '; '.join([
        "default-src 'self'",
        "script-src 'self' " + ' '.join(hashes),
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "media-src 'self' blob:",
        "font-src 'self' data:",
        "connect-src 'self' https://api.github.com",
        "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-src 'none'",
        "worker-src 'none'", "manifest-src 'self'"
    ])
    if re.search(r'<meta[^>]+http-equiv=["\']Content-Security-Policy', body, re.I):
        raise SystemExit(f'Already hardened: {path}')
    meta = '<meta http-equiv="Content-Security-Policy" content="' + html.escape(csp, quote=True) + '"/>'
    meta += '<meta name="referrer" content="no-referrer"/>'
    charset = re.search(r'<meta\s+charSet=["\']utf-8["\']\s*/?>', body, re.I)
    if charset:
        i = charset.end()
    else:
        head = re.search(r'<head[^>]*>', body, re.I)
        if not head:
            raise SystemExit(f'No document head: {path}')
        i = head.end()
    path.write_text(body[:i] + meta + body[i:], encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('export', type=Path)
    args = parser.parse_args()
    root = args.export.resolve()
    if not (root / 'index.html').is_file():
        raise SystemExit('Missing export entry point')
    for path in root.rglob('*'):
        if path.is_symlink():
            raise SystemExit(f'Symlink in export: {path.relative_to(root)}')
        if not path.is_file():
            continue
        rel = path.relative_to(root)
        if any(part.startswith('.') for part in rel.parts) and rel.name != '.nojekyll':
            raise SystemExit(f'Hidden file in export: {rel}')
        if path.suffix.lower() in {'.dmg', '.zip', '.db', '.sqlite', '.log', '.map', '.pem', '.key', '.env'}:
            raise SystemExit(f'Unexpected file in static export: {rel}')
        if path.suffix.lower() == '.html':
            harden(path)
    (root / '.nojekyll').touch()
    print('Hardened static HTML and verified export structure.')


if __name__ == '__main__':
    main()
