#pragma once
// ---------------------------------------------------------------------------
// ProxiTrack smart trap — user configuration.
// Copy this file to config.h (it is gitignored) and fill in your details.
// ---------------------------------------------------------------------------

// Your 2.4 GHz WiFi network
#define WIFI_SSID      "your-wifi-name"
#define WIFI_PASS      "your-wifi-password"

// Secret ntfy.sh topic: pick something long and unguessable, e.g.
// "proxitrack-k7m2qx9w4t". Subscribe to the SAME string in the ntfy app.
// Anyone who knows the topic can read your alerts — treat it like a password.
#define NTFY_TOPIC     "change-me-to-a-secret-topic"

// Shown as the notification title on your phone
#define TRAP_NAME      "ProxiTrack · Kitchen trap"

// 1 = also push an alert when the PIR sees motion near the trap
//     (rate-limited to one message per 10 minutes)
// 0 = only notify when the trap actually fires
#define ACTIVITY_ALERTS 1

// 1 = append approximate battery voltage to messages
//     (requires the 100k/100k divider on GPIO34 — see docs/wiring.md)
// 0 = no battery reporting
#define USE_BATTERY_SENSE 0
