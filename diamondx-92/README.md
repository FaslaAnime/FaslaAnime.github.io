# Arab Diamond HEN — FW 14.2 (14.02) Package

## What this is
- Ready-to-serve package for PS4 firmware **14.02 (14.2)** using the Afterglow/Wobkot chain.
- Default payload: `afterglow/arab_diamond_hen.bin` (Arab Diamond HEN, raw payload).

## Run
1. Serve this folder over HTTP (e.g. `python -m http.server 8000`).
2. On PS4 FW 14.2 open: `http://<PC-IP>:8000/`
3. The page redirects to `afterglow/combined.html` and loads Arab Diamond HEN automatically.

## Files
- `afterglow/arab_diamond_hen.bin` — built Arab Diamond HEN raw payload (2963 bytes)
- `afterglow/patchset-1402.bin` — 14.02 patchset (from afterglow chain)
- `plugins/plugin_mono.prx` — SceShellUI menu plugin (build artifact)
- `plugins/plugins.ini` — template config

## Important status
- This payload is currently an M2a proof payload (notification + marker `/data/hen/arab_diamond_hen.txt`).
- It does **NOT** yet implement full HEN kernel patches (Fake PKG/fself), auto FTP/BinLoader services, SceShellUI PRX injection, or GoldHEN plugin loading.
- See `../../STATUS.md` for details.
