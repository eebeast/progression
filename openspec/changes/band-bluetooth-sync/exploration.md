# Direct Bluetooth sync on Android

## Question

Can Progression collect a Band 10's step count and heart rate each time the user reconnects during the day, without a cloud account? The hardware result is pending. The local prototype is limited to the open page and never writes to the workout repository.

## Try the prototype

1. Connect one Android phone by USB, enable USB debugging and authorize your Mac on the phone. Run `npm run preview:band`. This starts a loopback-only dev server and opens [the preview](http://127.0.0.1:5191/settings?preview=band) in Android Chrome through [USB forwarding](https://developer.android.com/develop/ui/views/layout/webapps/access-local-server). Keep the cable connected. Stop with Ctrl+C and turn off USB debugging when finished.
2. With Bluetooth on, tap **Connect band** and select your own Band 10. Leave existing Huawei Health pairing intact. If Chrome cannot find the band, record that result. Do not reset the band.
3. Keep the page visible. Watch the service checks and the two independent readings. Allow at least a minute for a report. A connection alone does not establish access to measurements.
4. If the band disconnects and comes back into range, the page retries with increasing delays up to 30 seconds. Returning to the tab also retries a lost connection. **Disconnect** stops retries. **Clear & stop** clears the last eight connections.
5. Record which services were available, whether readings arrived, and whether they resumed on reconnect. No device identifiers or actual health values are needed for feedback.

## Interpreting the result

- [Web Bluetooth](https://developer.chrome.com/docs/capabilities/bluetooth) uses a user-initiated picker. An Android system connection by itself cannot wake this closed page. Reloading clears samples and requires a new selection.
- [Heart Rate Service](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/HRS_v1.0/out/en/index-en.html) 180D / 2A37 supplies individual readings. There is no historical backfill in this prototype.
- [Physical Activity Monitor](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/PAMS_v1.0/out/en/index-en.html) 183E / 2B40 supplies session or sub-session summaries. Preserve the individual step fields. Do not add overlapping reports or assume a midnight reset. A daily counter needs separate verification.
- FE86 is a presence check only. If only vendor services appear, direct standard readings remain unconfirmed. Evaluate an Android companion or authorized Huawei Health data before designing persistent sync.

## Evidence

Chromium with a simulated device received a segmented step report and a heart-rate measurement, automatically reconnected after a dropped link, and kept the prior readings out of the new connection when both standard services were unavailable. Actual Band 10 exposure, delivery intervals and reconnection with Huawei Health installed remain unverified.
