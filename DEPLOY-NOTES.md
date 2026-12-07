# Where this fork runs

As of 2026-12-07 the Inbox runs on Petar's Mac, because the repos live there.

## Mac (current)

- Binary: `~/.local/bin/plannotator` (0.29.22 + custom navigation). A spare copy is at `~/.local/share/plannotator-fork/`.
- Previous Mac binary (Oct 22 build with the old `--head` patch): `~/.local/bin/plannotator.backup-20261207-prefork`.
- The Inbox was turned on with `PLANNOTATOR_INBOX_CONNECT=0 plannotator inbox --open`. No agents were auto-connected.
- Local URL: http://localhost:54124/. `plannotator inbox --open` prints the current one.
- The existing launchd proxies (`com.petartopic.plannotator-stable-proxy`, `-git-proxy`) are unchanged.

Build for the Mac:

    bun install --frozen-lockfile && bun run build:review && bun run build:hook
    bun build apps/hook/server/index.ts --compile --no-compile-autoload-dotenv --no-compile-autoload-bunfig \
      --no-compile-autoload-tsconfig --no-compile-autoload-package-json --target=bun-darwin-arm64 \
      --define '__CLI_VERSION__="0.29.22"' --define __PLANNOTATOR_RELEASE__=true --outfile plannotator

## Moving it back to petarvps

This was set up and tested on 2026-12-07, then removed with `plannotator uninstall --yes`.

1. Build with `--target=bun-linux-x64-baseline` and copy the binary to `petarvps:~/.local/bin/plannotator`.
2. Already done on the VPS and still in place: linger is on (`loginctl enable-linger petar`) and petar is the Tailscale operator (`tailscale set --operator=petar`). `gh` is logged in as Ptopic.
3. Create `~/.config/systemd/user/plannotator-inbox.service`:

       [Service]
       Environment=PATH=/home/petar/.local/bin:/usr/local/bin:/usr/bin:/bin
       Environment=PLANNOTATOR_BROWSER=none
       Environment=PLANNOTATOR_INBOX_TAILSCALE=1
       ExecStart=/home/petar/.local/bin/plannotator inbox --no-open --tailscale
       Restart=on-failure
       [Install]
       WantedBy=default.target

   Then run `systemctl --user enable --now plannotator-inbox`.
4. It publishes at `https://petarvps.tail9efc88.ts.net:<port>/` (tailnet only, your account only). The port is kept across restarts.
5. On first start it connects Codex on the VPS. Set `PLANNOTATOR_INBOX_CONNECT=0` to skip that.

Leftovers on the VPS: `~/.local/bin/plannotator.backup-0.27.12-20261207` (old binary) and the `~/.plannotator` data folder, which is empty. The old Docker stack in `~/plannotator` (0.27.12, Cloudflare tunnel) was never touched.
