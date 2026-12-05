# Plex live dashboard: Homarr custom widget

A Homarr **Custom Widget** (`homarr-custom-widget-v2`) that shows the live stats from the Plex Web
**Dashboard** on a Homarr board:

- **Summary tiles:** active streams, transcode count, stream bandwidth (LAN/WAN split), and Plex vs. host CPU/RAM
- **Charts:** CPU %, memory %, and server bandwidth (LAN/WAN stacked, Mbps)
- **Now playing:** title, user, player, play/pause state, progress, resolution, bitrate, direct play vs. transcode, LAN/WAN, and transcoder speed/throttling

Each section can be turned on or off in the widget settings under **Sections**: *Show totals*,
*Show CPU / memory charts*, *Show bandwidth chart*, and *Show now playing*. All four are on by default.

## Files

| File | Purpose |
| --- | --- |
| `src/template.jsx` | The widget's JSX template (the only file to edit for UI changes) |
| `build.py` | Puts the template into the importable definitions |
| `dist/plex-live-dashboard.integration.json` | **Recommended.** Uses the Plex integration already saved in Homarr, which supplies the token |
| `dist/plex-live-dashboard.http.json` | Calls Plex directly using a URL + `X-Plex-Token` you enter in Homarr |

To rebuild after editing the template:

```bash
python3 build.py
```

## Install

1. In Homarr, go to **Management → Custom Widgets → Import** and pick one of the `dist/*.json` files.
2. **Actions → Configure sources:**
   - *Integration variant:* pick your Plex integration.
   - *HTTP variant:* set the base URL (e.g. `http://192.168.1.10:32400`, with no trailing path) and paste your
     Plex token into the credential field. Homarr encrypts it and never includes it in exports.
3. Click **Test and preview**. All three queries (`sessions`, `resources`, `bandwidth`) should return JSON. Save.
4. On a board, add the **Custom widget** and select *Plex live dashboard*.
5. **Set the widget's refresh interval to 5 seconds** in the board item settings (the default is 30 s).
   The requests use `cacheSeconds: 0`, so the board interval sets how often the data refreshes.

### Rate-limit note

Homarr allows 60 queries per minute for each widget item. Each refresh runs 3 queries, so the fastest safe
interval is about **3 s**. 5 s (36 queries/min) leaves headroom. If you turn the charts off, the `resources`
and `bandwidth` requests still run. Remove them from `build.py` if you want fewer requests.

## Plex endpoints used

All requests send `Accept: application/json` (Plex returns XML otherwise).

| Request | Endpoint | Used for |
| --- | --- | --- |
| `sessions` | `GET /status/sessions` | Now playing, transcodes, per-stream bandwidth (`Session.bandwidth`, kbps) |
| `resources` | `GET /statistics/resources?timespan=6` | CPU/RAM samples for the host and the Plex process (%) |
| `bandwidth` | `GET /statistics/bandwidth?timespan=<Bandwidth time range>&at>=<window start>` | Bytes per sample per device, LAN vs. WAN |

`bandwidth` runs from a `SubFetch` in the template rather than as a load query, so it can pass `at>`
(Plex's "at or after" filter) a start time worked out from the current time: **Chart points** samples back,
plus a little margin. Without the filter Plex returns its whole bandwidth history, which can go over
Homarr's 1 MiB response limit. It refreshes on its own timer: every 5 s on Live, every 5 min on Hourly,
and every 30 min on Daily.

These are the same endpoints Plex Web's dashboard calls. They need the **server owner's** token, and the
`/statistics/*` endpoints may require **Plex Pass**. If those two fail and `sessions` works, the charts show an
error while the rest of the widget keeps working.

## Known limitations / things to check in preview

- **Bandwidth time range** picks Plex's sample size: *Live* (`timespan=6`), *Hourly* (`4`), or *Daily* (`3`).
  These codes come from the community python-plexapi library, not official Plex docs, so check them in
  "Test and preview".
  - *Hourly* and *Daily* show the average rate for each sample (`bytes × 8 ÷ 3,600` or `÷ 86,400`). The newest
    sample is still filling up, so it is left off; the header shows the last full hour or day.
  - *Live* divides by the average gap between samples, because Plex doesn't state the sample length.
    Compare it with Plex Web's dashboard.
  - How far back the chart goes is roughly **Chart points** × the sample size (30 points is about 3 minutes
    on Live, about a day on Hourly, about a month on Daily), as long as Plex keeps that much history and
    **Bandwidth rows to read** covers it.
- Homarr caps how much work a template can do (25,000 operations, 4,000 collection items per render). The
  charts only process the newest **Chart points** samples, and the bandwidth chart reads at most
  **Bandwidth rows to read** raw rows (Plex sends one row per device per sample). If you still see
  "Template exceeded the operation limit", lower one of those two settings or turn off a chart.
- The charts assume Plex returns samples in time order (oldest-first or newest-first; either works).
- Poster thumbnails are left out on purpose: showing them would expose the Plex token in image URLs in the browser.
