# Pipe Dreams • Art and animation guide

Pipe Dreams is a warm, hand-illustrated overhead game about running a small sprinkler business. Even a dirty valve box gets the same care as the light coming through the garage window.

## Start with the shipped art

Open the relevant full-size files before making a new asset. Compare at the size the player sees. Use the sheets below as visual references for new sprites. Keep the original files intact.

| Scene | Reference | What to carry forward |
| --- | --- | --- |
| Garage | [Painted truck and bay](public/assets/tiles/garage.png) · [Clean bay](public/assets/tiles/bay.png) · [Mechanic poses](public/assets/tiles/bay-poses.png) | Honey-colored side light, cool shadows, aged turquoise paint, warm wood grain. Keep the truck and technician on the same floor plane and roughly the same height. |
| Yard | [Home](public/assets/tiles/yard.png) · [Walk cycle](public/assets/tiles/stride.png) · [Idle](public/assets/tiles/idle.png) | Bright directional sunlight, textured greens, small visible details. Keep the same brown hair, beard, blue workwear, belt and boots in every pose. |
| People | [Rosa](public/assets/tiles/rosa-sprites.png) · [Clients](public/assets/tiles/clients.png) | Express mood through shoulders, hands, eyes and posture together. Show clients at their doors. |
| Repairs | [Valve, diaphragm and spray bodies](public/assets/tiles/details.png) · [Shutoff and filter](public/assets/tiles/more.png) · [Service states](public/assets/tiles/service.png) | Oblique close-ups, shaded ribs and threads, bright edge wear, dark contact shadows, roots and pebbles. Keep parts at matching scales. |
| Motion | [Valve accident](public/assets/tiles/valve-splash.png) · [Water effects](public/assets/tiles/water.png) | One coherent character silhouette. Bright foam, translucent cyan, interrupted white highlights and scattered drops. |

## Player identity and prologue

The female technician uses [four hairstyles in four views](public/assets/tiles/technician-faces.png) with the same workwear and movement sheets. Register each head at the jaw and ear in [technician.ts](game/technician.ts). Keep the original painted neck, shadow and collar for each pose. Check both sides of the collar with gold and pine workwear, especially while breathing and looking down at the clipboard.

Brown hair, a beard and denim are the default technician. Use the saved profile for every appearance, including passengers, portraits and reactions. Preserve the original atlas as the source of lighting and texture. Register new poses with the face and clothing masks in [appearance.ts](game/appearance.ts) and check them against the character editor with both light and deep complexions. Check the wrists, ears and neck as well as the face. Keep the selected company mark and name legible on the lower garage plaque and the business card.

Use the [room paintings](public/assets/tiles/story-rooms.png), [actor poses](public/assets/tiles/story-actors.png) and [story props](public/assets/tiles/story-props.png) together. The apartment, bedroom, terminal and plane each occupy one quadrant of the room sheet. Actor and prop sheets each contain three columns and two rows. The apron of the TV should frame the last image of the match during the pullback. Reserve the [arcade sprites](public/assets/tiles/story-arena.png) and [arena textures](public/assets/tiles/story-court.png) for the game on the TV.

## Springville

Town exploration is archived. Keep the paintings, routines, discoveries and map tests intact. To restore it, re-enable Town and the town preview in Game.tsx, visitTown and MapIcon in Dispatch.tsx, and town.css in app/layout.tsx. Retire resumeBusiness in game/files.ts when suspended visits can resume in town again. The travel icons remain in use for supply and garage trips.

Use the [town map](public/assets/tiles/town-village.png) to check the walking connections between [Home Lane](public/assets/tiles/town-home-lane.png), [Town Square](public/assets/tiles/town-square.png), [Judy’s](public/assets/tiles/town-diner-lane.png), the [botanical garden](public/assets/tiles/town-garden-lane.png), [Willow Row](public/assets/tiles/town-willow-lane.png) and [Orchard Way](public/assets/tiles/town-orchard-lane.png). Match the cobbles, roof scale, light direction and front-facing doors. Keep the [diner counter](public/assets/tiles/town-counter.png) in front of Judy’s apron. Leave people and vehicles out of the outdoor paintings so the game can animate them and show the selected vehicle.

The [first walk sheet](public/assets/tiles/town-walk-a.png) contains Mrs. Peterson, Sam and Jo. The [second](public/assets/tiles/town-walk-b.png) contains Mr. Chen, Judy and Andres. Each row runs left to right through six poses, advancing one frame per 18 painting pixels walked. Mirror intact frames for westbound travel. Register soles in Town.tsx, then return to the standing portrait on a pause. Check front doors and routes against the daily routines in game/village.ts.

The title pairs the [garage sign](public/assets/tiles/menu-sign.png) with the [Springville valley](public/assets/tiles/menu-valley.png). Keep the center free for the menu. The [swallows](public/assets/tiles/menu-birds.png) use six 512-pixel cells in reading order at 81–93 ms per frame. The four spray fans advance every 85 ms. Anchor each frame at the nozzle using the tip coordinates in Title.tsx. Both loops stop when the player loads a game.

The [Archives](public/assets/tiles/town-archives.png) and [Glasshouse](public/assets/tiles/town-glasshouse.png) have their own walkable floors. Keep the entrance at the lower center, with clear approaches to the three exhibits and weather effects outdoors. Align northbound alleys with their matching paths across the street. Use the [travel icons](public/assets/tiles/town-travel-icons.png) left to right for garage, supply house and warehouse.

District coordinates in [town.ts](game/town.ts) use the 1672 × 941 painting. Anchor each person at the soles, give each landmark an unobstructed approach, and pair every exit with a return path. Check the illustrated map labels and walking routes together when adding streets. Review the full scene at daylight and dusk, then test click-to-walk, keyboard movement and returning to base.

## Warehouses and staff

The [warehouse aisles](public/assets/tiles/warehouse-aisles.png) have three rows, from Mill Street to Summit Works. Each repeat covers two 512 px bays. Track the owner along the floor and keep one space per fleet vehicle, including duplicate models. Keep the company plaque high on the left, leave the right side for the office menu, and anchor the [family pickup](public/assets/tiles/pickup-glass.png) and upgraded vehicles at their tires. A staff member standing beside the truck should be about as tall as its cab.

Use the garage [mechanic poses](public/assets/tiles/bay-poses.png) for the owner standing in every warehouse. Both the opening garage entrance and warehouse floor use the dedicated [indoor walk](public/assets/tiles/bay-walk.png). Keep the field sprites outdoors. The 384 × 512 cells run in reading order from zero. Profile steps use 0–13, planting both boots uses 14–15, walking toward the camera uses 16–21 and walking away uses 22–27. Mirror whole profile drawings to walk left. Register the crown and sole in appearance.ts and keep 466 visible pixels of height, matching the standing portrait. Advance from distance on the floor. In the prologue allow 395 ms per step and stop beside the pickup at 2.5 seconds.

The [first crew](public/assets/tiles/crew0.png), [second crew](public/assets/tiles/crew1.png), [third crew](public/assets/tiles/crew2.png) and [fourth crew](public/assets/tiles/crew3.png) each contain ten people. Rows 1 and 3 are neutral poses. Rows 2 and 4 contain their matching greetings. Preserve the roster IDs in game/crew.ts. Each character switches to their greeting at 72% of a 5.8-second loop and returns at 88%. Check the hand, elbow, hat and boot boundaries on both poses using the individual crop guides in components/Team.tsx.

## Time of day

Use [sunlight.ts](game/sunlight.ts) with the game day and elapsed minutes from 8 AM. Composite the [seasonal sky](public/assets/tiles/window-day.png) and the lower-left sun sprite from [extras](public/assets/tiles/extras.png) behind the garage mullions. Blend the [lamp-lit bay](public/assets/tiles/bay-lamps.png) over the original bay as direct light falls. Project the current sprite silhouette from boots, tires or trunk bases. Keep controls and interaction markers clear of the dusk tint. Check 8 AM, noon, late afternoon and 8 PM with `?practice=daylight`.

## Paint and materials

- Use crisp, irregular pixel clusters. Place a dark local outline, a shadow, a midtone, a lit plane and a selective glint where the material warrants it. Retain fine detail at display size. Avoid blur, coarse nearest-neighbor enlargement of tiny art, flat fills and thick geometric outlines.
- Sample colors from the adjacent scene. The garage has amber light on the left and deep plum shadows on the right. Outdoors, use warm highlights on grass tips and cooler greens below. Carry the same light across removable parts.
- Black plastic has violet-gray edges, fine ribs and subdued reflections. PVC has warm ivory highlights and lavender shadows. Brass has sharp yellow highlights and brown recesses. Water should remain legible against grass and dark soil.
- Keep typography, guides, meters and buttons in the interface layer. Use the existing wood, parchment, Pixelify Sans and VT323 treatments. A guide can indicate a hit area. It must never substitute for equipment, a body part or an effect.

## Sprite-only motion

1. Use authored raster frames for every animated person, tool, vehicle, animal, spray, drip, leak and splash. Render a sheet cell with a source rectangle or stepped background position. Never draw animated water with strokes, procedural particles or polygons. Never paste a moving mouth or improvised limbs onto a character.
2. Move intact sprites for walking, driving, dragging, rotating hardware and sunrise. Use separate drawings for pose, expression, deformation and material changes. Keep feet planted and aspect ratios stable. Avoid squash, stretch and automatic image bobbing. Use a finished still when a pose has no matching animation frames.
3. Specify the frame order, anchor, playback duration and stopping condition. Align a person at the soles, a spray at its outlet and a moving tool at its contact point. Check every cell for neighboring pixels, matte edges, clipping and baseline jitter. Use transparent backgrounds for cutouts.
4. Keep incidents in the world. For an open pressurized valve, close the detail view, show the full technician beside the actual valve in front of the house, play the twelve-frame reaction once, and hand control back. Only the running water continues until isolation. Never replay the accident on reopening the panel.
5. UI transitions, focus, scrolling and screen fades can use CSS. These transitions must not deform illustrated characters or simulate physical effects.

### Animation checks

For the owner, register skin, hair and clothing separately in [appearance.ts](game/appearance.ts). Trace ears, hairlines, necks and hands for each new pose. Preserve the painted silhouette and keep rim light on clothing independent of complexion. Check silver hair with the darkest skin tone at the gate and plane window. Run `node --test game/appearance.test.mjs` after changing an atlas.

Use the four views on [haircuts](public/assets/tiles/haircuts.png) with the crown registration for each pose. Hair color and style are independent. Use the same profile on the floor, at the bay and in the film. Check the darkest skin with silver hair as well as the original palette.

Keep the chair in the room throughout the delivery. Clip the envelope at the brass slot and line it up with the floor envelope in [the pickup sequence](public/assets/tiles/story-fetch.png). Use the matching walking poses between standing and stooping.

The packing scene uses 512 px cells on story-pack and story-luggage. [Held gear](public/assets/tiles/story-hold.png) has four poses per row for shirts, boots and tools. Switch from the floor item to the combined hands and load at contact, then release behind the suitcase lip. Keep the original silhouettes when compositing the shaved face. Keep airport traffic behind the painted window frames.

Keep timing and registration guides in [motion.ts](game/motion.ts). The [actor renderer](components/Motion.tsx) uses the dressed sprite, two indexed eyelid cels and overlapping shirt and collar layers. Keep lower bodies, chair legs, luggage and feet fixed. Inspect the half-closed and closed expression at portrait scale. Leave shaded glasses, closed smiles and back views intact. Stagger breathing and greeting across the crew. Rosa's resting loop uses cells 0, 2, 1, 2, 0 after her gesture finishes.

Each vehicle needs a side view and a three-quarter view with a registered body panel above the wheels. Keep the engine stroke between zero and two source pixels over the fourteen-frame sequence at 72–92 ms per frame depending on model. Rotate wheel sprites from distance travelled around each hub. Parked vehicles in the sleep sequence and in town after dark have their engines off. Check the ground contact, door glass, printed sign and selected paintwork in the garage, warehouse, morning scene and yard.

## Equipment and interaction

Use actual equipment photographs or manufacturer diagrams alongside the game reference. Confirm terminology and function before painting. Draw distinct installed, removed and replacement states, including the empty space left behind. Preserve the viewpoint, ground texture, shadows, mounting points and scale across states. A whole sprinkler includes its buried body. A removed solenoid leaves a threaded socket. A buried stop-and-waste valve uses a T-key.

Keep hit targets attached to the visible parts. Test with the guide hidden. The action and its consequence should be readable through the sprites alone.

## Before shipping

- Compare the new art with the references above at normal gameplay size and in an enlarged repair view.
- Check first, middle and last frames, pauses, retries, panel changes and saved-game restoration. Check affected residential and commercial sites.
- Review animations with sound muted. Look for floating parts, repeated accident loops, mismatched directions, remaining vector effects and art that covers the action.
- Run `node --test game/shift.test.mjs`, type checking and lint. Regenerate repair previews with `node scripts/catalog.mjs`. Keep existing repair IDs and any player feedback intact.
