# Notification setup & firmware

The firmware wakes the ESP32 when the trap fires (or the PIR sees motion) and pushes a
message to your phone through **[ntfy.sh](https://ntfy.sh)** — a free, no-signup push
service. You just pick a secret topic name and subscribe to it in the app.

## 1. Get the ntfy app

- Android: [ntfy on Play Store](https://play.google.com/store/apps/details?id=io.heckel.ntfy)
- iOS: [ntfy on the App Store](https://apps.apple.com/us/app/ntfy/id1625396347)
- Open the app → **+** → subscribe to topic.

## 2. Pick a secret topic

Choose a long, unguessable topic name (e.g. `proxitrack-k7m2qx9w4t`), **not**
`rat-trap` — anyone who guesses your topic can read your alerts. The same string goes
into your `config.h` and into the app subscription.

> Notifications only work while your phone can reach the internet; the ESP32 needs
> your 2.4 GHz WiFi.

## 3. Configure the firmware

```bash
cd firmware/smart_trap
cp config.example.h config.h
```

Edit `config.h`:

```cpp
#define WIFI_SSID       "your-2.4GHz-wifi"
#define WIFI_PASS       "your-password"
#define NTFY_TOPIC      "proxitrack-k7m2qx9w4t"   // same string as in the app
#define TRAP_NAME       "ProxiTrack · Kitchen trap"
#define ACTIVITY_ALERTS 1    // 1 = also alert on PIR motion (max 1 per 10 min)
#define USE_BATTERY_SENSE 0  // 1 = append battery voltage (needs divider in wiring.md)
```

`config.h` is **gitignored** so your WiFi password never gets committed.

## 4. Flash

**Arduino IDE**
1. Install the ESP32 board package (Boards Manager → "esp32" by Espressif).
2. Open `smart_trap.ino`, select your board (e.g. *ESP32 Dev Module*) and port.
3. Upload. Open Serial Monitor at 115200.

**PlatformIO** — open the folder as a project with an `esp32dev` env, or say the word
and I'll add a `platformio.ini`.

## 5. Verify

1. First power-up sends **"armed and watching"** — if your phone gets it, WiFi +
   topic are correct.
2. Bench-test a fire: jumper **3V3 → GPIO32** (see [wiring.md](wiring.md)) →
   **"TRAP SPRUNG"** should arrive within ~15 s.
3. Wave at the PIR → **"motion near the trap"** (if `ACTIVITY_ALERTS 1`).
4. Set `USE_BATTERY_SENSE 1` only after fitting the voltage divider — messages will
   end with e.g. `(4.72V)`.

### What you should see on Serial

```
[boot] ProxiTrack smart trap
[wake] cause=2 trig=1 motion=0 fails=0 cooldown=0     ← cause 2 = EXT1 (switch wake)
[wifi] connected
[ntfy] HTTP 200
[sleep] ext1=0x0 timer=0us                             ← trap sprung: sleeps forever
```

## How the firmware behaves

| Situation | Action |
|---|---|
| Power on | Sends "armed and watching", then deep-sleeps with wake pins armed |
| Kill bar slams (GPIO32 HIGH) | Wakes, sends **TRAP SPRUNG** at max priority, then sleeps permanently (the switch stays closed — no re-wake loop) |
| WiFi down when it fires | Retries every 5 min for up to 6 h (covers outages/load shedding), then gives up quietly |
| PIR motion (optional) | Sends "motion near the trap", then keeps the PIR out of service for 10 min (rate limit) |
| Otherwise | Deep sleep at µA level, waiting |

## Alternative notification paths (no code)

- **Local buzzer/LED:** wire a buzzer straight off the microswitch — you'll know when
  you walk past. Zero code, zero batteries draining.
- **Tuya/Smart Life door sensor:** a magnetic reed door/window sensor mounted so the
  kill bar trips it pairs to your phone through the manufacturer's app — no ESP32 at
  all, and the coin cell lasts a year.
- **Telegram bot:** swap the ntfy HTTP POST for the Telegram Bot API if you prefer
  Telegram — same `publish()` function, different URL. Happy to add it on request.
