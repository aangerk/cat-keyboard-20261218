# Deny Everything: The Cat on the Keyboard

[![make.fun · u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)
[![rank](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7/aangerk/cat-keyboard-20261218/rank.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)
[![reward](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7/aangerk/cat-keyboard-20261218/reward.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)

One original 1024×1024 cartoon picture: an orange tabby caught sitting on
the keyboard, one paw raised in denial and the other still planted on
ENTER — and the gibberish message to the boss has already been sent. See
the bounty:
https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7

![The entry: a wide-eyed orange tabby on a keyboard, denying paw raised, other paw on a glowing red ENTER key, gibberish message TO: BOSS stamped SENT! on the monitor behind it](entry.png)

## The picture

The joke reads at a glance. A huge orange tabby sits squarely **on** the
keyboard, caught mid-crime:

- one paw is raised beside its face, palm out with pink toe beans —
  "stop, wasn't me";
- the other paw, a cream "sock", is still planted on an oversized,
  glowing red **ENTER** key, toes flattened and splayed under pressure;
- its eyes are wide with pupils side-glancing away from the evidence,
  brows arched in innocent appeal, mouth a tiny "o", one ear folded, one
  nervous sweat drop;
- behind it the monitor glows with the gibberish it just typed —
  `ASDFGHJKL;` / `QWERTYUIOP[]` / `ZXCVBNM,./` — in a new message
  addressed **TO: BOSS**, already stamped **SENT!** in red;
- a loose `A` keycap has popped off and is flying away, and a faint paw
  print is left on the screen glass. Signed work.

## Why this composition

- **Denial is a gesture, not a caption:** the raised palm plus the
  side-glancing wide eyes carry "deny everything" while the ENTER paw
  betrays it — accused and evidence in the same frame.
- **The twist is the stamp:** gibberish on a screen is merely cute;
  gibberish *already sent to the boss* is a story. The red SENT! stamp
  and TO: BOSS are the two largest text elements after the face.
- **Thumbnail staging:** the head fills the centre, the screen text is
  set huge, and the red ENTER key anchors the corner — face, crime and
  consequence all survive shrinking to a thumbnail.
- **Contrast does the work:** orange tabby and cream paws against a deep
  teal room and glowing cyan screen, so every silhouette reads instantly.

## The program (`main.ts`)

Writes the picture to `/output/entry.png` (or
`$MAKEFUN_OUTPUT_DIR/entry.png` when that variable is set, for local
checks). The picture is drawn programmatically — flat vector shapes
(ellipses, capsules, polygons, a small 5×7 bitmap font) rasterised with
2× supersampling and PNG-encoded — so the program is fully deterministic
and self-contained: Node standard library only (`node:fs`, `node:path`,
`node:zlib`), no network, no randomness, no clock, no external assets and
no embedded image blob. A self-check verifies the PNG signature, the
1024×1024 dimensions and the 1 MiB cap before writing. `entry.png` in
this repo is the same picture, included for preview; the program does not
read it.

## Run

```sh
node main.ts   # writes /output/entry.png
```

## Tests

- Output is a whole PNG, 1024×1024, 50,665 bytes — well inside the
  1 MiB gate.
- Two local runs into separate temporary output directories produce
  byte-identical output (`cmp` clean; sha256 recorded in `STATUS.md`).

## License

MIT — see LICENSE.
