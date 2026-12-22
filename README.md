# Signal Harbor · warx.org

[Live city](https://warx.org/) · [Original terminal](https://warx.org/terminal.html) · [Engine and editing handbook](ENGINE.md)

The city is an interactive model of a service network, not a geographic map. Babylon.js 8.32.0 renders a three-dimensional harbor from the editable board. The public site ships **Example Harbor**, a generic city on `example.org` with seven placeholder services; the owner's private maps model real sites. You can explore without an account. All draft changes stay in your browser.

## Start here

1. Drag the waterfront to orbit and tilt. Roll the wheel or pinch to zoom. Shift-drag, right-drag, or turn on the four-arrow button to pan. `Q` and `E` turn 45° at a time. `0` restores the initial view. The grid button switches to a near-vertical plan view. The loop button starts a slow orbit.
2. Pick a building or its name. The inspector shows its tile, configured device, measurement source and connections. **Network** searches mapped tiles by name, address, type, port or service. Its separate monitor roster remains available even if you remove the last binding to a device.
3. Pick a car or a light moving along an arc. You can pause first, hide the tags, or use **Traffic** to select an object even when it is behind a building. The highlighted object's inspector explains what it represents. Motion has four speeds: 0.25×, 0.5×, 1× and 2×. Pausing the animation does not pause telemetry.
4. **Owner only:** open [the private editor](https://warx.org/admin/) from the allowed workstation and sign in. Select **Edit tile**, or **Edit city** on the top bar. On a narrow screen the pencil opens the editor, which scrolls independently below the scene. Select the ground cell, not the roof. Use **Plan** and **Tile index** for crowded blocks. Dragging still controls the camera.

## Cities and themes

The shipped atlas holds one generic example city, Example Harbor (`example.org`), whose services are placeholders and whose readings are examples. In the private editor, **Cities → New city** adds maps from the River valley, Harbor or Empty layout (domain or subnet scope) and **Edit details** renames or describes any city; up to 16 cities fit, and the shipped example is permanent. With more than one map, **Cities**, **[** / **]** or the › button switch between them. Neither the scope label nor a preset starts monitoring. Use **World** to switch any board between Harbor and Meadow without changing assignments. Set a fixed hour, use your device clock, or choose a cycle lasting 1–1,440 minutes. Pause freezes the simulated cycle, not the real clock.

**World → Weather** lets you set the scene manually. To follow conditions, enter a five-digit US ZIP and choose **Enable live weather**. Your browser sends the ZIP to Zippopotam.us and the resulting coordinates to Open-Meteo. The choice is saved per city and refreshes roughly every 30 minutes. **Stop following** ends requests; it doesn't clear the field. The offline file doesn't fetch weather. The clock still uses your own device time, not the ZIP's time zone.

Choose **Walk** or inspect a building and choose **Walk here**. Use WASD, Shift to sprint, Space to jump, C or Ctrl to crouch, and move the mouse to look. No held button is needed. The entry gesture requests pointer lock; Esc releases it and returns to the map. If capture is unavailable, mouse movement still works inside the canvas. On touchscreens use the left stick and drag to look. Face a marked door, check the address and press **F** or **Open destination**. Walking past a door never opens it. Use **Exit walk** or Esc to return to the map.

**Traffic** lists the patrol aircraft. Private WAN blocked packet rates and the WarTab host summary appear only in the signed-in owner's Harbor map (a domain city scoped to `warx.org`); the example city shows no shared readings, and the airship and drone are illustrative. Brief map cards can be disabled in **World**, independently of the aircraft, background structures, distant land and neighboring city outlines. Choose Eco if the scene runs slowly.

**Network → Check history** shows one strip per monitored service, oldest check first. Select a row for the median and 95th percentile of successful response times. Failed and unknown checks are separate. This is a recent sample window, not long-term uptime. Maps without assigned monitors do not borrow another city’s results.

When live weather is enabled, **World → Weather** also shows temperature, wind, cloud cover, precipitation and local sunrise and sunset. Wind moves clouds and precipitation. The animated sky, wet streets and reflections use the scene clock and weather.

## Home and WarTab Wharf

In the online private editor, select **Home K09** or find Home in **Network**. Choose a dashboard and a view, then **Open controls**. **Pin as default** remembers your preferred view in this browser. **Manage dashboards** opens the Home Assistant settings. Device controls run in Home Assistant, with its usual network access and sign-in. The public house is scenery, not an access point. If you have an older draft, use the dashboard section in Network or place **Home** from the builder.

**Cities → Add WarTab city → Create & visit** adds a separate local draft. The six shortcuts in Projects surround Home. The rest of the configured shortcuts and module references are searchable under Network; search `WarTab · Home / Projects` for just the six. Zoom in for more labels. Each module points back to WarTab, not a live copy of its settings. Two unconfigured shortcuts are omitted. This is a snapshot, not a live sync. Keep exports private.

## Weather and port calls

Choose **World → Weather → Heavy rain** or **Violent storm**. Lightning is separately switchable. Reduced-motion preferences start playback paused and lightning off by default. The outer sea rises more than the sheltered harbor.

**Traffic → Ships → Follow ship** follows a vessel through arrival, berthing and departure. **View berth** returns to its quay. Ships and wakes are simulated, not tracking data. Use **World → Scene → Marine traffic** to hide them. Existing drafts are not overwritten: add a **Cargo port** or **Marina bay** from Waterfront and rotate it toward a straight, unobstructed water lane leading off the map. Conflicting lanes stay closed.

## Gateway traffic

On the Harbor preset board, search **Network** for `router` (E08), `ingress` (B08) or `egress` (N08). The cyan arrow leads into the router; amber leads out. In the signed-in Harbor editor the router shows both directions; each linked bridge shows just its own. The reading is total WAN volume over one complete minute and the average bytes per second for that interval, not the web server traffic in the footer. Missing or stale readings show Unknown. Pulse speed is illustrative. Public and offline editions do not include gateway readings.

Existing drafts keep their layout. To add these features, place a Router exchange and an Ingress or Egress bridge, then choose the bridge → **Edit tile → Links → Gateway router → Save gateway link**. A tile with type `Router` also works. Choose Disconnected to unlink. Multiple bridges do not multiply the measured traffic.

## Detail tour

Open **World → Landscape → Detail tour** or visit [the close-ups](https://warx.org/#detail). Switch **Original / Detailed** to compare the same camera position. Drag to orbit, pinch or scroll to zoom, and use **Next** or the arrow keys to change stops. Try **Day**, **Night** and **City time**. **Exit** or Escape returns to the map.

On the starter Harbor board: G04 cargo quay (wooden chest and steel drums), G12 stone garden (boulders, tree stump and cobbles), I06 curbside (aged hydrant and worn asphalt). Meadow keeps the quay and garden, with grass rather than urban paving. Changed boards use available matching lots. These are temporary visuals in the tour, not permanent tile replacements or new brushes. They do not change saved cities, the selected theme or the simulated clock settings. Hosted editions load the art only when requested. The single-file edition contains the same assets.

## Inspect the scene

**World → Time** lets you compare midday and night. Zoom toward an intersection to see moving aircraft shadows. The airship circles the island on a long oval and sweeps a soft searchlight; the smaller patrol drone follows the tiles. Watch rooftop exhaust in Harbor. After dark, streetlights, cars and changing windows light the streets. **World → Scene** contains the performance and visibility controls. Eco updates shadows less often and reduces particles. Use **Traffic → Air** to see the current patrol state.

## Build and organize

Use **Cities → Edit details** in the editor for any starter or custom city. Names are unique (up to 36 characters); the optional plain-text description can span multiple lines (up to 280 characters). See it in Cities and the field guide. **Save & visit** takes you to the edited map. These changes are browser-local, and are included in **Export all**, not a single-board export.

In the editor, select **Plan**, open **Builder**, then **Artwork**. Filter by name or category and pick a design. Press Escape to back out without changing the brush. Stamp places a pattern; Line, Rectangle and Zone take two corners or endpoints. Flood follows matching adjacent terrain. Hover shows the affected area, before/after artwork and change count. Named plots are protected by default. Each completed stroke is one undo step. The tile form instead waits for **Apply tile**. Press F2 from an inspected tile to edit it.

**Project library** in the online editor is a searchable snapshot. Select a plot and an entry to place a reference. Its monitor starts at None. Some references have no link; multiple sources can describe the same project. **Cities → New city** creates a domain or subnet board from a preset. Up to 16 boards fit in the atlas, including the shipped example city. **Export all** includes the assigned URLs, not the weather preferences. Keep exports private.

## Example: add a storage device

1. Choose **Select** and pick any plot, including a street or water. Choose artwork, a quarter-turn rotation, height, a display name and a type such as `NAS`. Type and service accept your own names.
2. Add the URL you intend the Visit link to open. Enter the port separately as service metadata. If a nonstandard port belongs in the link, put it in the URL too. Do not include credentials, URLs with query strings, tokens, or other secrets.
3. Choose **Match URL** for a known, approved HTTPS root, a named service check, a shared hosting metric, or **None**. A new URL does not generate a probe. The form identifies the actual source; assigning a shared metric does not turn it into a device measurement. Check **Auto-link matched monitor to hub** to add a logical hub connection. Choose **Apply tile**. Cancel discards only the changes still in the form.
4. To add an explicit link, open **Links**, select a **Peer tile**, enter a name such as `Storage replication`, then **Add connection**. Alternatively select **Connect** and pick the peer on the ground or tile index. The device need not have a monitor. Select **Remove** to delete a link. Choose **Done** to see the arcs and particles.
5. Use **Move** and choose the destination to swap the selected tile with it. The device settings and connection endpoints move with the tile. **Build**, **Street**, **Plaza** and **Water** change artwork on each clicked cell, keeping any device configuration. Select **Select** again when finished painting. These operations apply immediately.

## Save and share

**Undo** and **Redo** cover up to 75 layout changes for this tab session. **Reset** loads the shipped city and is undoable before reload. Applied edits persist locally where browser storage is available. **Export** creates a versioned JSON file; **Import** checks the layout before replacing the local board. Old Signal City exports are accepted. Keep an export before clearing site data or switching computers. Browser storage and exported JSON are not encrypted. Review them before sharing.

There is no public write endpoint. To publish a reviewed board, replace the source `layout.json`, rebuild and deploy as described in [ENGINE.md](ENGINE.md). Never publish private device details to the public website. Only the editor reads your local draft. The public viewer always loads the published layout. A draft takes precedence in the editor until reset.

## Offline and source builds

Keep the offline editor and source ZIP private. They do not grant server access and are not protected by website login. Open `release/Warx-Harbor.html` in a WebGL-capable browser. Its engine, fonts, models and materials are embedded. Offline mode uses illustrative movement with no fabricated live values. Deliberately following a link still requires a network. File storage is browser-dependent; use Export to keep a copy.

Use Node 22.12 or newer and npm; browser tests require installed Microsoft Edge. From the project root:

```sh
npm ci
npm test
npm run build
node tests/access.mjs
node tests/viewer.mjs
npm run qa
node tests/qa.mjs offline
node tests/cities.mjs
node tests/cities.mjs offline
node tests/tour.mjs offline
node tests/legibility.mjs
node tests/profiles.mjs
node tests/mouselook.mjs
node tests/tide.mjs offline
```

The build generates `dist/` for public viewing, `private/admin/` for protected serving only, and the portable HTML. The local viewer test uses synthetic checks to exercise failed, missing and recovered readings. The local owner test can use `proof/sample.json` if supplied. `node tests/viewer.mjs live` checks the read-only public city and fresh feed in an isolated profile. Never pass account information to the test scripts. For an interactive local server, run `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist`. The separate terminal and live feed are not part of the static build. The archive includes the existing collector source for reference; changing the city does not require reinstalling the collector.
