# ARM Snake

[Play the browser game and step through the movement instructions](https://arm-snake.pbio.xyz/).

In June 2015, Group 22 built an [ARM assembler](../src/assemble) and
[emulator](../src/emulate) in C, then wrote a [game in assembly](../programs/main.s)
for the Raspberry Pi. The [project report](../doc/Report.tex) describes the hardware
and how the controller, framebuffer and collision checks worked.

The browser version is a separate JavaScript implementation. It models the
eight direction tests and conditional updates in `Move` and uses them to move
across the grid. It uses its own graphics, game timing and controls.

## Browser version

From the repository root, serve the static files directly. No build or dependencies are required.

```sh
cd site
node --test engine.test.mjs
python3 -m http.server --bind 127.0.0.1 --directory public
```

From `site/`, verify the Worker bundle with
`npx cf@1.1.0 deploy public --dry-run`. To deploy with Cloudflare access, omit
`--dry-run`.
