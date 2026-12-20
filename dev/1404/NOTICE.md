# FW 14.04 one-button host — source and credits

Files in `dev/1404/` are a verbatim copy of the static host
[azmoe/1404hen](https://github.com/azmoe/1404hen) (fork of
[saudid0s/1404hen](https://github.com/saudid0s/1404hen)) with the binary
payloads it ships:

- `chain_afunix.js`, `core.js`, `mem.js`, `int64.js`, `ps4_offsets.js`,
  `rpc_worker.js`, `payload.bin`, `fw14_patch_kexec_1404.js`,
  `stages/01_fire_bh.js`, `stages/02_hen_def.js`, `patches/1404patch.bin`
  — the 14.04 exploit chain (browser primitive -> kernel -> HEN loader).
- `host.js`, `cache.appcache`, `sw.js`, `index.html`, `h.html` — the static
  in-page host (no Python server) + AppCache / service worker cache.
- `patches/goldhen_1404.bin` — GoldHEN v2.4b19 (SiSTRo / GoldHEN team),
  verbatim copy. See `patches/GOLDHEN-NOTICE.txt` and `patches/GOLDHEN-LICENSES.txt`.
- `patches/hen_1404_v2.bin`, `hen.bin` — PS4 HEN 2.2.0 blob
  (Scene-Collective/ps4-hen).

## Credits

- **Mansour** — 14.04 kernel bug (public write-up via saudid0s/1404hen)
- **SaudiDos** — 1404hen one-button chain
- **azmoe** — static browser host (no PC needed), model selector
- **SiSTRo / GoldHEN team** — GoldHEN v2.4b19
- **Scene-Collective** — ps4-hen

## Arabic wrapper

`dev/ag1404/` (`index.html`, `bridge.js`) is written for this site (Arabic UI
that forwards to `dev/1404/index.html`). Nothing inside `dev/1404/` is modified.

## Notes

- FW 14.04 only. One press per cold boot. Do not reload during a run.
- The page was tested by its upstream author on PS4 14.04 (Slim/Fat: 8/8 steps,
  GoldHEN); PS4 Pro uses the optional DMEM test path.
