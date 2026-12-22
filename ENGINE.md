# Signal Harbor · engine and content handbook

See [README.md](README.md) for the controls, a worked device example and build commands.

## Scene architecture

The dependency is `@babylonjs/core` **8.32.0**, a 2025 release. The frontend contains no Phaser runtime. Babylon supplies the WebGL engine, camera, transform matrices, render targets, texture storage, mesh buffers and ray picking. The city has custom geometry, shaders, animation and editing logic. Its appearance is modeled and procedurally textured, not photogrammetry. It does not require an asset server, online font service or paid tools.

Reference: [Babylon documentation](https://doc.babylonjs.com/), [ArcRotateCamera](https://doc.babylonjs.com/typedoc/classes/BABYLON.ArcRotateCamera), [VertexData](https://doc.babylonjs.com/typedoc/classes/BABYLON.VertexData), [ShaderMaterial](https://doc.babylonjs.com/typedoc/classes/BABYLON.ShaderMaterial), [RenderTargetTexture](https://doc.babylonjs.com/typedoc/classes/BABYLON.RenderTargetTexture). For exact installed signatures use the declarations shipped under `node_modules/@babylonjs/core/`. The online bundle includes `licenses.txt` for Babylon (Apache 2.0) and locally served Fontsource fonts; notices are also embedded in the portable edition.

| File | Ownership and extension point |
|---|---|
| `layout.json` | Initial city. Accepts the original compact v1 layout or a reviewed v2 export. |
| `models.json` | Artwork IDs, display names, geometry families and base heights. |
| `sites.json` | Trusted public roster shared by frontend and collector. Each value is a hostname plus description. |
| `src/map.mjs` | Migration, field validation, coordinate/ID lookup, link resolution, street paths and motion curves. Pure JavaScript; no WebGL needed. |
| `src/mesh.mjs` | Indexed mesh builder: faces, slabs, horizontal surfaces, tubes, beams and light halos. |
| `src/district.mjs` | Harbor lot recipes, road markings, quays, street lighting and theme dispatch. |
| `src/shaders.mjs` | Surface, water and additive glow shaders; reflection pass. |
| `src/world.mjs` | Orbit, pan, zoom, picking, screen projection, motion, overlay drawing and scene lifecycle. |
| `src/data.mjs` | Freshness policy, units, metric catalog and trend plots. |
| `src/app.mjs` | Inspectors, polling, editor, draft storage, undo/redo and import/export. |
| `src/index.html`, `src/style.css` | Page shell and responsive controls. Keep the CSS and JS build markers intact. |
| `server/` | Existing Linux measurement service; not served to browsers. |
| `tools/build.mjs` | Validate layout, bundle modules and fonts, hash static payload and emit web and offline builds. |
| `tests/` | Node model/feed checks and end-to-end Edge input tests. |

### Atlas, rendering and UI boundaries

`atlas.mjs` validates a v3 atlas containing an active city ID and up to 16 city records. Each contains its own v2 board, ID, name, domain/subnet kind, scope and preset. `travel.mjs` draws miniature plans and gates management behind the owner build. Only the original warx.org domain board receives the hosting strip. Other boards show local counts and explicitly bound monitors. Scope text alone never starts a check. `builder.mjs` validates an entire brush transaction before commit. `library.mjs` validates entries and resets automatic monitoring on placement.

`garden.mjs` reinterprets existing model IDs and adds rural plots. Trails and roads share routing. Update the model catalog, theme names, builder categories, collision classification and skyline exclusions together. Shader channels 10–14 cover grass, paths, shingles, masonry and windows. `fleet.mjs` keeps the silhouette and pick identity while fading secondary geometry; garden details enter within five tile units and leave at six. `horizon.mjs` batches scenery and up to eight other boards as geometric silhouettes, softened by distance haze rather than a screen-space blur pass. Auto quality adjusts internal render scale, Eco limits resolution and reflection refresh. `chip.mjs` anchors one temporary card at a time, avoiding visible pins. `walk.mjs` takes camera ownership in street mode, substeps movement, slides along obstacles and only opens validated links on explicit interaction.

`climate.mjs` stores per-city preferences separately from atlas exports. Weather lookup is opt-in and requires connect-src for https://api.zippopotam.us and https://api.open-meteo.com on both document routes. Changing city or stopping cancels earlier requests. Do not embed ZIP values in a public build.

The MIT-licensed war-style 1.0.0 CSS in `vendor/` is pinned to framework commit `671aa9fad39bb73580a389ad6722f84e449ceaa6`. The build verifies the CSS digest; edit the application overrides in `src/war.css`, not the vendor file. `tools/previews.mjs` uses Babylon NullEngine to generate 128 × 104 thumbnails from the same recipes at build time. Only the editor and portable build include them. Shared recipes can produce identical previews. `tests/legibility.mjs` exercises mobile and desktop layout, metrics and editing. Its `live` argument also tests public ZIP lookup using a test ZIP, then stops it. `tests/tour.mjs weather` uses live weather and synthetic private fixtures on loopback; it does not authenticate to production.

### Coordinates, camera and picking

A map point `(x,y)` becomes `(x,height,y)` in the scene. Each ground tile is one world unit wide; its center is on integer coordinates. The orbit camera uses a perspective projection, so all faces rotate correctly. Horizontal angle is unbounded. Vertical travel is limited to avoid looking through the ground. The desired camera pose is smoothed using elapsed time. Plan is nearly vertical rather than exactly at the orbit pole. The viewport resizes when a drawer opens; the canvas and the overlay share a device scale capped at 2×.

Only the private and offline editors expose the `world.start` runtime as `window.harbor`. Inspect `cam`, `scene`, `engine`, `map`, `actors` and `edges` when debugging. `target(t)` projects a roof anchor; `marker(t)` projects a ground center. They return viewport-local CSS coordinates, not raw render-buffer pixels. Add the canvas bounding rectangle origin when driving browser input. Browsing first tests projected moving targets, then Babylon mesh metadata, then the ground plane. Editing bypasses moving objects and intersects the plane, rounding to the nearest tile. Pins move with the camera; crowded or clipped labels may hide. Network, Traffic and the tile index provide alternative selection paths.

### Rendering and animation

`district` batches geometry by lot and takes a stable seed for visual detail. Its meshes and anchor heights are regenerated on a committed layout change, not per frame. The distant skyline is scenery, not inventory. The surface shader uses directional illumination, variable lit windows, grime, glass, roof and road patterns. A 2048 × 2048 dynamic map carries baked street lighting and contact shading. A 1024 × 1024 render target captures the mirrored static city; the water shader perturbs the reflection. The camera invalidates the reflection as it moves. Light glows are additive. The screen overlay draws logical links, moving lights and selection marks. It is intentionally readable over intervening buildings.

`frame` advances using elapsed seconds with a short stall clamp, without the former fixed 30 fps cap. Reduced motion starts paused. Speed affects moving cars, link pulses, water and automatic orbit, not the health poll. Camera motion is still available while paused. Do not round vehicle positions to pixels. `circuit` selects a road cycle or a reversible lane if no cycle exists. `track` smooths corners with a quadratic curve. Cars travel at nominal rates of 0.146–0.174 road steps per second at 1×. The default circuit has 16 waypoints and nine cars. No usable road means no cars. This is a visual circulation model, not traffic engineering or collision simulation.

A car carries one host metric and a mapped tile reference. A signal particle represents a logical endpoint pair. Its nominal travel rate varies with endpoint separation, aggregate throughput and source latency. The inspector reports any street path separately: the elevated arc can exist even across water. Blue arcs indicate automatic links, dashed amber arcs manual links. Status readings and link identity are separate; manual wiring is not proof of real traffic. Actor IDs are local to the current scene and can be reassigned when the map changes. Use persistent tile IDs, not actor numbers, for stored references.

## Layout and editor contract

The runtime upgrades the original 87 land plots and fills the remaining coordinates with water, yielding 225 addressable cells. The v2 root contains `version: 2`, `tiles` and `links`. This is a **fragment**, not a complete import:

```json
{
  "version": 2,
  "tiles": [
    {"id":"core","x":0,"y":0,"model":"spire","name":"warx.org","type":"Web service","service":"HTTPS","url":"https://warx.org/","port":443,"monitor":"auto","auto":false,"turn":0,"scale":1},
    {"id":"archive","x":-1,"y":1,"model":"vault","name":"Archive","type":"Storage","service":"Backup","url":"","port":null,"monitor":"none","auto":false,"turn":1,"scale":1.2}
  ],
  "links": [{"a":"archive","b":"core","kind":"Backup route"}]
}
```

- Every coordinate must occur exactly once. Both axes range from −7 to 7. The center is `H08`. Addresses describe places; IDs describe movable tiles. IDs start with a lowercase letter, contain only lowercase letters, digits or hyphens, and have a maximum length of 32. `core` must exist. Moving swaps coordinates only; metadata and manual edges travel with the ID.
- `name` and `service` allow 56 characters each, `type` 36, `url` 420. An empty string means absent. HTTP(S) URLs only, without credentials, query strings or fragments. Port is null or an integer 1–65535. It is not appended to the Visit URL. Text shown from edits is escaped or inserted as text, never treated as code.
- `model` must occur in the trusted catalog. `turn` is 0, 1, 2 or 3 quarter turns. `scale` is 0.45–2.0 and changes the nominal model height. Terrain is independent of metadata, so painting water preserves any tile assignment. Street and water geometry ignores building height.
- `monitor` is `none`, `auto`, a trusted roster ID, or a shared metric (`cpu`, `ram`, `rx`, `tx`). `auto` in the separate Boolean field means add a hub link when that monitor resolves. A manual edge takes precedence over an automatic edge for the same pair. Removing a hub link also disables its automatic replacement. Each manual link has two different existing IDs and a nonblank name up to 40 characters. The same pair cannot be added twice in reverse order. Maximum 180 manual links.
- Owner atlas key: `warx.harbor.atlas.v3`. Legacy v2 fallback: `warx.harbor.v2`. Fallback v1 key: `warx.signal-city.v1`. The old draft is not overwritten. Imports up to 1,500,000 bytes are checked before application. Use the editor's Export action as the source of a complete example. Local storage is scoped by origin and profile, not a user account. No collaborative writes or public publishing are provided by the editor.

### Add a model or change artwork

1. Add a short stable ID to `models.json`, for example `"library": {"name":"Library","shape":"steps","height":0.84}`. Reusing a family gives a new selectable variation with no change to the form code. Retain old IDs or migrate saved boards. Model names, shaders and geometry recipes are trusted source inputs.
2. To make a new silhouette, add a function with that `shape` name in the recipes object in `district`. Build in local coordinates around the origin. Keep horizontal extents within ±0.5. Use `box`, `pipe`, `beam`, `lamp` and `cap`, or supply vertices to `Batch.face`. Set `top` above the highest detail for the overlay. Use the passed `h` to respect the height control. Use the lot's seeded generator for repeatable variation.
3. Color is a packed RGB integer; the fourth vertex component selects the shader channel. Channels 1–3 are facade patterns, 4 roof, 5 ground materials, 6 emissive, 7 markings, 8 ridged surfaces, 9 halo billboards. To replace an entire material, change the corresponding shader branch. To add an image texture introduce a sampler and a locally bundled image in both builds. This edition uses procedural surfaces, not the former PNG sprite sheets. There is no browser file importer for arbitrary GLB or texture assets.
4. For moving model replacements, change `car` or add a new builder in `fleet.mjs`. Register the object in `world.rebuild`, attach pick metadata, update its pose in `place` or `frame`, expose a meaningful inspector in `app.mjs` and dispose its meshes on rebuild. Distinguish independently selectable moving entities from decorations like headlights and window glow.
5. Test all angles, plan view, zoom and peer links. Check the scene after repeated edits: a reclaimed model must no longer appear in the reflection list, pick metadata or overlay.

## Telemetry and extending the roster

The public viewer reads only the same-origin `/pulse.json` for telemetry, with credentials omitted and caching disabled. Visible tabs poll about every 15 seconds. The Linux publisher refreshes approximately every 30 seconds and keeps the last 36 samples in memory. Service checks issue TLS-verified `HEAD /` requests to the reviewed public names in `sites.json`. Success means HTTP 2xx; a different HTTP status is `error`; network or protocol failure is `unknown`. Latency includes connection setup and receipt of response headers. This does not measure user visits, complete app functionality or off-LAN reachability.

`history` is oldest first. Each point has UTC epoch seconds `at`, percentages `cpu` and `ram`, bytes/sec `rx` and `tx`, and `nodes` keyed by roster ID with `{state,ms}`. CPU excludes idle and I/O wait. RAM is based on total minus available. Network rates use elapsed time and differences in the hosting container's main-interface counters. They include other workloads. Missing measurements are not zero. Invalid, failed and stale reads suppress current measurements; samples older than 90 seconds are stale. Only the portable edition deliberately uses offline illustrative movement. Do not supply real visitor logs or private endpoint identities to a public feed.

**Automatic matching** compares a normalized HTTPS root URL against the public roster and requires a blank port or 443. It does not discover the LAN, infer physical cabling, contact a typed URL or create a new monitor. Choose a known monitor explicitly to show its readings elsewhere, or add a manual link. A link changes the map only, not a firewall, service or real connection.

To add an approved public check, change the trusted `sites.json` in the project and the publisher together. Keep the central key. For an expanded roster use an exported v2 board as the default with an explicit tile assignment; the legacy v1 migration expects all roster bindings. Add a migration for existing drafts before renaming or retiring keys. Verify that the collector can legitimately check the HTTPS root and the results may be public. To add a new aggregate measurement, change `server/pulse.py`, the validator and unit formatting in `src/data.mjs`, the allowed monitor set in `src/map.mjs`, and the catalog and inspector as appropriate. Test missing, stale and zero values as well as a positive measurement. Update the feed schema version for incompatible changes.

### Profiles, camera and live observations

`restore` accepts earlier v3 records without `description`, normalizing those to empty text. The profile editor preserves board IDs and layouts; it escapes descriptions for display. Keep owner form code inside the owner-only branch and run the visitor exclusion test after every build. The generated CSS for all Harbor editions uses the same pinned style tokens.

Walk and Walk here pass the initiating pointer type through the world controller. Mouse entry requests pointer lock within the activation callback; locked movement uses relative deltas, unlocked fallback uses canvas pointer motion. Touch and pen use a separate swipe controller. Lock loss or Escape restores orbit. Consume touchend before removing the HUD to prevent click-through. Exercise `tests/mouselook.mjs` and `tests/profiles.mjs` locally and with `live` on the visitor build.

`checkWindow` summarizes up to 36 current HTTPS polls for an approved city roster. The median is the middle value or midpoint; p95 uses nearest rank. Only successful numeric samples contribute. Changes record adjacent state transitions in reverse time order. No new polling endpoints or monitoring targets are introduced. The weather station stays in memory; changing city, refreshing or stopping drops it. The same opt-in Open-Meteo call supplies wind, temperature, precipitation, cloud cover and ZIP-local sun times. Test shader compilation in Edge, not just NullEngine.

### Weather and shipping

`storm.mjs` defines the spectrum shared by the sea vertex shader and vessel sampling. A dense grid around the city transitions to coarser offshore geometry. The squall clock also drives gust intensity, streaks, and optional single lightning bursts. The sea surface is capped near the board to keep it below street level. Storm and violent storm have lightning; heavy rain does not. Test actual WebGL shader readiness, not only the NullEngine scene.

`marine.mjs` reserves up to eight nonintersecting straight approaches along the local +Z axis of port or bay lots. Quarter turns 0, 1, 2, 3 face +Z, +X, −Z, −X. One simulated vessel per open approach cycles through Inbound, Berthed, Outbound, and Turning. Parent meshes own wakes. On map rebuild the routes and meshes are reconstructed. `tests/tide.mjs offline` exercises an actual stop and departure; `live` exercises visitor controls over HTTPS without credentials.

### Private data

The protected editor requests `/admin/library.json` on demand and refreshes `/admin/reports.json` about every 30 seconds while visible. The v1 library includes `at`, `entries:[{name,group,url,note}]`, `directoryAt` and `home:{origin,dashboards:[{name,path,views:[{name,path}]}]}`. Only dashboard titles and safe path components are projected, deduplicated by path. Build this snapshot outside the public tree; never retain or deploy the HA token, raw cards, account data or WarTab configuration. Device commands are not proxied. Regenerate and verify the directory separately when shortcuts or dashboards change. `tests/tide.mjs owner` requires the private snapshot under `proof/tide/`, intercepts all requests and verifies each target URL, favorite, import and preservation of the existing city; it does not test a signed-in production browser. WarTab Wharf is a new v3 local city, not an automatic migration. It has capacity for 88 references and rejects overflow rather than silently dropping entries. The report is version 1, source `harbor.patrol.v1`, with nullable `host` (at, cpu, ram, uptime) and `firewall` (at, inbound, outbound). Sources expire independently after 240 seconds. Host values are percentages and uptime seconds. Firewall values are blocked packets per second in the last complete one-minute WAN bucket, not attacks. Both use Unix seconds and treat zero as valid. The private service, source inventory, deployment receipts, site policy and account verifier are deliberately outside the source distribution. Do not map them into the public root. After a policy change, verify access before refreshing the publisher's pinned include digest.

## Lighting, art and gateway extensions

The 2048² packed directional depth target in `src/lighting.mjs` is separate from street-pool and reflection textures. Opaque surface meshes cast, including actors and enabled LOD parts. Water receives shadows; transparent shafts, glows, smoke, wakes outside the shadow volume, UI and sky are not general shadow casters. The map uses a weighted nine-tap depth test. Eco refreshes it every second frame. Up to ten analytic projectors light nearby roads and facades, with separate additive shafts; these are not individually shadow-mapped headlights. Night follows solar elevation, not overcast darkness. `src/animation.mjs` handles waypoint/orbit sampling, clearance and plume lifetime; `src/world.mjs` rebinds the caster roster on rebuild.

Run `blender --background --factory-startup -t 1 --python-exit-code 1 --python tools/refine.py` with Blender 5.0.1 to regenerate `src/refined.json` and the native part sheet. The 20 Blender families supply complete gateway bodies and reusable fittings, not 41 independent replacement scenes. `src/refinements.mjs` adds quantized geometry to the procedural batches. Building does not require Blender. The preview pass uses the same geometry recipes for both themes.

Gateway connections are ordinary stored links normalized at read time. The arrow travels bridge → router for ingress and router → bridge for egress. A direct arc needs no road path. The private v1 report optionally includes `gateway:{at,seconds,ingress,egress}`. At is a UTC minute end; each direction is the sum of four IPv4/IPv6 pass/block byte rates times 60 seconds. Reject absent, invalid, future or older-than-150-second readings, independently of host and firewall data. Scope display to the protected Harbor city. Do not put reports, directory contents, publisher scripts or account material in release archives.

`node tests/glow-render.mjs` captures matched WebGL comparisons in an isolated offline browser. `node tests/glow-wan.mjs` tests the protected editor with an asymmetric fixture, not a production login. `node tests/panels.mjs` measures inspector overflow and focus in the built standalone. The before mode requires the separately preserved predecessor.

## Detail tour implementation

The optional layer uses the first suitable port, plaza and urban road, preferring the three starter positions. No atlas migration or permanent object placement. `src/strata.mjs` transforms tile-local coordinates, including quay rotation and deck height. `src/detail-tour.mjs` fits the near mesh to available space, swaps near/far batches with distance hysteresis, and restores the camera and disposes GPU resources on exit. `src/shaders.mjs` uses material IDs 17–19, two 2048² WebP atlases (ambient-occlusion-modulated color and normal XY/roughness), the existing shadow, weather and headlight inputs. Shared lighting is an approximation, not a full PBR renderer. Neither the entire board nor every imported mesh is a photogrammetric reconstruction.

`tools/strata-sources.json` records source URLs, authors, CC0 terms and checksums. Use the vendored `src/strata.json` for ordinary offline builds. To reauthor: restore the pinned files to `proof/strata/raw/` preserving relative names, then run Blender 5 from the project root with `--background --factory-startup --disable-autoexec --threads 2 --python-exit-code 1 --python tools/strata-mesh.py` followed by `python3 -B tools/strata-pack.py` with Pillow and WebP. The Blender file preserves the five editable model families; separate road and cobblestone maps are packed by the second step. `npm run build` places the public JSON next to the versioned stylesheet, also used by the protected app, and embeds the same data in the standalone page. Never copy the authoring directory into the public site.

Run `node tests/strata.mjs` (also `offline` and `live`), `node tests/strata-framing.mjs offline`, and `node tests/strata-cost.mjs offline` and `local`. Timing compares animation frame callbacks without screenshot capture; it does not measure GPU-only time or physical phone performance.

## Build, test and deploy

`npm test` checks map migration, roster matching, field rejection, swaps, links, routes, motion continuity and freshness. `npm run build` emits a read-only `dist/`, separate `private/admin/` and an offline editor `release/Warx-Harbor.html`. Run `node tests/access.mjs` to check the split. `npm run qa` and `node tests/qa.mjs offline` exercise the real compiled UI with a disposable browser. `node tests/viewer.mjs live` checks public read-only behavior and the feed at the real hostname. Tests use the shipped map as their fixture. If the layout changes, update fixture-specific targets to equivalent known cells and keep all behavioral assertions.

Deploy only `dist/` to the public webroot. The private editor must live outside it behind a server-enforced IP allowlist AND username/password on the entire `/admin/` prefix. Keep the TLS edge trusted explicitly; require it to set the visitor address and transport scheme. Preserve the credential file separately from builds. Verify that the allowed workstation is challenged, a different workstation is denied before authentication, and authenticated responses match the protected editor and data files with no-store. Leave the existing terminal document and its assets, the runtime feed mapping, the collector and previous bundles in place. Check actual hashes against the current release record and stop on unexpected drift. Save the old index and its corresponding asset folder outside the web root. Place the new hashed folder first, compare each file through the direct origin, then atomically exchange the root index. Verify the served assets over HTTPS, fresh sample timestamps and the real browser journey. Revert only to a verified viewer-only index with its matching bundle and protected editor. Older combined bundles must remain blocked; do not restore the old public editor. A frontend-only change requires no service restart. The separate terminal and runtime feed are intentionally not part 

## Breakwater rendering pass (harbor-bd4f906d64f935)

The waterfront is a coherent environment rather than isolated props. `src/basin.mjs` builds two shared grids from the same shoreline query: a coarse dark-sand shelf (`Dark sand shelf`, bed material) below the surface and the displaced wave mesh (`Tidal basin`, sea material) above it. The sea fragment uses a depth-based transmission alpha, so the bed is obscured near shore and fades with depth — no bottomless look. The same fragment samples the directional shadow map (`shadowAt` with surface-normal bias), so drones and aircraft cast visible moving shadows onto the water.

`src/coast.mjs` dresses exposed land/water boundaries with seawall walls and rock piles, classified per edge (wall/rock/bay/port) so berth channels, port turns and walkable tiles stay clear. `src/shaders.mjs` wires a shared `wharf` photographic sampler into the sea, sand and facade materials for consistent surface grain.

Performance: the directional shadow render target is refreshed on demand (geometry/settings change, day-night step, paused camera move) instead of every frame, and paused static scenes skip depth rendering entirely. On matched offline views this cut shadow passes from 120 to 41 (city) and to 0 (paused), reducing city CPU render time ~9% and paused ~43% with zero GL errors. See `proof/breakwater/perf-action-plan.md` for the matched before/after measurements and `tests/breakwater-water.test.mjs` for the water-shadow and seafloor acceptance.


## Second-shadow fix and boot fallback (harbor-e0174bd705d26b)

`src/horizon.mjs` no longer renders the `neighbor silhouettes` layer — the copies of other cities' tiles that stood as dark slab clusters on open water at radius ~20 and read as a second "shadow island". The distant skyline now sits on a low far-shore ring so those blocks never float on open water. The water reflection target stays limited to the horizon layer. The "Neighboring cities" climate toggle was removed with the layer.

`tools/build.mjs` ships a tiny self-hosted `boot.js` watchdog: if a blocking script fails to load or the world has not started after 12 s, the loading overlay switches to an explicit error instead of staying on "Building the harbor…". `src/app.mjs` sets `window.__harborReady` and clears the timer on success. The `<noscript>` block now lists the seven public services as plain links.


## Sun/GI and colour pass (harbor-7421ce0e76fa81)

`src/shaders.mjs`: sky disc+corona, sky-tinted hemisphere ambient + ground bounce in the solid shader, analytic sky-gradient reflection + sun glint in the sea shader, post grade (saturation/contrast) in `haze()`, neon window variants, per-building value variation, foam lip, relaxed water shadow gate. `src/world.mjs`: camera beta limit raised to 1.56 (drag clamp 1.54) so the horizon/sun can be viewed.



## Moon and label pass (harbor-29be8670809f25)

Sky adds a moon disc + halo terms; `src/world.mjs` fades non-service labels with orbit distance (`far=clamp((radius-15)/11,0,1)`) so wide views stay readable.



## Pass 4 — street lights & airship searchlight (harbor-6a5d6ba3873f31)

Street lamp halos (bloom channel 9) and lamp glass (surface band 5.5–6.5) are gated by `night`; walk doorway glow uses channel 10 to remain visible in daylight. The watch airship (A-01) drives `spotPos/spotDir/spotPower` on the facade and sea materials each frame: a dim, night-weighted cone aimed 0.80 downward with azimuth `phase*0.30+1.2`, sweeping slowly around the district it flies over.



## Hover metrics card (harbor-13cee3e82d4a39)

Hovering a building, a connection line, or a moving actor now opens a floating metrics card (`#tooltip.hover-card`): title, kind badge, and a dl of rows. `src/world.mjs` resolves the pointer target (`edgeNear` tests projected link curves within 9 px; `scene.pick` / `ground` resolve tile meshes with metadata; particles map to their edge) and fills the card through `ui.hoverCard`, implemented in `src/app.mjs` from live feed state, monitor readings, addresses, and link geometry. Buildings: location, service, address, monitor/state/reading, connection count. Connections: from, to, link kind, route tiles/distance, endpoint states. Actors: status and identifier. Styling lives in `src/war.css`.



## Airship flight and searchlight cone (harbor-4d747f68b88faa)

The watch airship (flight index 0) now flies one broad oval route across the island (8 points, turn radius 1.6, no per-tile orbits) at 4.2 base altitude (6.2 over roofs) and speed 0.22 u/s - worst 60 Hz heading step 0.13 deg. The drone keeps the tile-following route. A translucent spot-cone mesh (`airship searchlight`, apex at the hull, +Z down the beam, UV-faded additive shader `spot cone`) is aimed with the sweeping spotlight direction and scaled 2.2 x 8.6; it is enabled with patrols and lit by night/daylight.



## Generic example city (harbor-1a642754e25b5f)

The default atlas now ships a single generic example city (`Example Harbor`, scope `example.org`) with placeholder services on reserved `example.org` hosts (`sites.json`: core, beacon, studio, archive, atrium, gardens, relay; `layout.json` binds updated). The personal city and the Narrows starter were removed from `defaults()`; `restore()` accepts one city and `removeCity()` also permits dropping a legacy `narrows` entry. The public bundle/HTML contain no personal service hosts or names.



## City redesign, twin bridges and soft airship light (harbor-d08ea1ba180d2c)

Example Harbor is now a planned 9x10 island (x -4..4, y -4..5, 15x15 board): vertical avenues at x = -4, 1, 4 and cross streets at y = -2, 2, 5, giving six street blocks. Seven bound services sit on road-adjacent lots (spire `core` at (0,0); `loft` atrium, `vault` archive, `dome` studio, `hub` gardens, `radio` beacon, `relay` relay), with the router exchange at E08 (the gateway router) between them. Cargo port on the north quay facing open water, three marina `bay` tiles (west (-4,1), east (4,3), south (2,5)), `home` at (-3,3), plazas around the spire. The board carries 41 road tiles and 87 plots.

Two gateway bridges: ingress tile at (-6,0) (west) and egress at (6,0) (east), each an `ingress`/`egress` tile standing just off the shore; `src/bridges.mjs` builds a 16.8-unit causeway extending outward along the island side normal into the fog — wet-asphalt deck (surface band 26), concrete curbs/railings, abutment, piers down to the sea bed at 2.35 spacing, and five deck lamp posts with soft night halos (mat.light, channel 9). Bridge tiles are separated from roads so gateway links stay off the street circuit.

Airship spotlight softened: the additive spot-cone shader uses a wider ramp (smoothstep over v 0..0.32 fading 0.34..1) and roughly 3x lower peak alpha with only a 6% streak modulation; the surface/sea spotlight terms widen to smoothstep(0.70,0.995) squared, gentler distance falloff (0.028/0.032) and 1.1x power, so the beam is a diffuse glow rather than hard-edged lines.



## Modelled vessel wakes (harbor-61ecf513d5556a)

The old attached foam-strip wake mesh on each vessel was removed (`marine.mjs` no longer builds `foam.mesh` quads; vessels expose `hull` length and `halfBeam`). Wakes are now modelled in the sea shader itself, conforming to the water surface: `wakeA[8]` = (x, z, dirx, dirz) and `wakeB[8]` = (amplitude, span, hull half-length, half-beam) plus `wakeCount`, filled each frame from outbound/inbound ships in `world.mjs`. The fragment computes, per vessel: a soft bow-wave collar at the stem, a widening turbulent centre trail aft of the stern (with mist() texture), and two diverging Kelvin arms at 19.5 deg; foam is added in daylight-weighted foam colour, and the old `froth` term is clamped. Wake amplitude follows the voyage `wake` envelope so it grows on departure and fades at the berth.



## Wake foam artwork (harbor-5df258d53ad40b)

Vessel wakes now repurpose a real, CC0-licensed sea-foam artwork: ambientCG `Foam002` (author ambientCG / Lennart Demes, https://ambientcg.com/view?id=Foam002, CC0 1.0, 1K-JPG source sha256 recorded in `tools/breakwater-sources.json` under `foam`). Its colour map was converted to a 256px grayscale seamless webp and embedded base64 in `src/breakwater.json` (key `foam`, ~20 KB). The sea shader samples it twice (one tile scrolled aft at 0.05 u/s, a second at 2.3x scale scrolling slower) and thresholds the blend through smoothstep(0.30,0.78) into a `lace` mask, which modulates the bow-wave collar, the widening turbulent centre trail and the diverging Kelvin arms instead of the smooth analytic gaussians. Foam colour lifted to (.84,.90,.92) with slightly wider arms/trail; the build's licenses.txt carries an explicit ambientCG Foam002 CC0 line.



## 3D wake geometry, wake heading and foam artwork tuning (harbor-f37fadb1aadae9)

Wakes now also displace the sea mesh itself: `seaVertex` declares `wakeA[8], wakeB[8], wakeCount` and lifts vertices into a bow swell, a stern trough, broad diverging Kelvin ridges (width .22+.10t, following the true arm line `l = t*0.353` measured from the stem) and a transverse crest train (sin(aft*8.5 - time*2.4)) aft — scaled down to .4-.6 near the shore, so it is a slight physical model rather than only paint. The fragment foam uses the corrected arm geometry (`l - t*.353`), a bow collar, bow-shoulder crests, a narrow churn trail widening aft, a reach fade and component-specific foam-lace weights; foam UVs scroll aft (time*.10 / *.05) for a slight animation. Wake travel direction now comes from each vessel's own yaw (`wakeDir` in `marine.mjs` → `world.mjs`) so inbound boats trail surf behind their actual heading; span scales with hull length (max(5.2, hull*6.4)); the foam sampler uses mirror wrapping to hide tile seams.



## Wake scale fix and hull exclusion (harbor-1ae462b863111b)

Wake visuals were downsized and simplified: span = max(3.8, hull*4.4); the bow collar and bow-shoulder terms were removed from the foam (they formed a wide haze around the hull); the wake is now only a narrow churned trail behind the stern (half-width w0*(.40+aft*.15)+.03, decay *.45) and two thin Kelvin arms from the stem (armW .045+.055t, decay *.42) with a smooth reach fade. Foam and the sea-mesh wake lift are masked by an elliptical hull footprint `smoothstep(.98,1.32, length(vec2(f/hx, l/(w0*.9))))` so lifted water and surf stay off the boat and never lap over it; foam starts behind the stem (t>0). Foam UV scale is finer (l*1.5, t*.9) with faster scroll (.16/.09) for the slight animation; foam tex is non-mipmapped bilinear to avoid tile boxes; foam colour (.70,.78,.80).



## Fog fade for vessels; smaller mixed-lighting windows (harbor-175d8ec7d48b7d)

Port approaches now run 24 units from the pier (was ~5.5): `routes()` sets reach=24 and `shipping()` stretches each vessel's cycle duration by (reach-1.04)/(5.5-1.04) so the apparent speed is unchanged. `floatVessel()` computes fade = clamp((reach-range)/6,0,1), scales the vessel by it, disables it below 0.02 and multiplies wakeLevel by it, so outbound boats shrink and dissolve into the fog before the far turn and inbound boats emerge from the fog gradually (haze() in the surface/sea shaders does the distance fading).

Windows: facade grid density raised (24x15 / 28x17 / 18x11), lit thresholds lowered to .60/.66 for more lit windows, and the colour mix replaced by mostly warm white/yellow (mix of (1,.80,.50) and (1,.93,.80)) with ~13% random accents (red <3.2%, green <6.2%, blue <9.4%, bright yellow <13%, hash(i*1.37+vec2(11,23))), glow intensity 1.12.



## Fleet vehicle types, drone deliveries, admin sync (harbor-f68b9a13b77992)

Road traffic now runs three vehicle builds from `fleet.mjs`: `bus` (long painted bus with lit passenger windows), `limo` (long low black limo with a lit cabin band and gold trim), and the original `car`. `world.mjs` mixes them roughly 20% bus / 20% limo / 60% car around the road circuit with per-type speeds, and actors carry `vtype`/`role` so the hover card reads `C-01 · Bus · bulk data`, `Limo · local device traffic` or `Car · proxmox & homelab`. `wheel()` gained an optional half-track parameter for the wider bus/limo chassis.

Drone deliveries: any board link whose kind matches /drone/i spawns a `drone` actor (`D-nn`) that flies a smooth there-and-back arc between its two building anchors (height rises with link distance, slight yaw/pitch wobble, respects the Patrols toggle), built as a small quadcopter with four rotor discs and red/green nav lights. The builder gained a `Drone link` tool: pick a named building then a second one to add a `Drone delivery` link (picking the same pair again removes it; pairs that already have a connection are refused). `layout.json` ships two sample drone links (relay↔gardens, studio↔atrium). Hovering a drone shows Drone / Route / Task rows; drone-kind links read as 'Drone delivery' in the edge card.

Admin sync: admin index now gets its title via a regex (works after the Example Harbor rename) and loads the editor bundle as `/admin/editor.js?v=<bundle>`, so a new deploy busts the browser cache that was pinning /admin/editor.js to an older build while the public hashed assets were fresh.


## Test realignment for the generic city; narrow-screen pin clearance (harbor-579e8275ed65d2)

After the generic example city replaced the two branded starters, the Node suite and `tests/qa.mjs` were updated but the remaining browser journeys still encoded the old world. They now follow the shipped atlas:

- `qa.mjs` plan-view actor picking widens the plan once (`#minus`) before clicking every actor, because far port approaches now reach 24 units and a vessel mid-approach can sit below the canvas; picks now cover the fog-fade range instead of skipping ships. Tile fixtures use the example city's bound `archive` tile, and link counts are five (four shipped links plus the added Storage link) and four after unlink.
- `cities.mjs` expects the single Example Harbor (scope `example.org`) and exercises the presets through the owner UI: a blank subnet city for validation, persistence and describe edits; export/import; then a River valley (`narrows`) local city for layout, undo and `[`/`]` cycling. `viewer.mjs`, `legibility.mjs`, `profiles.mjs`, `tour.mjs` and `tide.mjs` drop the removed Narrows starter, the host-only Traffic tab/packet rows (absent in an example-scope city) and the `warx.org` door host (now `example.org`); `viewer.mjs offline` no longer asserts editor absence because the offline file is the owner edition; `legibility.mjs` accepts the local info strip in place of `.metric` tiles when no host is scoped; the `tide` Outbound wait allows the fog-fade cycle at 2x.

Rendering change: at ≤650 px the heading block now ends 133 px below the pin layer top, so pins with a label bottom above 157 px overlapped its lower line (Example Harbor's `atrium` pin at 320 px). The narrow-screen pin top cutoff in `world.mjs` moved from 157 to 168 px (heading bottom plus the 31 px label and a small gap). No uniforms, draws or triangles change; `tests/legibility.mjs` checks every width 320–1440 with zero collisions (captures: `proof/breakwater/audit/pin-clearance-320.jpg` and `-390.jpg`).

README was refreshed for the generic city: one shipped example, presets and atlas limits, host-only readings, and the Harbor preset gateway addresses (router E08, ingress B08, egress N08).

For a new Linux deployment, the supplied unit expects `pulse.py` and `sites.json` together under `/opt/warx-city/`, owned by the administrator, with an isolated service account managed by systemd. The unit creates `/run/warx-city/`; expose its `pulse.json` as a single read-only file, not the directory. Check that the web user can read the file and that two successive samples advance. Never copy a personal exported board or the entire project tree into a public directory.
