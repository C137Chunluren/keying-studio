"""Update just the lab payload. No bundled movies need to be re-encoded."""
import base64
from pathlib import Path


def sync(assets=Path(__file__).resolve().parents[1] / 'assets'):
    page = assets / '课影工坊.html'
    data = page.read_bytes()
    marker = b'id="ky-lab">'
    if data.count(marker) != 1:
        raise ValueError('未找到唯一的理科互动区块。')
    start = data.index(marker) + len(marker)
    end = data.index(b'</script>', start)
    lab = (assets / '理科互动.html').read_bytes().replace(b'\r\n', b'\n')
    updated = data[:start] + base64.b64encode(lab) + data[end:]
    if updated != data:
        page.write_bytes(updated)


if __name__ == '__main__':
    sync()
