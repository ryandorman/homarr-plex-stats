#!/usr/bin/env python3
"""Build importable Homarr Custom Widget (v2) definitions from src/template.jsx.

Outputs:
  dist/plex-live-dashboard.integration.json  - uses a Plex integration already saved in Homarr
  dist/plex-live-dashboard.http.json         - talks to Plex directly with a URL + X-Plex-Token
"""
import copy
import json
import pathlib

ROOT = pathlib.Path(__file__).parent
TEMPLATE = (ROOT / "src" / "template.jsx").read_text().strip()

if len(TEMPLATE) > 50_000:
    raise SystemExit(f"template is {len(TEMPLATE)} chars; Homarr's limit is 50,000")

JSON_HEADERS = {"Accept": "application/json"}

# cacheSeconds: 0 so the board's refresh interval (not Homarr's 30 s default cache) sets the pace.
REQUESTS = {
    "sessions": {"path": "/status/sessions", "headers": JSON_HEADERS, "cacheSeconds": 0},
    "resources": {
        "path": "/statistics/resources",
        "query": {"timespan": 6},
        "headers": JSON_HEADERS,
        "cacheSeconds": 0,
    },
    # Run from a SubFetch in the template so it can send "at>" (Plex's at-or-after filter) with a
    # timestamp worked out from the current time. Without it Plex returns its whole history, which
    # can go over Homarr's 1 MiB response limit.
    "bandwidth": {
        "path": "/statistics/bandwidth",
        "trigger": "manual",
        "query": {"timespan": {"$option": "bandwidthTimespan"}, "at>": {"$param": "since"}},
        "headers": JSON_HEADERS,
        "cacheSeconds": 0,
    },
}

OPTIONS = {
    "title": {"label": "Title", "control": "text", "default": "Plex"},
    "showTotals": {"label": "Show totals", "description": "Streams, transcodes, bandwidth, and CPU/RAM tiles.", "control": "switch", "default": True, "group": "Sections"},
    "showCharts": {"label": "Show CPU / memory charts", "control": "switch", "default": True, "group": "Sections"},
    "showBandwidth": {"label": "Show bandwidth chart", "control": "switch", "default": True, "group": "Sections"},
    "showNowPlaying": {"label": "Show now playing", "control": "switch", "default": True, "group": "Sections"},
    "bandwidthTimespan": {
        "label": "Bandwidth time range",
        "description": "Sample size for the bandwidth chart. Hourly and daily show the average rate over each complete hour or day.",
        "control": "select",
        "default": 6,
        "choices": [
            {"label": "Live (seconds)", "value": 6},
            {"label": "Hourly", "value": 4},
            {"label": "Daily", "value": 3},
        ],
    },
    "chartPoints": {
        "label": "Chart points",
        "description": "How many of the most recent samples each chart plots.",
        "control": "slider",
        "default": 30,
        "min": 10,
        "max": 120,
        "step": 5,
    },
    "bandwidthRows": {
        "label": "Bandwidth rows to read",
        "description": "Plex returns one bandwidth row per device per sample. Only this many of the newest rows are read, which keeps the widget under Homarr's evaluation limit. Lower it if the widget reports an operation limit error.",
        "control": "slider",
        "default": 240,
        "min": 60,
        "max": 480,
        "step": 20,
        "advanced": True,
    },
    "chartHeight": {
        "label": "Chart height (px)",
        "control": "slider",
        "default": 140,
        "min": 80,
        "max": 320,
        "step": 10,
        "advanced": True,
    },
    "sessionListHeight": {
        "label": "Now playing list max height (px)",
        "control": "slider",
        "default": 260,
        "min": 120,
        "max": 800,
        "step": 20,
        "advanced": True,
    },
}

BASE = {
    "$schema": "homarr-custom-widget-v2",
    "name": "Plex live dashboard",
    "description": "Real-time Plex server stats: active streams, transcodes, bandwidth, and CPU/memory, like the Plex Web dashboard.",
    "iconUrl": "https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons@master/svg/plex.svg",
    "requests": REQUESTS,
    "options": OPTIONS,
    "template": TEMPLATE,
}

VARIANTS = {
    "integration": {"default": {"type": "integration", "name": "Plex", "integrationKind": "plex"}},
    "http": {
        "default": {
            "name": "Plex",
            "baseUrl": "http://plex.example.local:32400",
            "auth": {"type": "apiKeyHeader", "name": "X-Plex-Token"},
        }
    },
}

out_dir = ROOT / "dist"
out_dir.mkdir(exist_ok=True)
for variant, sources in VARIANTS.items():
    definition = copy.deepcopy(BASE)
    definition["sources"] = sources
    # Keep the conventional key order: $schema, name, description, iconUrl, sources, requests, options, template.
    ordered = {k: definition[k] for k in ["$schema", "name", "description", "iconUrl", "sources", "requests", "options", "template"]}
    path = out_dir / f"plex-live-dashboard.{variant}.json"
    path.write_text(json.dumps(ordered, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {path.relative_to(ROOT)} ({len(TEMPLATE)} template chars)")
