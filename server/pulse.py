"""warx.org public measurements. No access logs, client data, or network listener."""

import concurrent.futures
import http.client
import json
import os
from pathlib import Path
import re
import ssl
import sys
import tempfile
import time


def sample():
    cpu = list(map(int, Path("/proc/stat").read_text().splitlines()[0].split()[1:9]))
    mem = {
        r.split(":")[0]: int(r.split()[1])
        for r in Path("/proc/meminfo").read_text().splitlines()
    }
    net = next(
        r.split(":")[1].split()
        for r in Path("/proc/net/dev").read_text().splitlines()
        if r.strip().startswith("eth0:")
    )
    return (
        time.monotonic(),
        sum(cpu),
        cpu[3] + cpu[4],
        int(net[0]),
        int(net[8]),
        round(100 * (1 - mem["MemAvailable"] / mem["MemTotal"])),
    )


def measure(a, b):
    dt, total, idle, rx, tx = [y - x for x, y in zip(a, b)][:5]

    def rate(v):
        return round(v / dt) if dt > 0 and v >= 0 else None

    return dict(
        cpu=round(100 * (1 - idle / total), 1)
        if 0 <= idle <= total and total
        else None,
        ram=b[5],
        rx=rate(rx),
        tx=rate(tx),
    )


def response(code, elapsed):
    if code is None:
        return dict(state="unknown", ms=None)
    if not (200 <= code < 300):
        return dict(state="error", ms=None)
    return dict(state="ok", ms=max(1, round(elapsed)))


def check(host, context):
    if not re.fullmatch(r"(?:[a-z0-9-]+\.)?warx\.org", host):
        raise ValueError("Unapproved service host")
    conn = http.client.HTTPSConnection(host, timeout=3, context=context)
    try:
        start = time.monotonic()
        conn.request(
            "HEAD", "/", headers={"User-Agent": "WarxCity/1.0 (service health)"}
        )
        return response(conn.getresponse().status, (time.monotonic() - start) * 1000)
    except (OSError, http.client.HTTPException):
        return response(None, 0)
    finally:
        conn.close()


def collect(sites, before, previous, context):
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futures = {k: pool.submit(check, v[0], context) for k, v in sites.items()}
        nodes = {k: f.result() for k, f in futures.items()}
    after = sample()
    point = dict(at=int(time.time()), **measure(before, after), nodes=nodes)
    return after, dict(version=1, history=(previous + [point])[-36:])


def publish(folder, doc):
    with tempfile.NamedTemporaryFile(mode="w", dir=folder, delete=False) as f:
        json.dump(doc, f, separators=(",", ":"), allow_nan=False)
        f.flush()
        os.fchmod(f.fileno(), 0o644)
    os.replace(f.name, folder / "pulse.json")


def main():
    sites = json.loads(Path(__file__).with_name("sites.json").read_text())
    folder = Path(sys.argv[1])
    context = ssl.create_default_context()
    previous = []
    before = sample()
    time.sleep(2)
    while True:
        start = time.monotonic()
        before, doc = collect(sites, before, previous, context)
        publish(folder, doc)
        previous = doc["history"]
        time.sleep(max(2, 30 - (time.monotonic() - start)))


if __name__ == "__main__":
    main()
