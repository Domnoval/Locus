# Locus

A locus is the set of points a rule allows. Locus has two construction modes and a shared drawing workspace.

- **Geometry** draws sacred geometry one compass-and-straightedge step at a time.
- **Perspective** plans a painting before you paint it: stand in front of a canvas, put boxes in the room around you, and see exactly where every edge and vanishing point lands on the canvas, in inches, including scenes that wrap over your head.
- **Free draw** layers a compass, ruler and geometric guides over your own artwork. It opens from either mode.

The Studio panel sends the result off the screen at real size: print, pen plotter or hand-cut stencil, from A3 up to a wall.

Started September 2026. One HTML file, no dependencies, no build step.

[Open Locus](https://domnoval.github.io/Locus/) · [Open Free draw](https://domnoval.github.io/Locus/?draw=1) · [Draw a Fibonacci spiral](https://domnoval.github.io/Locus/?figure=fibonacci) · [Original prototype](https://claude.ai/artifact/Dd9YXEXD7ixMpePpwSpnHo)

For local use, open `index.html` in a browser.

## Install on Android

Locus installs as an app: an icon on your home screen that opens full screen, straight into Perspective, and works with no connection at the easel.

1. On the phone or tablet, open **https://domnoval.github.io/Locus/** in Chrome.
2. Tap **Install** on the banner. If you dismissed the banner, use the **⤓ Install Locus** button in the Scene tab, or Chrome's ⋮ menu → **Install app**.
3. Open it from the home screen. Long-press the icon for its shortcuts:
   - **Free draw** opens the most recent local study.
   - **At the easel** opens straight into Reference view.
   - **Fibonacci** opens the five compass arcs in Plan.
   - **Perspective** and **Geometry** open in those modes.

Once installed, Locus keeps the screen awake in Reference view, and snaps give a small vibration under your finger. It updates itself when you're online: the newest version loads when the network answers within 3 seconds, and otherwise the saved copy opens.

*Hosting:* the app is served by GitHub Pages from `main`, so every merge updates it. Pages is switched on once in the repository's **Settings → Pages**: *Deploy from a branch*, `main`, `/ (root)`.

## What's in it

- **Perspective planner:** boxes of any size, repeated in rows, grids, towers, rings around you and arches over you. Linear perspective (1, 2 or 3 point, exact vanishing points) or curvilinear (every edge an exact circle you can swing with a pin and string). Measurements to mark on your canvas, and Studio output at the canvas's real size.
- **13 figures:** Continuum, Fibonacci, Seed, Flower, Metatron's Cube (2D and 3D), the five Platonic solids, Vesica, and the Sri Yantra. Each one is a timeline you can scrub step by step.
- **Views:** plan, axonometric, and 1/2/3-point perspective. Undo and redo cover everything.
- **Studio outputs**, built from whatever figure, step and view is on screen:
  - *Print SVG*: true millimetres, one layer per group, real pen widths.
  - *Plotter SVG*: one path per stroke, one numbered layer per pen (works with AxiDraw layer mode). A stretch that runs along another line (straight or curved) is drawn once, strokes that meet end to end are joined into one path, and nothing is moved, and strokes are ordered to keep pen-up travel short.
  - *Stencil set*: one sheet per layer. Lines become slots, every stretch of slot between two crossings keeps at least one bridge, and cut-through registration crosses let you line the sheets up. The real slot shapes are then checked at 8 pixels to the mm for pieces that would still fall out: a bridge is added where one fits, and what cannot be held is reported in the panel (and in a read-me in the zip) with how much falls out.
  - *Tiling*: splits big pieces onto Letter, A4, Tabloid, A3 or 24×36 Mylar, with row and column labels, alignment crosses in the overlaps, and a 100 mm check rule on each sheet's margin. Each tile holds only the lines inside its own rectangle (they are trimmed to it, not hidden behind a clip), and the overlap is held to a third of the tile's smaller side.
  - *PNG*: 4× screen (in the drawing's own proportions: your canvas's shape in Perspective), or print resolution at 150/300/600 dpi. A print PNG carries its dpi, so it opens at its real size.
  - *Setting-out sheet*: how to build the thing by hand at the size chosen in the Studio, with a compass (or a pin, a string and a pencil), a straightedge and a tape. One file, on Letter or A4, that opens in any browser and prints at true size. It carries a 100 mm and a 4 in rule to check the print with.
    - **A figure** gets a key drawing with every point named (the same names the lineage tip shows on screen, and a small letter where Locus has none), one numbered step for each step of the timeline up to the one on screen, and a table of every point measured across and up from the sheet's bottom-left corner and from the figure's centre. The steps are the kernel's own moves in workshop words: "Set the compass to 7 3/8 in (186.5 mm). Point on P1: draw a circle." "Mark D1 where the circle about P1 crosses the line through O and P1, at the crossing that is not O." A line that only finds a point is ruled "lightly" and is dashed on the key.
    - Every length is given twice: inches to the nearest 1/16 and millimetres to the nearest 0.5. Millimetres are the finer, and the sheet says so. A compass setting that is stepped from point to point also gives what ten steps of it must measure, so its rounding is not carried across the figure.
    - Seen square-on (2D, or the 3D view with no tilt) a flat figure is a true compass construction. In a tilted 3D view nothing can be struck with a compass, so every point is plotted from the table and a circle seen at an angle is given as an ellipse: its long axis between two marked points, its width, and where to put two pins for a loop of string. Geometry's own perspective view gets no sheet, and the app says why.
    - The Sri Yantra's sheet prints its nine levels as a table and places the triangles from them. The Continuum's prints the heights that lift its plane figure into the cubes.
    - **A scene** gets its canvas size, centre of vision and viewing distance, the horizon, the squaring grid, the vanishing point of every direction any shape's edges run in (with how far off the canvas each one is), and every visible corner of every shape, across and up, keyed to a numbered drawing. A curvilinear scene gets its corners and a plain note that straight-line vanishing points do not apply.
    - Crowded places on a key drawing are enlarged beside it, so no two names sit on top of each other.

## Free draw

[Start a study](https://domnoval.github.io/Locus/?draw=1) or use **Free draw** in Geometry or Perspective. On a phone, tap a bottom tab for settings and tap again to fold it away. Choose **Files → Save study** before starting another piece. The browser keeps just the latest study, and a saved file lets you take it to another device.

1. **Draw** lets you choose inches, cm or mm and a canvas from 0.25 to 480 inches per side. The default sheet is 8 × 5 inches. Use two taps for a line, circle or measurement. Enter a fixed compass radius for repeated circles. Coordinates run right and down from the top left. With the sheet focused, use arrows and Enter. Shift + arrows move by 0.01 inch. Escape cancels an unfinished mark. Use Undo and Redo for edits.
2. **Art → Choose artwork** fits a JPG, PNG, WebP or SVG under the geometry. Adjust opacity, rotation, size and position. Drop images on the sheet on desktop. The working copy is rasterized locally to at most 2,560 pixels per side. Keep your original.
3. **Guides** adds a Seed, Flower, Vesica, Metatron or Fibonacci construction. Try **Fibonacci → Flower · 19**, then flip the spiral. **Nest × 4** starts a sequence at 1/φ with 18° of twist. Adjust up to six levels, reverse the order with **Outward**, or animate and pause to freeze a design. Native guides refit when the page changes. Set the canvas size before aligning them.
4. **Use Locus view** transfers visible linework into the guide layer. A matching flat Fibonacci layout preserves exact arcs. Spatial views, Perspective and differently proportioned overlays are fitted polylines. Use the original Studio for calibrated perspective output. Snapping uses native guides and ink. Snap calculations stop around 10,000 nodes on dense sheets and the display shows the first 1,000.
5. **Inspect** compares up to 300 ink marks. Tap a result repeatedly to cycle through matching pairs. The tolerance for length or radius ratios is 0.5% and for perpendicular or parallel lines is about 0.5°. **Scan artwork** suggests long, straight contrast edges from a small grayscale sample. Preview and keep each line deliberately. These are estimates, and a ratio match alone says nothing about the artist’s intent.
6. **Project** hides the artwork and shows high-contrast linework. Line up the frame with the physical canvas, drag to align, and pinch or scroll to scale. Arrow keys nudge the image, and + and − change scale. Tap for controls. Check dimensions with a ruler. Projection depends on the device and projector setup.
7. **MONAS** pairs each of the 13 constructions with geometry notes, historical context, a source and a studio prompt. Store your own notes or append a TXT or Markdown chapter per figure. Use **Connect Symbol Lab** to set your own ChatGPT Site address locally. The related links open one of four Codex entries. Notes and artwork do not sync to another site.

### What leaves the browser

The latest study is saved in IndexedDB when available. Save the JSON separately before clearing site data or switching devices. The JSON includes the working image and notes, even when the image is hidden. Keep it private. The optional Symbol Lab address stays in local browser settings.

**Actual-size SVG** contains the ink and optionally guides. It excludes the photo, notes and snap markers. Print at 100% and verify dimensions. **PNG preview** makes a 3,000-pixel proof on the long side. Including artwork requires the checkbox. External reading links need a connection.

## Fibonacci at the easel

In Geometry, tap **Construction** on a phone, then **Fibonacci**. The panel
folds down to show the full drawing. Tap **Construction** again for settings.
On a desktop,
use the Fibonacci shortcut beside Construction or choose it in the menu.
[Open the full drawing](https://domnoval.github.io/Locus/?figure=fibonacci) directly.
The shortcut keeps your last canvas dimensions. **Reset 8 × 5** restores the
starter drawing. Use **Start over** and the timeline to draw the squares, then one quarter circle at a time. The numbered
buttons jump straight to an arc. Each move gives the radius, the pin location,
the start and end points, and the direction to swing. All pairs in the Fibonacci
panel and its actual-size setting-out sheet go **right and down from the upper
left**. Other Geometry sheets keep their usual bottom-left origin.

On the 8 × 5 inch starter canvas, the side lengths are 5, 3, 2, 1 and 1 inches.
The four pivots are A (3, 5), B (3, 3), C (2, 3) and D (2, 4). Pin at C with
a one-inch opening and place the next circle at D. This fits the whole Seed
and the last two arcs trace the same half circle at D. The 2-inch arc shares
the Seed's center but has twice its radius. The Flower extends past this frame.

- Width and height track one another with **Lock 8:5**. Unlock for a custom
  canvas. The largest matching set of squares is centered without stretching.
  **Swap** changes orientation. **Flip H** and **Flip V** reverse the drawing.
  Change between inches, cm and mm without resizing. The range is 0.25–480 in per side.
- **Compare golden spiral** aligns both curves at the start and at the first
  join. Each quarter turn divides the logarithmic radius by φ. The dots mark
  the two current endpoints and the panel measures their straight-line
  separation. After five quarter turns the gap is about 0.28514 in on the
  starter canvas. It depends on scale and on how the curves were aligned.
- **Actual-size SVG** makes a flat, layered template through the current
  step with native circular arcs. Points controls the pivot marks. The optional
  logarithmic curve is sampled. Print at 100% and check the smallest square.
- In **Studio**, unrotated Plan starts at the exact canvas size. Construction
  carries the lattice, Figure the squares and optional comparison, Accent the
  Fibonacci arcs. The sheet edge trims overhangs. Changing the visible layers
  leaves the scale fixed. Use the setting-out sheet for a pivot table and print
  check rules, or tile larger work. Disable **Use Fibonacci canvas size at 100%**
  for standard paper fitting. Rotated and projected views always use that fitting.
  The ordinary toolbar Export makes a screen picture.

## How a figure is made

Figures are scripts, not coordinate lists. The kernel has three moves: `circle(centre, through)`, `line(a, b)` and `meet(x, y)`. After a figure's two givens, every point is where two curves meet, so a figure can't come out at the wrong ratio: "compass on the newest crossing, same radius" can only ever produce the Flower. Each figure is one entry in `REGISTRY` (title, note, family, steps), and each step label is written next to the operation that draws it, so labels and drawings can't drift apart.

Every point remembers its parents. **Hover any node** to light its whole ancestry back to the givens, hidden helper lines included, with a line like `D3 = circle at P3 through O ∩ line OP3 · 3 generations · 4 ancestor points`. The **Workings** chip shows those hidden lines permanently: midpoints, rays, helper circles.

The solids are 3D, so they start from canonical coordinates (noted on every vertex) and derive the rest: nearest-neighbour edges grown outward from one vertex, and a circumsphere through the vertices. **Metatron's Cube · 3D** is two cubes stood on a corner, with a star tetrahedron (the outer cube's face diagonals) and an octahedron (its face centres). Seen in plan, straight down that corner, its 13 positions are exactly Metatron's Cube. The Sri Yantra is solved numerically; its section below explains why.

## Continuum, axes and depth

**Continuum** (the opening figure) is the whole family as one construction: a point, a distance, the vesica, the Seed growing out of the vesica's own crossing, the Flower, the Fruit (a true midpoint halves the radius), and Metatron's Cube. Then each of its 13 nodes rises out of the page to the cube corner it is the shadow of, and the star tetrahedron and octahedron are drawn inside that cube. Chapter marks under the timeline jump between stages, and the lift plays as an animation when you step into it.

**Symmetry axes** are not typed in. They are found from each solid's own vertices by testing which turns map it onto itself, which recovers each rotation group exactly (tetrahedron 3·2-fold + 4·3-fold, cube 6 + 4 + 3, icosahedron 15 + 10 + 6). A readout shows the nearest axis and how far off it you are. Release within 5°, press **Look down it**, or press `S` to snap. Near a 3-fold axis of a cube-family solid, Metatron's Cube fades in behind it; on the axis the solid sits exactly on top of it.

**Depth ink** makes nearer lines heavier and darker and farther lines lighter, so wireframes stop flipping (the Necker-cube effect). Export bakes the depth into each stroke, and so does the Studio's print SVG and Print PNG: each line prints at its share of the layer's pen width and strength. A plotter pen has one width and a stencil slot one size, so those two leave it out, and the Studio panel says so while Depth ink is on. Turn Depth ink off for one even line.

## Look

Two worlds, both designed on purpose. **Night instrument** is the default: blue-black ground, bone-white hairlines, slate construction circles, one cinnabar accent on whatever the current step just built, and gold for lineage traces. **Geometer's notebook** is the light mode: warm paper with a faint grain, graphite lines, blue-pencil construction circles and red-pencil accents. Every centre is a compass pinhole. The theme button cycles System → Night → Paper and remembers your choice. Type is Instrument Serif for the figure's name, IBM Plex Sans for the interface, and IBM Plex Mono for labels and readouts. Panels are hairline rules rather than cards.

## Stage (the moving picture)

On a phone, Perspective opens on **Stage**: your scene full screen and moving, so you can see a form from every side before you paint one of them. Your canvas shows as a frame in the accent colour, with the scene round it set back: what's inside the frame is what you keep.

- **Orbit** turns round the forms like a turntable. Pick it again for the next kind:
  - *Turn* keeps height and tilt, so your verticals stay as you set them.
  - *Rise* swings up to look down on the forms and back, at the same distance. From a view that's already high, it swings down toward eye level instead.
  - *Rock* swings 25° either side of one view.
- **Fly** swoops through the group. Three times a loop it dives in among the forms and low, then cranes up and out to a far point where the whole group sits inside the frame you'd keep, looked down on at about 24° so its plan reads. It holds there a moment, so there's a whole view to catch, then cranes down into the next dive. It hops the short forms and goes round the tall ones, always facing into the group. A tall scene (a tower, a vortex) is climbed: Fly spirals up past the top and back down. A wide flat one is crossed higher, looking down over it. The path is planned for the whole loop, so it never lurches.
- **Build** lays the construction down as it moves: horizon and floor; then the forms one copy at a time, each new copy drawing its lines out to the vanishing points; then the light; then the vanishing points. It stays built.

How to drive it:
- **Tap** stops the picture to study it. **Keep this frame** at the bottom keeps it; **Easel** opens it to paint from. **Tap the picture** to carry on.
- **Drag** swings round by hand; the motion picks up from where you let go.
  - Up and down swings over the forms at the same distance, so they stay the same size.
  - While stopped in Orbit, a drag turns the view in 15° steps, for comparing fixed views. In Fly it moves you along the path.
- **Two fingers** come closer or step back.
- **Hold anywhere** and a ring opens under your thumb: Orbit · Fly · Build · Frames · Scenes · Edit.
  - Slide onto one and let go.
  - Or let go in the middle and the ring waits for a tap.
  - The ring's middle shows the speed; tap it for 1×, 2× or ½×.

Frames and the editor:
- **Frames** lists the frames you kept, along one strip at the bottom. Tap one to go back to it, or open it at the Easel to paint from.
- Frames belong to their scene: another scene shows its own, and coming back brings yours back. A scene you've changed keeps its own frames, apart from the stock one. A frame you let go stays gone, unless you keep that view again. A file you open keeps the frames it holds.
- Going back to a kept frame is never a step in your undo history, and undo never takes your kept frames.
- Back (or Escape) closes the ring or a strip first. From the Easel it returns to Stage.
- **Edit** opens the full editor below; the ▶ button in its top bar brings Stage back.
- Stage never moves the view you composed in the editor. That view is what gets saved, and it's there when you come back.
- Locus remembers which of the two you were last in.
- With a mouse, Perspective opens on the editor. `?face=stage` or `?face=edit` picks one from the address.

## Perspective planner

Open the **Perspective** tab at the top of the sidebar. It's built around the real situation: you, standing in front of a canvas, imagining a room full of forms, and wanting a picture you can paint from.

- **Shots** run along the top of the canvas as live thumbnails of the angles a painter reaches for:
  - *Eye level* (1-point)
  - *Corner* (2-point, turned 35°)
  - *Worm's eye* (3-point, looking up)
  - *Bird's eye* (3-point, looking down)
  - *Dutch tilt*
  - *Long lens* (flat, calm)
  - *Fisheye* (4-point wrap)
  - *Straight up* (5-point, lying on your back)

  Click one and the camera glides there with the whole scene framed on your canvas. Level shots keep verticals vertical: they shift the lens rather than tilting it, put your eye just above the subject's top, and put the horizon on a third.
- **Touch: nothing moves unless you mean it, and what you touch stays under your finger.** One grammar, decided the moment your finger lands:
  - **Empty canvas:** drag to **slide** the picture, pinch to **magnify** it. The perspective never changes by accident.
  - **A shape you haven't chosen:** a **tap** chooses it. **Hold it still for 0.4 s** and it's picked up (a buzz says so) and slides with you. A drag that starts on it slides the picture instead, so a near miss never moves a shape.
  - **The chosen shape:** drag it and the exact point you grabbed stays under your finger along the floor. Toward the horizon one pixel reaches ever further, so past a depth limit (4× as far, or 240 in more) it stops at that depth and only follows you sideways: it can't shoot off and it never stops following. Let go and it settles onto the whole inch with a tick.
  - **Two fingers on or near the chosen shape:** a **twist** turns it about the vertical, past an 11.25° dead-zone and onto the same 15° steps as the turn dial. It has to be a real twist (the fingers turn more than they slide or spread), so a pinch, a sloppy two-finger slide or fingers far from the shape never turn it; those move the picture. One undo takes back a whole twist. A third finger, or a palm, is ignored, and each drag follows only the finger that started it.
  - **Handles** show the moment a shape is chosen, with thumb-sized hit areas. On a small shape (under 90 px across), a handle that would sit on its body isn't drawn (a thumb there means "slide it"); **Edit** resizes it. Touch a handle's square to stretch; touch beside it and whatever shape is under your finger wins. A handle needs a real drag, so a wobbly tap never resizes. On a touch screen the turn dial gives way to the two-finger twist. A drag cut short by a second finger still settles on the inch and is its own undo step.
  - **◎ (on the left edge of the part of the picture the sheet leaves free, wherever it covers the fewest shapes):** hold it and drag to walk round what you're looking at, or hold it with one thumb and drag another finger. Let go and it stops dead. It's the one way a finger moves the camera; otherwise you change the view on purpose with the **shots**, the **Camera** tab, **Aim**, or **YOU** in the plan.
  - On a mouse: drag a shape to move it, drag empty space to slide the picture, right-drag to walk round (Shift + right-drag to look round from where you stand), scroll to magnify.
  - The horizon line and vanishing points can't be grabbed by accident, and the "on the thirds" magnet doesn't tug shapes while you drag (snapping flush to neighbours still works).
- **The old way, for comparison:** open Locus with `?controls=classic` to drag empty space to walk round, scroll to come closer, and drag the horizon and vanishing points. It lasts for that visit only.
- **New** (top bar): **Clear shapes** takes every shape away and keeps your canvas and your view, for a new composition on the same canvas. **Start fresh** gives you a clean slate: an empty 36 × 48 canvas, standing at eye level. Both have an **Undo** in the message that pops up.
- **Snap-tos** (hold Ctrl/⌘ to switch them off):
  - Views click to 1-point square-on, 2-point at 45° and the classic 30/60, level (verticals parallel), and straight up.
  - The horizon clicks to the centre, the thirds and the golden section.
  - A box's middle clicks to the thirds and golden points of the canvas.
  - Boxes click flush against their neighbours and stack.
  - The turn dial clicks in 15° steps (Shift for 1°).
  - Vanishing points click to the canvas edges and centre line.
  - A small label says what clicked.
- **Lens** is a dolly zoom: wide is dramatic and long is calm, and your subject keeps its size on the canvas while you change it. The readout gives degrees across the canvas and the distance from which the painting reads true. **Dutch tilt** rolls the picture.
- **The canvas** has a real size, from 16 × 20 in up to 4 × 8 ft, or custom, either way up. Thirds and golden-section (φ) lines are optional guides on it.
- **Boxes:**
  - Double-click the floor or press **+ Box**. With a box selected, the new one lands flush beside it at the same size and turn; otherwise it finds clear floor in front of you.
  - Drag a box along the floor (Shift lifts it, Alt-drags a copy), and drop it onto another to stack it.
  - The selected box grows a handle out of each face you can see: pull one to stretch the box with the opposite face held still.
  - **Repeat** makes rows, grids, towers, a ring around a point, or an arch over it. Rings and arches stay put when you walk away from where you made them. A tower can **Twist**: each cube turns that much more than the one below.
- **Linear** projection keeps edges straight, and every family of parallel edges meets at one vanishing point. That's 1-, 2- or 3-point depending only on how you're turned and tilted. Drag a vanishing point to turn your head so it follows your hand. Past 90° linear stretches, and it can't show anything beside or behind you.
- **Curvilinear** projection is stereographic. A straight edge and your eye span a plane, which meets the sphere of directions around your eye in a great circle, and stereographic projection maps every circle to a circle. So each edge is an exact circular arc. Click an edge of the selected box to get its pin position and string length on your canvas.
- **Reference view** (the button in the heading) shows just the picture, as big as the screen allows, with no instruments. It goes full screen and keeps the screen awake where the browser allows. Esc brings the tools back.
- **Drawing:** the screen draws boxes far to near, lit faces then edges (a painter's algorithm), which keeps dragging smooth. The exact ray-cast hidden lines are used for Studio output and the Hidden edges guide. They are exact for thin things too: each edge is cut where its image really crosses another solid's outline, so a 1 in post hides its inch of a 300 in wall.
- **On your canvas** lists the horizon, every box's vanishing points and the centre of vision, measured from the canvas's bottom-left corner. Rows marked *off canvas* go on the wall beside it. When more than two differently turned families of boxes share a scene, the picture shows only the world's vanishing points and the selected box's. Otherwise a crowd of labels buries the drawing.
- **Studio and Export** use your canvas as the page at full size. The file is built from the scene and the canvas, never from the screen: magnify, slide, lock the view or resize the window, and the file is the same to the byte. Box edges go on the Figure layer; hidden edges, the horizon and the squaring grid on Construction; and vanishing-point marks on Centre marks.
- **Squaring grid** (Guides, or *Grid* in Reference view) lays squares in real inches on the canvas: 6, 3, 12 or 2 in. Columns are lettered A, B, C… and rows numbered from the top, so you can carry the drawing across square by square. It prints with the drawing, on the Construction layer, and its letters and numbers print with it: on screen they sit just outside the canvas, and on paper (print SVG and Print PNG) just inside it, letters along the top and numbers down the left. A plotter or stencil file gets the grid's lines only, since a pen would skip text and a knife would cut it out.
- **Scenes** include *Totem · 36 × 48*, built after a canvas on the easel: a column of cubes twisting up the middle, blocks turned in from both sides, two arches overhead, and a ring at your feet that bends into a bowl. It's all curvilinear.
- Keys:
  - **Delete** removes the selected box, **D** duplicates it and **R** turns it. The arrow keys nudge it (Shift for 1 in), and PageUp and PageDown lift it.
  - **A** aims at the selection, keeping you level if you were. **F** fits the view, and **Esc** deselects or leaves Reference view.
  - Ctrl/⌘-Z undoes, and a whole glide is one undo.

### The edit tray (fine-tuning on a phone or tablet, and while walking)

Dragging a box in perspective gets you close; the last inch is easier with buttons. On a touch screen, **Edit** on a box's floating bar opens a slim tray along the bottom of the drawing. The box stays in view above it: the picture slides up, the camera doesn't move.

- **Move** ◀ ▲ ▼ ▶ pushes the box left, away, toward or right of you, along the floor direction nearest your view, so its numbers stay clean.
- **Lift** ▲ ▼ raises and lowers it, and **⤓** sets it back on whatever is under it.
- **Turn** ⟲ ⟳ and **Tip** ⤺ ⤻ step it round; **0°** squares or levels it.
- **Size** ＋ － grows or shrinks **All** sides, or just **W**, **H** or **D**; **◆** makes it perfect.
- **Shape** swaps the solid (cube, Platonic solids, pyramid, prism, cylinder, cone, sphere).
- **Steps you choose:** 1″, 3″ or 12″, and 1°, 5° or 15°. Values snap to the step.
- **Hold a button** and it keeps going, faster after a moment. A whole hold is one undo.
- **The readout** shows the numbers. **⋯** opens the Box tab for exact entries and repeats. **✓** (or Android back) closes the tray.
- **While walking**, tap any box you're looking at to select it and open the tray (the thumb stick and Jump step aside). ✓ and you walk on.

### Shapes and sacred geometry

Any box can be another solid, and a repeat can be a sacred figure, with every copy one of your solids.

- **Shape** (the row of little drawings at the top of the Box tab, or **Shape** in the edit tray): cube, tetrahedron, octahedron, dodecahedron, icosahedron, square pyramid, triangular prism, cylinder, cone, sphere. Each solid sits inside its box, so sizing, stacking, snapping, the handles and the tray work the same for all of them.
- **◆ Perfect** gives the shape its true proportions at about the same size (the same volume): a cube with every edge equal, a regular tetrahedron, a sphere that's round, a cylinder as tall as it's wide. It's also in the tray, under Size and Shape. A perfect cube stays perfect when you change its shape (it becomes a regular tetrahedron, say); a box you've stretched keeps its box.
- **Drawn as they really are:** hidden lines, picking, the plan and walk mode all use the real shape, not its box: you can climb a pyramid, stand on a sphere's crown, and see a cube through the empty corner of an octahedron's box. A curved solid draws its exact outline: the circle (or ellipse) a sphere really makes in perspective, and the two lines where your sight grazes a cylinder or a cone. Its light, half-tone and shadow have smooth edges.
- **Repeat → Sacred geometry:**
  - **Seed of Life** (7), **Metatron's Cube** (13) and **Flower of Life** (19): copies on the centres of the figure's circles, **on the floor** or **standing up**.
  - **Metatron in 3D** (twelve round one: the cuboctahedron), and the **Star tetrahedron** (8).
  - **On the corners of a solid**: a tetrahedron (4), octahedron (6), cube (8), icosahedron (12) or dodecahedron (20) made of your solids.
  - **Lines** draws the figure's own lines through the copies: Metatron's 78, a solid's edges, the circles of the Flower. They're in true perspective: on the floor under the copies, or between them in the air, going behind whatever is in front. They export on the Accent layer.
  - **Figure of figures** puts the whole figure on each of its own centres: 169 cubes for Metatron, with its lines at both scales.
  - **Spacing**: copies are a diagonal apart plus the spacing, so they never touch however they're turned. Take it below zero to close them up.
- **Scenes:** *Metatron's Cube · 13 cubes*, *The five Platonic solids*, *Fruit of Life · 13 spheres* and *Metatron of Metatrons* (from straight overhead, in curvilinear).

### Vortex, light and ghosts

- **Repeat → Vortex** stacks copies up the box's own axis. Each stands on the last, steps round the axis and turns:
  - **Turn round** is how far each copy steps round the axis (the same way a tower's twist turns), **Radius** how far the spiral stands from it, **Twist** each copy's own extra turn on top, **Gap** the space between copies, **Count** up to 96.
  - **Each copy** shrinks it: under 100% every copy is that much smaller and nearer the axis, so the spiral closes on one point in space, its **heart** (axis + height ÷ (1 − shrink) up). **φ golden** makes each copy 61.8% of the last.
  - Tip the box over and the whole vortex tips with it: hang one from above and two spirals can share one heart.
- **Light** (Guides): **Upper left** as before; **a vanishing point** (the light comes from that direction: faces turned toward it are lit, the rest fall into shadow, and the point glows); or **a point** in the scene (within its **Reach**, what faces it is lit, brightest close up and fading toward the edge; beyond its reach, dark). Put the point at **the vortex's heart**, **the chosen shape**, or **where you tap**, and set its **Height**. Light, half-tone and shadow follow it, curved solids included, and so do the shot thumbnails. A little sun marks the light on the plan view; the glow shows in Reference view and in the exported picture.
- **Ghosts in the print** (Guides): the floor grid, the lines to vanishing points and the cone of vision you can see go to the paper too, faintly, on the Construction layer: an underpainting map in the Studio's prints and plotter files and on the setting-out sheet's key drawing. Off, they stay on screen only.
- **Scene:** *Two vortices · one heart*: one vortex climbing from the floor, one hanging from above turning the other way, both closing on one point, lit from there, on a 24 × 48 canvas with a 3″ squaring grid.

### Lock view, and the little guy

Once the boxes are where you want them and the view is right, **lock it**: the padlock at the top right of the drawing.

- **While locked, nothing can change the perspective.** Scroll, pinch and drag only magnify and move the picture, like zooming into a photo of it. **F** fits it back.
- **What's refused:** the Shots strip, Aim, Reference view's shot swipe, the Canvas and Camera controls, and dragging the horizon or vanishing points. Each shows a short note instead.
- **Boxes stay editable,** and undo still works.

**The little guy** is a box mannequin, the old perspective-drawing scale figure, standing in your scene at your walking size.

- **Tap him** and you walk as him, in first person (below).
- **Come back** (✕, Esc or Android's back) and your composition is exactly as you left it, locked or not, with him standing wherever you stopped.
- **Drag him** to place him; he stands on top of a box if you drop him there.
- **The *Little guy* chip** in Guides hides him, or puts one in front of you if you haven't walked yet.
- **He's a guide, not part of the picture:** Export and the Studio leave him out.

### Walk (first person, at any size)

**Walk** (in the heading) puts you inside the scene. The camera becomes your eyes, so every frame is a true perspective you could paint, with real vanishing points.

- **Choose your size.** *Size* offers Ant ¼″, Mouse 2″, Cat 10″, Child 3′, You 5′8″ and Giant 20′, with a slider for anything in between. Walk speed, jump height, step height and gravity all scale with you, so any size feels like your own body, and the boxes become furniture or skyscrapers. The readout says how tall you are, how high your eye is, what you're standing on, and how the boxes compare to you.
- **Gravity and solid boxes.**
  - You stop at a box's face and slide along walls.
  - You walk straight up anything under a third of your height.
  - You jump about 0.8 of your height, onto boxes, turned ones and tilted tops included, and your head stops at the underside of anything above.
  - Ring cubes make steps and arches make bridges.
- **On a phone or tablet:** the left thumb is a stick that appears wherever you put it, and pushed all the way it runs. Drag anywhere on the right to look, and **Jump** sits bottom-right. Android's back gesture takes you out.
- **With a keyboard:** **WASD** or the arrows to move (←/→ turn), drag to look, **Space** to jump, **Shift** to run, **+**/**−** to grow or shrink, the wheel to resize, **Esc** to go back, **Enter** to keep the view.
- **Frame** shows your canvas as a viewfinder, and **Curvi/Linear** swaps the projection as you walk. At ant size the near plane shrinks with you, so nothing close gets cut away.
- **Use this view** leaves with the camera where you're standing, your found composition, ready for Reference view or Studio; one undo puts it back. It's hidden while the view is locked. **✕**, Esc or back returns to the plan exactly as it was, and the little guy stays where you stopped. Locus remembers your size for next time.



Built and tested for Chrome on Android: emulated Galaxy S24, Pixel 8 and Galaxy Tab S9, upright and on its side, driven with real touch events. Other touch screens get the same layout.

- **Phone, or a tablet held upright:**
  - The canvas gets the screen, and the controls live in a **sheet** that peeks from the bottom with six tabs: Scene, Canvas, Camera, Box, Guides and Measure.
  - Tap a tab to open the sheet half way on just that tab. Drag the grip up for the whole sheet, and drag it down to tuck it away.
  - Tap a size field and the sheet lifts it clear of the keyboard.
- **A tablet on its side:** the controls become a **side panel** on the right, and the drawing gets the full height. On a Galaxy Tab S9 that's 446 px of drawing, up from 315.
- **Android's back gesture** closes the sheet, or leaves Reference view, before it ever leaves the page.
- **Tap a box** and a bar floats under it with finger-sized buttons: Copy, Stack (a copy on top), 90°, Edit (opens the Box tab) and Delete.
- **Double-tap the floor** to put a cube there. **One finger** walks round the subject, and **two fingers** pinch-zoom the view.
- **A small vibration** when something snaps into place, or a swipe changes shot. Android vibrates; elsewhere it's silent. Controls respond when your finger lifts, so the first tap after a quick flick isn't lost (Chrome would otherwise drop that tap).
- **Reference view** is for working from at the easel:
  - **‹ ›** and a **swipe** step through the Shots, with the view locked so a brushed screen doesn't knock it.
  - **Grid** cycles the squaring grid. **Lines** turns the floor and horizon on or off, **Values** the light and shade, and **◐** swaps paper and night.
  - **Locked / Unlocked** lets one finger turn the view again, and **✕** leaves.
  - The bar fades after a few seconds; tap the picture to bring it back.
  - Upright, the bar sits below the drawing, and on a phone it folds into two rows. On its side, the bar becomes a rail in the margin beside the drawing. Either way it never covers the drawing.
- Reference view goes full screen and keeps the screen awake, where the browser allows. Chrome on Android allows both, but a page embedded in another site may not get them.

## Perspective (Geometry mode)

Perspective is a real camera now: a pinhole with a focal length, an eye height and a direction it's looking. The handles are the camera's controls. Wherever you put them, every family of parallel edges converges exactly on its handle (the checks measure this to within half a pixel).

- **Horizon** is your eye level. Moving it raises or lowers the eye, and the figure stays where it is: you see more of its top or its underside.
- **1-point**: you look straight down one axis, so VP 1 is the centre of vision.
- **2-point**: the two handles set the focal length (the distance between them) and which way you're turned (where the centre sits between them).
- **3-point**: the three handles form a triangle whose orthocentre is where you're looking. VP 3 is usually far off the page, so its knob stays at the edge with an arrow and a readout of the real distance. Dragging it further out uses an accelerating scale. Handles can't be put anywhere that no real camera could produce. Moving the horizon re-aims your eyes and VP 3 swings with it, flipping overhead when you look up. Before, the camera collapsed to a fisheye.
- A perspective box drawn around the figure shows the convergence, and the guide rays run from its edges to the handles.
- Lines that come too close to the eye are clipped, as on any real camera, and the floor grid keeps only the stretch well in front of you.

## Sri Yantra

The one figure a compass can't build. Its nine triangles (four up, five down) only lock together if 24 points, 12 a side, each have three lines passing exactly through them. Nine base levels and seven half-widths make 16 unknowns; 12 conditions leaves the 4 free choices Huet identified. Locus starts from the proportions of the classic drawing and takes the nearest exact solution (a min-norm Gauss–Newton solve, a few milliseconds when the page loads). Each triple point is pinned where two of its lines cross, and the check confirms that the third line passes within 1e-9 and that the point lies on the segments themselves, not on their extensions. After the bindu come the enclosures: eight and sixteen petals drawn as compass arcs, three girdles, and the bhupura with its four gates.

Incidence structure (which three lines meet at each point) follows the open-source construction in [alchemy-run/alchemy](https://github.com/alchemy-run/alchemy/pull/2006). For background, see Huet, *Theoretical Computer Science* 281 (2002), and Chiodo, *Comptes Rendus Mathématique* (2021).

## Layout

```
index.html              the app
manifest.webmanifest    what Android needs to install it: name, icons, full screen, shortcuts, screenshots
sw.js                   offline: the page network-first (3 s, then the saved copy), icons and fonts cache-first
app/                    the icon (vesica, horizon and vanishing point; SVG, PNG and maskable) and the install screenshots
archive/v0-original.html    the file as first received (52,169 bytes)
archive/v1-pass0.html       after the Pass 0 geometry and export fixes
docs/evidence/          before/after renders for every Pass 0 fix; pass1/ kernel; pass2/ continuum and axes; perspective-planner/ and easel/ for the planner; true-output/ for v16's print files
docs/samples/           a 48×48 in Flower of Life: print SVG, plotter SVG, stencil zip
tools/                  Playwright checks (see below)
```

## Checks

```
node tools/free-draw-check.js     # compass, layers, inspection, image edges, study validation and Codex coverage
node tools/fibonacci-check.js     # 144 configurations, 864 SVG steps, no dependencies
npm i -D playwright       # or set PLAYWRIGHT to an existing install
node tools/verify.js              # Geometry and behavior checks including kernel provenance, 78 chords, Flower r = d, √3, the Sri Yantra, planner VPs and arcs, hidden lines, drag, export, and the planner on an emulated Galaxy S24 and Galaxy Tab S9 (upright and on its side) driven by real touch events …
node tools/keep-check.js          # Save, reopen, restore, undo, and recover from damaged settings
node tools/output-check.js        # Checks on what leaves the Studio, read from the real downloaded files: the same file at any magnification, slide, lock or window size; every line in a print, plotter or stencil file is a line on screen (every figure, four scenes); the grid's letters; thin things hiding what is behind them, against an independent ray cast; PNG shape, name and dpi; depth ink; millimetres (Inkscape reads the size too, if it is installed)
node tools/sweep.js               # every figure × view × step × overlay, looking for script errors and for a step that does not show its own label; fails if it finds one
node tools/studio-sweep.js        # print / plotter / stencil for every figure × view × primitive; fails on a script error or a number that is not finite
node tools/pwa-check.js           # serves the repo over http, asks Chrome whether Locus is installable, launches it offline, and tries the shortcuts and the install offer
node tools/sheet-check.js         # 33 pass/fail checks on the setting-out sheet. An independent reader follows the downloaded sheet's words and tables with its own arithmetic and the drawing it ends with is compared, both ways, with the print SVG: all 12 figures at their last step, four part-way, tilted and turned views. Then names, the table, inches against millimetres, the size, the check rule measured in the PDF Chromium prints (and by poppler, if it is installed), the page size, fonts, and a scene's corners and vanishing points against its print
node tools/touch-check.js         # phone, tablet and desktop: each mode shows only its own drawing and controls, Walk toolbar clicks, shortcut modifiers, heavy scenes not freezing the page, Paper contrast, desktop pictures against the old file (about 4 minutes)
```

## History

- **v20, Fly framing and faster files**: after "yes Fly wider, yes delete old, yes speed up export".
  - **Fly's far points show the whole group.** It used to stop about 1.3× the group's radius out, so one form filled the frame and the rest were cut off (in Room, the group spilled 2–4× past the frame). Now:
    - **Distance:** each far point is pulled back just far enough for every form to fit inside the kept frame, for this lens and canvas, centre-of-vision shift included. Fly then checks the pictures it will really show while it holds there, smoothing and all, and goes a little further if any still crops.
    - **Composition:** while it holds, it stops leaning toward what's ahead, so the group sits square in the middle instead of off to one side.
    - **Height:** it rises to look down about 24°, so a group seen from far off reads as a plan rather than a line along the horizon. It cranes down over the whole half-swoop, never climbing faster than before (40 in/s at most). On Street's farthest points that means 18–19°.
    - **Safety:** a ceiling under the forms it flies beneath keeps the crane from lifting it into one. In Totem it now passes no nearer than 8.5 in, where before it came to 6.1 in.
    - **Zoom:** all of this is the picture at normal zoom and wider. Pinch in and it eases away; from half-way in, Fly is exactly what it was before, only smaller.
    - **Speed:** planning a loop is no slower. The smoothing's weights are now worked out once instead of 230,000 times.
  - **Export draws the file's picture off screen.** It used to draw the canvas view into the live screen, let the browser paint it (a flash), then draw and repaint the screen again. Now it draws into a detached copy that is never shown, so the screen is never touched. Heavy scene (1,152 copies) at phone speed: 8 long blocks (about 2.1 s) → 2 (about 0.45 s), the longest 450 → 241 ms. The files are byte-identical.
  - **The setting-out sheet is about 5× faster and a quarter of the size.** Every enlarged detail used to carry the whole scene, clipped away unseen, and every zoom tried for a detail wrote its full drawing even when refused. Now:
    - each view carries only the lines that reach into it;
    - a drawing's text is written only if it is kept;
    - names and dots are looked up by 8 mm cell;
    - the 16 label directions are worked out once.

    Metatron of Metatrons at phone speed: 47.8 → 8.7 s, 27 → 6.7 MB, the longest block 493 → 227 ms. Every name sits in the same place, and every printed page is pixel-identical (56 pages, 7,347 names).
  - **After an independent review**, four fixes:
    - **Pinched in:** a far point among the forms no longer looks steeply down past the middle and swings round. On Street at the closest zoom it spun at 910°/s; it is back to the old 42°/s.
    - **A group that can't fit within reach** (a long lens, or a centre of vision shifted far over) leaves that far point where it was. Before, it was pushed to the limit and still cropped.
    - **Export pressed right after a change** no longer swallows the redraw that was waiting.
    - **Zoomed out:** the crane and the ceiling start down early instead of dropping under a floating form at the last moment. Totem at 1.33×: 50 → 38 in/s.
  - **Two older bugs, fixed on request:**
    - **Undo while a shape is settling onto the inch:** Undo during the 120 ms settle after a drag, then Redo, put the shape back part-way (16.859, 107.906 instead of 17, 108). The settle is now finished before any jump in history. Reported by Codex, from a review of the same code in another repository.
    - **Totem zoomed out:** Fly threaded the gap between stacked blocks, because the lower blocks were hopped and the one above them flown beneath, with no room for both. A stack like that is now gone round, as tall ones are. Zoomed out 1.6–3×, Totem's nearest pass went from as little as −2.2 in (inside a block's bounding sphere) to at least 25 in.
  - **Branches:** the merged `vortex-light-ghosts`, `sticky-floor` and `stage` branches are gone locally. On GitHub they need the Delete branch button on PRs #13–#15, because this session's GitHub access can't delete branches.
  - **8 new checks**, each run against the old code. The far points fit the whole group, seen from above, with the climb and tilt limits kept and no nearer a form than 5 in: this fails on the old Fly. Exporting leaves the screen's drawing untouched and gives the same file twice: this fails on the old export. An enlarged detail carries only its own lines: this fails on the old sheet. Zooming in brings the far points in with you, a full pinch-in never turns faster than 45°/s, and a change made as Copy is pressed still reaches the screen: these guard the mistakes caught while building and in review. Then 2 more for the older bugs: Undo mid-settle, and Totem zoomed out. 403 checks in verify, 33 in sheet-check.

- **v19, Stage**: after "the controls don't make sense, the menu covers the screen… we're trying to make cool reference images of shapes in motion, to understand them, paint them and build them mentally".
  - A new face on the same engine: the picture full screen and moving, a ring under the thumb, and nothing else on the glass.
  - Perspective opens on Stage on a touch screen. The editor is one door away.
  - 12 checks, then 7 more after an independent review (359 in all):
    - **Picking a scene:** a scene picked while moving kept the old camera, so the forms vanished. It now comes in with its own view.
    - **Fly:** it lurched (climbing 97 in within half a second) and stared at bare floor. It is now planned for the whole loop:
      - never inside a form;
      - turns at 23°/s or less, where it used to whip at up to 1,265°/s;
      - forms in every one of 16 frames in 11 scenes.
    - **Build:** it threw errors part-way through Metatron of Metatrons. It now draws the whole figures as they arrive, and stays built.
    - **Your composed view:** Stage overwrote it, and undo skipped past it. Your view is now set aside, is what gets saved, and comes back when you leave.
    - **Stray touches:** a tap to put a strip away, or a touch the system takes back, no longer stops the picture or keeps a frame.
    - **Pausing and keeping:** stopping and keeping are separate, with no message over the paused frame.
    - **Back:** it now closes the ring or a strip first, and comes back to Stage from the Easel.
    - **Smaller:** no snap back out after a pinch; coming out of Fly, Orbit returns to your view's distance and height; slow frames no longer slow the motion.
  - Then 8 more after a second review (367 in all):
    - **Undo:** Undo on "your scene was replaced" now brings back your view along with your scene.
    - **Keep:** it is ready again after you drag a stopped picture to another view.
    - **Kept frames:** they belong to their scene and come back with it.
    - **Dragging up or down:** it swings over the forms instead of climbing away from them, and Fly tilts to keep looking at them.
    - **Fly in tall and flat scenes:** it climbs tall scenes past their tops, and crosses flat fields higher, looking down over them.
    - **Back from the Easel:** it returns to the motion you left, stopped on that frame.
    - **Pinch:** it draws once a frame.
    - **The ring:** a second finger cancels a choice.
    - **The Perspective tab:** on a phone it opens Stage, as launching does.
  - Then 4 more after a third review (371 in all):
    - **The frame you keep is the frame you see:** the canvas is drawn in the accent, with the scene round it set back.
    - **Undo:** going back to a kept frame no longer slips Stage's moving camera into your undo history. Ctrl+Z does nothing on Stage. Undo never takes your kept frames.
    - **Kept frames:** they're put aside with the scene's forms as well as its name, so a changed scene keeps its own.
    - **Rise:** from a view that's already high, it now swings down toward eye level.
    - **Fly:** it lingers where it's widest, gives a lone form more room, and moves a pass that would clash with another fully outside, so it no longer jumps.
  - Then 5 more after a fourth review (376 in all):
    - **Shots:** they switch projection again (Fisheye, Straight up). A comment added in the third round had switched this off by accident; the new check fails on that code.
    - **Undo of a shape change:** it keeps the frames you kept since.
    - **The Easel:** what you do there (a grid) stays undoable, with your own view in it.
    - **Leaving Stage mid-glide:** it leaves your view untouched.
    - **Opening a file, clearing or starting fresh:** each puts the scene's frames aside first.
  - Then 7 more after a fifth review (383 in all):
    - **Strips:** a strip opened from a waiting ring no longer takes the rest of the tap that opened it, which used to delete a frame or open the Easel.
    - **Kept frames:** every piece of work keeps its own frames through undo, even against a scene of the same name.
    - **Stage on screen:** Stage opens with no message left over the picture, and on Stage the keyboard is Space and Escape only.
    - **At the Easel:** Shots leave no undo steps, and a double tap adds no cube.
    - **Gestures:** a tap mid-glide carries on smoothly, in your own projection. A ring pushed in from the edge needs a real slide.
  - Then 3 more after a sixth review, which judged Stage ready for daily use (386 in all):
    - **The Easel's history:** steps taken there no longer cost a frame on a later Undo or Redo.
    - **Undo across two picks of the same scene:** it never loses the newer frame. Frames put aside for a scene add up, and letting one go removes it from the store too.
    - **Stage during a Shot's glide:** it takes the view the Shot lands on.
    - **The Easel's label:** a kept frame now reads "Kept frame".
  - Then 4 more after a focused seventh review (390 in all):
    - **Frames you let go:** whether you let one go or the 24-frame limit pushed it out, it stays gone. No put-aside store, changed copy of the scene or undo brings it back, unless you keep that very view again.
    - **The Easel:** with a full undo history, a step there is still found by the step you were on, so it carries your own view.
  - Then 6 more after three focused reviews (396 in all):
    - **The "let go" memory is per scene.** The same view kept in two scenes is two frames.
    - **A Keep file you open keeps all its frames,** even ones let go since you saved it, for as long as you work in it. Undoing the open leaves a let-go frame gone.
    - **A damaged put-aside store is skipped.** Keeping and letting go still work.
    - **Letting a frame go:** if you've opened the same file twice, it goes from both copies. After a reload, the scene you were working in keeps its frames as its own.
- **v18, Sticky floor**: after "the controls just aren't intuitive", and six threads of research on why (`reports/Natural controls for Locus.md` in the Claude Master Folder).
  - The grabbed point stays exactly under your finger (Steady's speed cap, which made shapes lag behind the finger, is gone); a depth limit near the horizon replaces it.
  - Gestures are decided on first touch: tap chooses, hold picks up, drag on an unchosen shape slides the picture, two-finger twist turns the chosen shape past an 11.25° dead-zone.
  - Handles show on touch; the body wins over a handle's hit circle; values settle onto whole inches on release; ◎ walks round only while held. The Drag-moves-the-camera switch is gone (`?controls=classic` keeps the old way one link away).
  - 14 checks replace 7 of Steady's 8, and its horizon check stays; then 9 more after an independent review, 4 after a second and 2 after a third (339 in all): drift under the finger (median ≤ 2 px), never outrunning the finger near the horizon, tap, hold, twist and its dead-zone, handle or body, ◎ stopping dead, the classic link, and the first-time hint. The review's: every Platonic solid slides from its middle and is never stretched on a phone; handles off a small shape's body; a wobbly tap never resizes; a tap on a neighbour chooses it; three fingers fling nothing; twist only near, only real, never jumping; ◎ never a double-tap target, steerable by a second finger, never covered; a cut-short drag settles and undoes on its own; a scene change mid-hold breaks nothing; the hint off the shape and truthful. The second review's: a thumb-anchored twist turns the shape; ◎ covers no shape; a wide low shape keeps its height handle; a third finger lifting doesn't end a pinch. The third's: a two-finger slide over the chosen shape slides the picture, fast or slow, wide or close, with one finger starting first (each finger reports on its own, so the gesture is judged once a frame, and a twist must keep turning); ◎ finds a clear spot with the sheet half up. Before and after in `docs/evidence/sticky-floor/`.
- **v17, Vortex, light and ghosts**: after a curvilinear picture of a twisting column pouring into one point.
  - **Vortex** repeat: a spiral of copies round an axis, shrinking to a heart (φ golden at a press); tip it to hang it.
  - **Light** from the upper left, a vanishing point, or a point in the scene with a reach; values, curved solids and thumbnails follow it; the light glows.
  - **Ghosts in the print**: the visible floor, lines to VPs and cone of vision on the Construction layer.
  - The scene *Two vortices · one heart*. The light is kept with saved and kept work.
  - 13 new checks, then 9 more after an independent review: a light's name from a file is text, never markup; each vortex copy keeps its own size on the setting-out sheet and under its handles; "Where I tap" lands under the finger; twist adds to the turn round; reach means reach; tiny boxes and out-of-range files are safe. Then 11 more after a second review: ordinary boxes keep their handle sizes; a later vortex copy has no turn dial or bottom handle, and its top handle follows the pointer; stretching any copy leaves the spiral where it is; "Where I tap" never puts the light under the floor or a thousand inches off; the light's name reads plainly; waiting for a tap ends with the scene. Then 5 more after a third: a tap never puts the light in your face; the light's direction reads plainly in curvilinear; a file's point light stands on the floor; a copy too small to tell its handles apart shows none; a smaller copy's live size is its own. Then 4 more after a fourth: a copy's handles stay with you to the end of a drag; the heart and the chosen shape never put the light under the floor; a copy too small for handles says what to do; a turned box's point is named in plain words. 317 checks.
- **v16, True output**: what leaves the Studio is what is on screen.
  - **The file no longer follows the screen.** In Perspective the Studio read its lines back off the screen drawing, trimmed to a window round whatever you had magnified, and kept that reading. After a few scrolls and a slide a 215-stroke Street printed 78 strokes, and Fit didn't bring them back. The planner now hands the Studio its own list of strokes, drawn on a fixed view of the canvas. Print, plotter, stencil, Export, Screen SVG and PNG are the same to the byte fitted, magnified, slid, locked or in a smaller window.
  - **No stray lines.** Separate lines that shared one screen path came back joined end to end: a diagonal across every square of the squaring grid, a zigzag floor, a slash through each vanishing-point cross. In one scene that came to 144 m of line that was never drawn. Every line is now its own stroke.
  - **The squaring grid's letters and numbers print**, as text, in the print SVG and Print PNG. Its tooltip names the right layer.
  - **Thin things hide what's behind them.** Hidden lines were tested at 49 points along an edge, so a 1 in post missed its place on a 300 in wall, and in Metatron of Metatrons 108 of 2,868 line pieces tested came out wrong, by up to 10.7 in. Edges are now cut exactly where their image crosses each solid's outline. It's quicker too.
  - **PNG 4×** keeps your canvas's shape and the scene's name. **Print PNG** carries its dpi.
  - **Depth ink prints**, in the print SVG and Print PNG, and the panel says where it can't go. This changes the default print: nearer lines heavier, farther ones finer and paler, as on screen (before and after in `docs/evidence/true-output/`).
  - `tools/output-check.js`: 51 checks on the real downloaded files (33 of them fail on v15). The two sweeps now fail when they find something, the false `metatron18` alarm is gone, and the Steady wheel check no longer races its own setup.
  - **Cut and plot.** The plotter draws nothing twice, in curves as well as straight lines, and a cylinder is 4 paths where it was 72. Stencil sheets are tested for loose pieces at the real size, bridged where they can be, and the panel says so where they cannot. Tiles are trimmed for real and each carries a 100 mm check rule.
  - **Your work survives.** Geometry comes back after a reload as Perspective does. A scene or a figure saves to a file and opens from one. Whatever is read back is checked field by field. A message's Undo undoes its own action. The offline app cannot be replaced by a wifi sign-in page, and fonts never hold up startup.
  - **Two modes on a phone.** Each mode shows only its own controls on a fresh load, upright or on its side. The Walk toolbar answers the mouse, shortcuts ignore Ctrl, Meta and Alt, every control is reachable by keyboard, Paper's small text is readable, and heavy scenes are prepared in turns with a "Working" note.
  - **The setting-out sheet.** A new Studio output: a key drawing with named points, one workshop sentence per step, every length in inches and millimetres, and tables of every point, for rebuilding a figure by hand at real size. A separate reader follows the sheet alone and rebuilds all 12 figures.
  - Checks added: `tools/keep-check.js`, `tools/touch-check.js`, `tools/sheet-check.js`.
- **v0**: the original single-file drawing tool.
- **v1, Pass 0**: fixed the Flower (radius = spacing), all 78 Metatron chords plus Fruit circles, a Vesica lens made of two arcs with its √3 proportion, a Yantra with 4 up and 5 down, whirling φ squares, circumsphere radii, tilt in 2/3-point perspective, and a standalone SVG export. Also fixed the smaller bugs: phase labels, the aria-live status, undo inertia, the VP dot.
- **v2, Studio**: the physical outputs above.
- **v8, Perspective planner**: the Perspective mode above (scene, canvas, you, boxes and repeats, linear and curvilinear, hidden lines, plan, readouts, real-size Studio output) and the Geometry-mode 3-point horizon fix. 18 new checks: vanishing points meet to 1e-9, arcs are circles to 1e-9, both projections agree at the centre, hidden lines, arches, rings, horizon, dragging, stacking, VP dragging, pin and string, export size, undo across modes. Then the hands-on round: face handles, the turn dial, flush snapping, aim, one draw per frame, double-click to add. 101 checks.
- **v9, Painter's round**: Shots with live thumbnails and auto-framing, walking round the subject by default, scroll to come closer, a dolly-zoom Lens, Dutch tilt and gliding transitions. Snap-tos for views, the horizon, composition points, boxes, the dial and vanishing points. Reference view; painter's-algorithm screen drawing (about 5 to 10 ms a frame, where it was up to 35). The usability audit's fixes: no fly-away drags, + Box beside the selection, every box's vanishing points, clear names, finger-sized handles, a clean cropped Export, plan dragging, unique VP names. 128 checks.
- **v10, At the easel**: the planner for an Android phone or tablet propped beside the canvas.
  - The sheet with tabs on phones and upright tablets; a side panel on a tablet on its side (Galaxy Tab S9: 446 px of drawing, up from 315); a phone header that gives the canvas back its height.
  - The floating box bar and double-tap to add.
  - An easel-ready Reference view: swipe between shots, a view lock, an auto-hiding bar with large buttons that never covers the drawing, and the squaring grid, which prints on Construction.
  - Android's back gesture, haptic ticks, and size fields kept clear of the keyboard.
  - Tower Twist, the Totem scene, and a vanishing-point budget for crowded scenes.
  - 62 new checks run on emulated Android devices with CDP touch events. They caught:
    - taps on the floating bars being swallowed by the canvas's pointer capture;
    - the first tap after a flick being dropped (Chrome's fling tap-suppression);
    - a phone reference bar that ran off the screen;
    - a sheet clipped by its own tab strip;
    - a squaring grid that never reached the paper.
  - 190 checks.
- **v15, Steady**: after "the controls just feel not right… this shit flies all over".
  - The two culprits: dragging the canvas swung the camera round the subject, and a shape grabbed at a touch could race up to 20× its distance toward the horizon. Also, on a phone, a chosen shape's turn dial sat right on top of it, so grabbing the shape spun it.
  - Steady is now the default: the canvas only slides and magnifies, the first touch only chooses, shapes move in whole inches at the speed of your finger, the handles step aside on touch, the horizon and VPs can't be grabbed by accident, and the thirds magnet stays out of drags. **Drag moves the camera** brings the free way back.
  - **New** in the top bar: Clear shapes, or Start fresh, each with an Undo. An *Empty canvas* scene, and a hint on an empty canvas.
  - 14 new checks on a Galaxy S24 and the desktop. The older checks now run with "Drag moves the camera" on. 275 checks.
- **v14, Shapes and sacred geometry**:
  - Ten solids: the five Platonic solids, a pyramid, a prism, a cylinder, a cone and a sphere, each inside its box. Faces come from the convex hull and are checked closed, outward and Euler-correct.
  - ◆ Perfect: true proportions at the same volume, in the Box tab and the tray. A Shape mode in the tray.
  - Exact outlines for curved solids, smooth light and shade on them, and coarser meshes when they're small on screen. Exact hidden lines everywhere; a sphere's rays are one quadratic.
  - Sacred repeats: Seed, Metatron (78 lines) and Flower of Life on the floor or standing; Metatron in 3D; the star tetrahedron; copies on the corners of each Platonic solid; Figure of figures; the figure's own lines in perspective, on the Accent layer.
  - Four new scenes. Quicker drawing in both projections (corners project once).
  - Fixed: vanishing-point marks were exporting on the Drafting layer instead of Centre marks.
  - 22 new checks. 261 checks.
- **v13, The edit tray**:
  - Fine-tuning without fiddly drags: Move, Lift, Turn, Tip and Size in steps you choose, with hold-to-repeat as one undo.
  - The box kept in view above the tray, so the sheet no longer covers what you're editing.
  - In walk mode, tap a box to adjust it from where you stand.
  - Entering Reference view or Walk closes the tray, and back closes it.
  - 14 new checks on a Galaxy S24, in the plan and while walking. 239 checks.
- **v12, Walk, the lock and the little guy**: first person at any size, from ¼ inch to 20 feet.
  - **Lock view**, so zooming never changes the perspective.
  - **The little guy:** a box mannequin who stays in the scene where you left him. Tap him to walk as him, drag him to place him. He never goes into Export or the Studio.
  - Physics: gravity, solid boxes you slide along, step-up, a jump onto boxes (turned and tilted ones too), and ceilings, all scaled to your size.
  - A thumb stick, look-drag and a Jump button on Android; WASD, mouse and Space on a keyboard.
  - A viewfinder for your canvas, and *Use this view* to keep what you find.
  - 20 new checks:
    - stopping exactly at a box's face, jumping on and staying, walking off an edge;
    - a 4″ you who can't reach a 24″ box, step-up, sliding along a turned box without entering it, ceilings;
    - speed scaling 17× from 4″ to 68″, an ant who still sees the world;
    - the keys and the two ways out with undo;
    - on a Galaxy S24: the stick, look, Jump, Size and back.
  - 15 more checks cover the lock (wheel, drag, Shots, Aim, the controls, boxes still editable, pinch on a phone) and the little guy (left in place, kept out of Export and the Studio, drag, tap to walk, the chip).
  - The phone checks caught a class-name clash that had switched off every touch in walk mode, and the lock button losing its tap to the canvas.
  - 225 checks.
- **v11, The app**: Locus installs on Android as a full-screen app that works offline.
  - A manifest with the new icon, shortcuts (At the easel, Perspective, Geometry), and install screenshots.
  - A service worker; a one-time install banner and a lasting Install button; the address bar colour follows the theme.
  - `tools/pwa-check.js`, 15 checks, including Chrome's own installability verdict and an offline launch.
- **v7, Sri Yantra**: the solved nine triangles with 24 exact triple points, the bindu, the lotus rings, girdles and bhupura, and four checks for it in place of the old placement check. 74 checks.
- **v6, True perspective**: the camera model above, the perspective box, the off-page VP 3 knob, near-plane clipping, and four new checks for convergence, horizon and grid. 71 checks.
- **v5, Look**: Night instrument and Geometer's notebook themes with a toggle, the hairline interface, an accent on the newest construction, compass pinholes, and the two Codex review fixes from PR #2. 66 checks.
- **v4, Pass II**: Continuum with chapters and the lift animation, symmetry axes found from the geometry with snapping and the Metatron ghost, depth ink, and Auto rotate available in every view. 62 checks.
- **v3, Pass I**: the construction kernel and figure registry, lineage on hover, the Workings view, a 3D Metatron that collapses onto the 2D figure in plan, styling moved to CSS generated from one table (shared with the exported SVG), dimensions that measure the construction, and `tools/verify.js` as a 44-check pass/fail suite.

## Next

- **Parked:** generating a 13-node Metatron navigation from the kernel.
- **Ideas:** copies that turn to face the figure's centre; stellated solids (the stella octangula as one solid); a Tree of Life repeat.
- **Known issues:** in stencils, the slots at six-way junctions merge into thin wedges; they stay attached but are fragile.
