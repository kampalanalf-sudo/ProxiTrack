# Wiring

## Pin assignments (classic ESP32)

| Signal | ESP32 GPIO | Notes |
|---|---|---|
| Kill-bar microswitch | **GPIO32** | Switch closes to **3V3** when the bar slams. External 100 kΩ pulldown to GND keeps it LOW while armed. |
| PIR motion sensor (AM312) | **GPIO33** | OUT idles LOW, goes HIGH on motion. |
| Battery voltage (optional) | **GPIO34** | 100 kΩ / 100 kΩ divider from battery+. Input-only pin, ADC capable. |
| PIR VCC | 3V3 | AM312 is a 3.3 V sensor — do **not** feed it 5 V. |
| PIR GND | GND | |
| Microswitch common | 3V3 | |
| ESP32 power | 5V/VIN or USB | See power section |

GPIO 32/33/34 are RTC-capable, which is **required**: deep-sleep EXT1 wake only works
on RTC GPIOs. Don't move the trigger to a random pin like GPIO26.

## Why both the switch *and* an external pulldown?

The firmware arms EXT1 wake on **any-high**: the trigger pin idles LOW and goes HIGH
when the switch closes. Internal pull-downs are unreliable across deep sleep on some
boards, and a floating pin means phantom wakes at 3 a.m. The external 100 kΩ pulldown
costs nothing — fit it.

## Diagram

```
                         3V3 rail (from ESP32 board)
                          │            │            │
                          │            │            ├──────────────┐
                          │            │            │              │
                    ┌─────┴─────┐      │      ┌─────┴─────┐  ┌─────┴─────┐
                    │ microswitch│      │      │  AM312    │  │  100k     │
                    │ (lever)   │      │      │  PIR      │  │ pulldown  │
                    │           │      │      │           │  │           │
                    │ COM ─3V3  │      │      │ VCC ─3V3  │  │  top ─ GPIO32
                    │ NO ───────┼──┬───┘      │ OUT ──────┼──┼── GPIO33  │
                    └───────────┘  │          │ GND ─GND  │  │  bottom ─ GND
                                   │          └───────────┘  └───────────┘
                                   │
                              ┌────┴────┐
                              │  GPIO32 │   (fires only when kill bar slams:
                              └────┬────┘    switch closes, pin pulled to 3V3)
                                   │
                              100k to GND  ◄── external pulldown (required)

   Optional battery sense:   BATT+ ──[100k]──┬──[100k]── GND
                                             └── GPIO34
   Reported voltage ≈ ADC × (3.3/4095) × 2   (approximate, ±0.2 V)
```

## Power options

| Option | Life | Notes |
|---|---|---|
| **4×AA alkalines** into the board's 5V/VIN pin | weeks | Simplest. The ESP32 dev board's regulator (usually AMS1117) wastes a few mA quiescent — that's what limits life, not the ESP32 itself (deep sleep ≈ 10–150 µA). |
| **18650 LiPo + TP4056 + low-Iq LDO** (e.g. HT7833) into 3V3 | months | Proper build: TP4056 for charging, LDO with µA-level quiescent current. Only if you're comfortable with Li-ion safety. |
| **USB 5 V wall adapter** | unlimited | Best if the trap sits near an outlet. |
| **USB power bank** | ⚠️ | Many banks auto-switch-off when current drops to deep-sleep levels. Only "always-on" banks work. |

Whatever you pick, **strain-relieve the cable** and sleeve it — see the rat-chewing
warning in the build guide.

## Rat-proofing the wiring

Rats will chew anything soft within reach:

- Run all wire in **split-loom sleeve** or conduit.
- Better: route wires through a channel **under** the board and screw a cover strip
  over them.
- Keep the electronics box at least a few cm off the floor and its cable entry small.
- Inspect the wiring monthly; a chewed 3V3 wire can short the battery.

## Bench test (before you ever put it near a trap)

1. Power the ESP32, open Serial Monitor at **115200** — you should see `[boot]` lines.
2. Simulate a fired trap: momentarily touch a jumper from **3V3 to GPIO32**.
3. The board should wake (if sleeping), connect to WiFi, and your phone should get
   **"TRAP SPRUNG"** within ~15 s.
4. Wave a hand in front of the PIR (if wired) — you should get a **"motion near the
   trap"** alert, at most one per 10 minutes.
5. If the wake reason in Serial says `EXT1` after the jumper test, the deep-sleep wake
   path works — you're done.
