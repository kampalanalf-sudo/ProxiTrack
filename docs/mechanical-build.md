# Mechanical build: wooden board + spring trap

Two ways to build the trap. Both end up with the same thing: **your wooden board**, a
spring-powered kill bar, a bait pedal, and a microswitch that tells the ESP32 "it fired".

> ⚠️ **Read the safety notes in the [README](../README.md) first.** A spring-loaded kill
> bar is not a toy. Test-fire with a stick before baiting, wear glasses, keep it away
> from fingers, children and pets.

---

## Design A — recommended: proven trap mechanism on your board

The killing mechanism of a snap trap is the one part you should not improvise — a weak
or misaligned bar maims instead of killing, and that's a cruel failure mode. So:

1. Buy a cheap **rat-sized snap trap** (not a mouse trap — rat traps are bigger and
   the spring is strong enough). If one is broken, use its spring, bar and hook.
2. Build your wooden chassis around it:

```
        ┌─────────────────────────────────────────────┐
        │  250 × 90 × 18 mm plywood base              │
        │                                             │
        │   ┌───────────────────┐   ┌──┐              │
        │   │  commercial snap  │   │  │ PIR sensor    │
        │   │  mechanism screwed│   │  │ on standoff,  │
        │   │  to the board     │   │  │ aimed at floor│
        │   └───────────────────┘   └──┘              │
        │         ▲ microswitch under kill-bar path    │
        │   ┌─────┴──────┐                            │
        │   │ ESP32 +    │  (project box, screwed or  │
        │   │ battery    │   zip-tied to the board)   │
        └───┴────────────┴────────────────────────────┘
              wires run under the board / in loom
```

3. Screw the trap down to the board so it can't shift when it fires.
4. Add the sensors (below) and you're done.

**Why this counts as "making one":** the board, the layout, the sensor system and the
alert logic are all yours — you've just outsourced the part that has to kill cleanly
on the first try.

---

## Design B — full from-scratch build

If you want to build the mechanism itself, here's a workable design. Study a real
snap trap first; the geometry matters more than the materials.

### Components

| Part | Spec |
|---|---|
| Base board | 250 × 90 × 18 mm plywood/hardwood |
| Side posts | 2 × blocks ~15 × 18 × 45 mm, screwed at the **back** end of the board, ~60 mm apart |
| Kill bar | 6–8 mm steel rod (or 10 × 10 mm hardwood batten), length = gap between posts + 20 mm, with a loop or drilled hole at each end so it pivots on the posts |
| Pivot pins | 3 mm screws or nails through the posts into the bar loops |
| Springs | **Option 1 (easiest):** harvest the two coil springs + bar + hook from a broken commercial rat trap. **Option 2:** 2 × extension springs, ~50 mm free length, ~0.9 mm wire — anchored to screws in the base, hooked to the bar's back end so they pull it *down and forward* |
| Bait pedal | ~50 × 40 × 3 mm plywood, pivoting on one screw at the front-center of the board |
| Trigger hook | stiff wire (coat-hanger gauge) from the bar forward so its tip rests on the **edge of the pedal** |

### Assembly

1. **Base & posts.** Screw the two side posts at the back edge of the board, inner
   faces ~60 mm apart, facing up.
2. **Kill bar.** Mount the bar between the posts on the pivot pins. It must swing
   freely through ~90°: from **raised/back** (set position) down to **flat against
   the board** (fired position), landing over the pedal zone at the front.
3. **Springs.** Attach them so they torque/pull the bar **down toward the front**.
   In the set position (bar raised back) the springs are under tension — that stored
   energy is what slams the bar down.
4. **Pedal.** Screw the bait pedal down at the front so it tilts easily when pressed
   (a rat weighs 100–300 g — it should trigger under light pressure, but not rattle
   loose).
5. **Trigger hook.** Bend the wire from the bar down-forward so its tip catches on
   the back edge of the pedal when the bar is pulled back. Pressing the pedal tilts
   it and the tip slips off → the bar slams. Adjust the engagement depth by trial:
   a millimeter or two of catch, tested with a stick.
6. **Test, test, test.** Set it, tap the pedal with a pencil from a safe angle.
   The bar must slam **hard and fully flat**, every time. If it dribbles or half-fire,
   rework the springs — never bait a trap you haven't seen fire properly.

### Sensor mounting (both designs)

**Microswitch (the "it fired" sensor)**

- Mount the lever-arm microswitch so the **kill bar presses the lever at the bottom
  of its arc** — i.e. the switch closes only when the bar has fully slammed down.
- Hot-glue or screw it to the board just outside the bar's path; bend the lever so
  the bar contacts it cleanly. Leave a little over-travel so the bar doesn't rest
  all its weight on the tiny lever.
- Wire it per [`wiring.md`](wiring.md): common → 3V3, normally-open → GPIO32.

**PIR motion sensor (optional activity alerts)**

- Mount the AM312 on a small standoff aimed slightly downward at the floor in front
  of the trap, covering the approach corridor (1–2 m range is plenty).
- Keep it ~10–20 cm off the floor. Rodents are low; a PIR pointed horizontally across
  the room will mostly miss them.
- PIRs need a minute to calibrate after power-up — the firmware's boot delay covers this.

**Electronics box**

- Screw or zip-tie a small project box (ESP32 + battery) to the back of the board or
  the wall just above it.
- **Rats chew wires.** Run every wire inside split-loom sleeve or taped into a channel
  under the board — a bare wire in the open will be destroyed within days, and a chewed
  power wire can short your battery.

---

## Placement, baiting & catching

- **Along walls, perpendicular to the wall**, with the pedal/bait end toward the wall.
  Rats run hugging walls — a trap in the middle of the floor gets ignored.
- Set **several traps** (1 per ~10 m², minimum 4–6 in an infested house).
- **Bait:** a smear of peanut butter on the pedal — cheap, sticky, and rats love it.
  A little of anything sweet or fatty works.
- **Pre-bait for 2–3 nights:** put baited but *unset* traps down. Rats investigate new
  objects cautiously. Once they're eating off them confidently, set the triggers.
- **Tunnel box** (strongly recommended): build a simple wooden box over each trap with
  one rat-sized hole (~5–6 cm) aligned to the bait. It protects pets/children, keeps
  the PIR from false-triggering on everything that walks past, and makes rats feel safe
  entering.
- **Check every morning.** In tropical heat, remove carcasses promptly — bagged, binned,
  gloves on, hands washed.
- Keep at it **2 weeks past the last catch**, and seal entry points (see README) so
  nobody moves in behind them.
