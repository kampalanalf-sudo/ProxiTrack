/*  ProxiTrack — smart rat trap firmware (ESP32)
 *  ---------------------------------------------------------------------------
 *  A deep-sleep node that waits, waits, waits — then wakes the moment the
 *  trap fires and pushes a notification to your phone via ntfy.sh.
 *
 *  Wiring summary (see docs/wiring.md):
 *    GPIO32  kill-bar microswitch -> 3V3 (external 100k pulldown), HIGH when sprung
 *    GPIO33  AM312 PIR OUT       (idle LOW, HIGH on motion)
 *    GPIO34  optional battery divider (100k/100k), used if USE_BATTERY_SENSE
 *
 *  Wake sources (EXT1 requires RTC-capable GPIOs — 32/33 are):
 *    - EXT1 any-high : trigger switch (always) + PIR (when activity alerts on)
 *    - timer         : alert-send retries / PIR cooldown expiry
 *
 *  Behaviour:
 *    power on ............ "armed and watching" -> sleep with wake pins armed
 *    trigger HIGH ........ "TRAP SPRUNG" (max priority) -> sleep forever
 *                         (if WiFi is down: retry every 5 min, up to 6 hours)
 *    PIR motion .......... "motion near the trap" -> PIR out of service 10 min
 *    otherwise ........... deep sleep at micro-amp level
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <esp_sleep.h>

#include "config.h"

// Sensible defaults if someone trimmed their config.h
#ifndef ACTIVITY_ALERTS
#define ACTIVITY_ALERTS 1
#endif
#ifndef USE_BATTERY_SENSE
#define USE_BATTERY_SENSE 0
#endif

// ---------------------------------------------------------------- pins
// Classic ESP32: EXT1 deep-sleep wake only works on RTC-capable GPIOs.
// 32, 33, 34 are RTC pins — do not move the trigger to an arbitrary GPIO.
static const int PIN_TRIGGER = 32;  // microswitch: closes to 3V3 when bar slams
static const int PIN_PIR     = 33;  // AM312 OUT: HIGH on motion
#if USE_BATTERY_SENSE
static const int PIN_BATT    = 34;  // 100k/100k divider from battery+
#endif

// ------------------------------------------------------------- timings
static const uint64_t RETRY_US    = 5ULL  * 60ULL * 1000000ULL;  // 5 min
static const uint64_t COOLDOWN_US = 10ULL * 60ULL * 1000000ULL;  // 10 min
#ifndef MAX_SEND_RETRIES
#define MAX_SEND_RETRIES 72  // give up on the sprung alert after ~6 hours
#endif

// ----------------------------------------------- state across deep sleep
RTC_DATA_ATTR bool sprungSent = false;  // sprung alert already delivered
RTC_DATA_ATTR int  sendFails    = 0;    // consecutive failed sprung sends
RTC_DATA_ATTR bool pirCooldown  = false;  // PIR temporarily out of service

// ---------------------------------------------------------------- helpers

static bool connectWifi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  uint32_t start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 15000) {
    delay(100);
  }
  bool ok = WiFi.status() == WL_CONNECTED;
  Serial.printf("[wifi] %s\n", ok ? "connected" : "FAILED");
  if (!ok) {
    WiFi.mode(WIFI_OFF);
  }
  return ok;
}

static bool publish(const char *msg, int priority) {
  WiFiClientSecure client;
  client.setInsecure();  // TLS-encrypted; certificate not pinned (fine for ntfy)
  HTTPClient http;

  String url = String("https://ntfy.sh/") + NTFY_TOPIC;
  if (!http.begin(client, url)) {
    Serial.println("[ntfy] begin() failed");
    return false;
  }
  http.setTimeout(10000);
  http.addHeader("Content-Type", "text/plain; charset=utf-8");
  http.addHeader("X-Title", TRAP_NAME);
  http.addHeader("X-Priority", String(priority));
  if (priority >= 5) {
    http.addHeader("X-Tags", "warning");
  }

  int code = http.POST(msg);
  http.end();
  WiFi.disconnect(true);
  WiFi.mode(WIFI_OFF);
  Serial.printf("[ntfy] HTTP %d\n", code);
  return code >= 200 && code < 300;
}

#if USE_BATTERY_SENSE
static float readBattery() {
  // 100k / 100k divider: pin sees VBAT/2. Approximate (ADC non-linearity),
  // good enough for a "should I swap the batteries" warning.
  uint32_t raw = analogRead(PIN_BATT);  // 0..4095
  return (raw / 4095.0f) * 3.3f * 2.0f;
}
#endif

// Arm the requested wake sources and go to deep sleep. Never returns.
static void armSleep(uint64_t ext1Mask, uint64_t timerUs) {
  esp_sleep_disable_wakeup_source(ESP_SLEEP_WAKEUP_EXT1);
  esp_sleep_disable_wakeup_source(ESP_SLEEP_WAKEUP_TIMER);
  if (ext1Mask) {
    esp_sleep_enable_ext1_wakeup(ext1Mask, ESP_EXT1_WAKEUP_ANY_HIGH);
  }
  if (timerUs) {
    esp_sleep_enable_timer_wakeup(timerUs);
  }
  Serial.printf("[sleep] ext1=0x%08llx timer=%llu us\n",
                (unsigned long long)ext1Mask,
                (unsigned long long)timerUs);
  Serial.flush();
  esp_deep_sleep_start();
}

static uint64_t triggerMask() { return 1ULL << PIN_TRIGGER; }
static uint64_t pirMask() {
#if ACTIVITY_ALERTS
  return pirCooldown ? 0 : (1ULL << PIN_PIR);
#else
  return 0;
#endif
}
static uint64_t armedMask() { return triggerMask() | pirMask(); }

// ---------------------------------------------------------------- setup

void setup() {
  Serial.begin(115200);
  delay(50);
  Serial.println("\n[boot] ProxiTrack smart trap");

  pinMode(PIN_TRIGGER, INPUT_PULLDOWN);  // external 100k recommended too
  pinMode(PIN_PIR, INPUT);               // PIR drives its output actively
#if USE_BATTERY_SENSE
  pinMode(PIN_BATT, INPUT);
  analogReadResolution(12);
#endif

  esp_sleep_wakeup_cause_t cause = esp_sleep_get_wakeup_cause();
  bool trig   = digitalRead(PIN_TRIGGER) == HIGH;
  bool motion = digitalRead(PIN_PIR) == HIGH;

  Serial.printf("[wake] cause=%d trig=%d motion=%d fails=%d cooldown=%d\n",
                (int)cause, trig, motion, sendFails, pirCooldown);

  String battSuffix = "";
#if USE_BATTERY_SENSE
  char b[20];
  snprintf(b, sizeof(b), " (%.2fV)", readBattery());
  battSuffix = b;
#endif

  // ---- 1. First power-up: confirm the pipeline end-to-end ----------------
  if (cause == ESP_SLEEP_WAKEUP_UNDEFINED) {
    String msg = String(TRAP_NAME) + " — armed and watching" + battSuffix + ".";
    if (connectWifi()) {
      publish(msg.c_str(), 4);
    }
  }

  // ---- 2. The trap has fired --------------------------------------------
  if (trig) {
    if (sprungSent) {
      armSleep(0, 0);  // already reported; never wake again
    }
    String msg = String(TRAP_NAME) + " — TRAP SPRUNG, check it now" + battSuffix + ".";
    bool sent = false;
    if (connectWifi()) {
      sent = publish(msg.c_str(), 5);
    }
    if (sent) {
      sprungSent = true;
      sendFails  = 0;
      Serial.println("[alert] sprung alert delivered");
      armSleep(0, 0);  // switch stays closed forever — sleep permanently
    }
    // Send failed (WiFi outage, router rebooting, load shedding…).
    // The trigger pin is still HIGH, so it must NOT stay in the wake mask
    // or we'd instantly re-wake in a loop — timer-only retry instead.
    sendFails++;
    Serial.printf("[alert] send failed (%d/%d), retrying in 5 min\n",
                  sendFails, MAX_SEND_RETRIES);
    if (sendFails <= MAX_SEND_RETRIES) {
      armSleep(0, RETRY_US);
    }
    Serial.println("[alert] retries exhausted, going quiet");
    armSleep(0, 0);
  }

  // ---- 3. PIR motion while armed (optional) -----------------------------
#if ACTIVITY_ALERTS
  if (motion && !pirCooldown) {
    String msg = String(TRAP_NAME) + " — motion near the trap" + battSuffix +
                 " (nothing sprung yet).";
    bool sent = false;
    if (connectWifi()) {
      sent = publish(msg.c_str(), 3);
    }
    if (sent) {
      // Rate-limit: keep the PIR out of the wake mask for 10 minutes so a
      // scurrying rat doesn't spam you all night.
      pirCooldown = true;
      armSleep(triggerMask(), COOLDOWN_US);
    }
    // Activity pings are best-effort: on failure just re-arm normally.
    armSleep(armedMask(), 0);
  }
#endif

  // ---- 4. Timer woke us = cooldown finished; or a spurious wake ---------
  if (pirCooldown && cause == ESP_SLEEP_WAKEUP_TIMER) {
    pirCooldown = false;  // PIR back in service
  }
  armSleep(armedMask(), pirCooldown ? COOLDOWN_US : 0);
}

void loop() {
  // Everything happens in setup(); the board is in deep sleep almost always.
}
