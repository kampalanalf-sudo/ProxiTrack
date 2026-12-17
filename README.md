# ProxiTrack 🪤

A DIY **smart rat trap**: a wooden-board snap trap (spring-loaded kill bar) wired to
an ESP32 that pushes a notification to your phone the instant it fires — plus optional
motion alerts when something is prowling around it at night.

```
   rat approaches ──► PIR notices motion ──► "motion near the trap" 🔔 (optional)
        │
        ▼
   rat steps on pedal ──► kill bar snaps ──► microswitch closes
                                                │
                                    ESP32 wakes from deep sleep
                                                │
                                    "TRAP SPRUNG — check it now" 📲
```

The ESP32 sleeps at micro-amp level between events, so it runs for weeks on batteries.

## Repo layout

| Path | What it is |
|---|---|
| [`docs/mechanical-build.md`](docs/mechanical-build.md) | Building the wooden board + spring trap, mounting the sensors, placement & baiting |
| [`docs/wiring.md`](docs/wiring.md) | Pin table, wiring diagram, power options, rat-proofing the cables |
| [`docs/notification-setup.md`](docs/notification-setup.md) | Get the ntfy.sh app alerts working, flash & test the firmware |
| [`firmware/smart_trap/`](firmware/smart_trap/) | ESP32 Arduino sketch (`smart_trap.ino`) + `config.example.h` |

## Parts list (~$15–20 total)

- **ESP32 dev board** (WROOM-32 DevKit or similar)
- **Lever-arm microswitch** — scavenged from a broken snap trap, or bought (~$1 for a pack)
- **Mini PIR motion sensor (AM312, 3.3V)** — optional, for activity alerts
- **Wooden board** ~250 × 90 × 18 mm plywood or hardwood
- **Spring(s)** — see the build guide; easiest is to harvest them from a cheap commercial
  rat trap and mount that mechanism on *your* board
- 3 × 100 kΩ resistors, hookup wire, small project box, split-loom cable sleeve
- **Power**: 4×AA holder, or USB 5 V if you have an outlet nearby (see wiring doc)

## Quick start

1. **Build the mechanics** → [`docs/mechanical-build.md`](docs/mechanical-build.md)
2. **Wire the sensors** → [`docs/wiring.md`](docs/wiring.md)
3. **Flash & configure** → [`docs/notification-setup.md`](docs/notification-setup.md)
   (copy `firmware/smart_trap/config.example.h` to `config.h`, set your WiFi + a secret
   ntfy topic, flash with Arduino IDE / PlatformIO)
4. **Pre-bait, arm, catch** → placement section of the build guide

## Safety first

- **Keep the set trap away from children and pets.** A sprung kill bar has serious force.
  Build a wooden "tunnel box" around the trap with a single rat-sized entry hole — it
  protects everything else and keeps the rat feeling secure enough to enter.
- **Test-fire the mechanism with a stick** before you ever bait it, wearing glasses.
- When handling a sprung trap or a carcass: **gloves on, bag it, bin it, wash your hands.**
  Rats carry pathogens.
- **Traps indoors, not poison.** Rodenticides risk poisoning kids and pets, and poisoned
  rats die out of sight inside your walls. Snap traps are also the more humane option —
  an instant kill versus days of suffering from anticoagulant poison.

## Actually getting rid of *all* the rats

Killing individuals doesn't end an infestation — you have to cut off why they're there:

1. **Trap in numbers.** One trap per ~10 m² of affected space, minimum 4–6 for a house.
   Rats are neophobic (wary of new objects) — **pre-bait**: leave *unset* traps with bait
   for 2–3 nights until they're feeding confidently, then set them.
2. **Place along walls**, perpendicular to the wall, pedal side toward the wall — rats
   travel hugging walls, rarely crossing open floor.
3. **Seal entry points.** Rats squeeze through gaps over ~2 cm and gnaw through soft
   materials. Seal with cement, steel wool + caulk, or sheet metal. Check under doors,
   around pipes, vents, and where the roof meets the wall.
4. **Starve them out.** Sealed food containers, no overnight dishes in the sink, bins
   with tight lids, pet food put away at night, clear clutter they nest in, fix leaky
   taps (rats need a daily water source).
5. **Check traps daily** — in Kampala's heat a carcass starts smelling fast, and one
   decomposing rat in a wall cavity will haunt the house.

Check traps every morning, keep at it for 2 weeks after the last catch, and seal the
gaps — that's how you get from "one less rat" to no rats at all.
