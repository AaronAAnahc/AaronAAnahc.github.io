---
id: fps-simulator
lang: en
title: "FPS Simulator"
subtitle: "A software-rendered 3D FPS in the terminal"
description: "A first-person shooter rendered entirely in a Linux terminal with a from-scratch software rasterizer — no graphics API."
github: "https://github.com/JamesLiu12/FPS-Simulator"
tech: "C"
cover: "/projects/fps-simulator/cover.svg"
order: 2
---

FPS Simulator (titled *Nova Impact* in-game) is a 3D first-person shooter that runs in a terminal. Its defining trait: **no graphics API** — no OpenGL, no Vulkan, no engine. Every frame is drawn pixel-by-pixel by a software rasterizer built from scratch, then rendered as Unicode block characters in the terminal.

## Gameplay video

<iframe class="demo-player" title="Nova Impact gameplay on YouTube" src="https://www.youtube-nocookie.com/embed/m_aUEYn7DxA" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>

## Why

This was freshman year, before AI-assisted coding was a thing — nobody thought a 3D game in a terminal was even feasible. That very impossibility is what made it feel cool and worth the challenge. So we built it from scratch: reimplementing the GPU's rendering pipeline on the CPU and wrapping it into a complete FPS, with the modelling, rendering, collision and gameplay all written ourselves.

## The rendering pipeline

This is the heart of the project, covering the major stages of a programmable GPU pipeline.

### Coordinate transforms and perspective projection

Rendering starts by transforming 3D vertices onto the screen. `canvas.c` implements a full three-stage transform chain:

```
world --ProjectFromWorldToCamera--> camera --ProjectFromCameraToScreen--> screen
```

- **View transform**: `Canvas_ProjectFromWorldToCamera` moves vertices from world space into camera space (translation + inverse rotation).
- **Perspective projection**: `Canvas_ProjectFromCameraToScreen` uses the standard pinhole camera model, applying the perspective divide `x' = x * (scale_factor / z)`, where `scale_factor = width/2 / tan(FOV/2)` is derived from the field of view and the canvas width (default FOV is 90°).
- The camera itself is a `Transform` with a parent, attached to the player for a first-person view.

### View-frustum clipping

Triangles crossing the screen edge are the classic source of rasterizer bugs. `Canvas_DrawTriangle` handles them in full:

- The frustum is defined by 4 boundary rays (`view_rays`) and 4 side planes (`view_planes`).
- For each triangle it collects three kinds of in-view projection points: **original vertices**, **edge–plane intersections**, and **face–ray intersections**.
- The points are sorted by angle into a convex polygon in screen space, then decomposed into a **triangle fan** for rasterization.
- This is essentially Sutherland–Hodgman-style homogeneous clipping, correctly handling the "triangle partially off-screen" case.

### Barycentric rasterization

- A **same-side cross-product test** (`Triangle_IsPointInTriangle2D`) decides whether a pixel lies inside the triangle.
- A per-pixel **bounding box** narrows the scan range and cuts wasted iteration.
- The framebuffer is a **1D array** indexing 2D pixels (`index = y * width + x`), reducing indexing overhead.

### Z-buffer and perspective-correct interpolation

- `Canvas` keeps `vram_depth` (a `double` depth buffer) and `vram_tag` (pixel labels); `vram_write` compares depths and only writes the nearer fragment — the standard Z-buffer algorithm.
- **Perspective-correct interpolation** is the easiest thing to get wrong in a soft rasterizer: linearly interpolating depth after projection distorts under perspective. `Triangle_PerspectiveCorrectInterpolation` computes screen-space barycentrics `(alpha, beta, gamma)`, then recovers the correct depth via `1 / (alpha/A.z + beta/B.z + gamma/C.z)` — the very reason perspective interpolation uses `1/z`.

## Collision detection

The collision system uses **oriented bounding boxes (OBB)** rather than the more common axis-aligned boxes (AABB). The difference: an AABB can only sit axis-aligned and stops fitting once the object rotates, whereas an OBB rotates with the object and wraps it tightly.

An OBB's data structure is simple — `struct CollideBox { struct Transform transform; struct Vector3 halfSize; }`:

- `transform` gives the box its position and orientation (it can rotate freely);
- `halfSize` holds the three half-extents (`length/2, height/2, width/2`); the 8 vertices are the centre plus every `±halfSize` combination along the three local axes.

### OBB vs OBB: the Separating Axis Theorem (SAT)

Whether two OBBs overlap is decided by `CollideBox_IsCollide` using **SAT (Separating Axis Theorem)**. The core idea:

> If two convex shapes don't intersect, there exists an axis (a separating axis) whose projections of the two shapes don't overlap; conversely, finding such an axis immediately proves "no collision".

![SAT separating axis](/projects/fps-simulator/sat-separating-axis.en.svg)

For OBBs, you only need to check **15 candidate axes**:

- A's 3 local axes + B's 3 local axes;
- The 9 axes from their pairwise cross products (3 × 3).

For each axis, compare the centre distance against the sum of the two boxes' projected radii — `hasSeparatingAxis` returns "separated" when `fabs(dot(posDiff, axis)) > sum of radii`. If projections separate on any single axis, the boxes don't collide. This correctly handles rotated boxes of **any size and orientation**.

### Ray–OBB intersection

`CollideBox_RayDistance` answers "how far does a ray travel before hitting the box" — the basis for shooting and enemy line-of-sight:

![Ray–OBB](/projects/fps-simulator/ray-obb.en.svg)

- Split the box's 6 faces into 12 triangles;
- For each face, solve the ray–plane intersection with **Gaussian elimination** (`Plane_LineIntersection`);
- Verify the hit lies inside the triangle and in the ray's forward direction, then return the nearest distance (infinity on a miss).

In the game, each of an enemy's `head/body/leg` carries an OBB; shooting casts the player's `facing` ray against them to tell which part was hit, then applies the matching damage multiplier.

## Scene graph and math library

- **Hierarchical Transforms**: `Transform` supports parent–child nesting (`father`/`list_child`); `Transform_UpdateGlobal` recursively folds in the parent's translation/rotation/scale to compute the global matrix and position — the same scene-graph model as Unity/Godot. Each `Object` carries `Mesh + Transform + Tag + CollideBox[]`; an enemy is composed of nested `head/body/leg` child objects.
- **A from-scratch math library**: vectors (dot/cross product, normalize, distance), matrices (multiplication, Euler ↔ rotation-matrix conversion with a gimbal-lock degenerate branch), and line/plane/segment intersection (Gaussian elimination). A shared `EPSILON` comparison avoids divide-by-zero and precision jitter.

## Models and assets

Every mesh in the game (walls, enemies, floor, the end gate) is a standard `.obj` model — vertices recorded as `v x y z`, faces as `f ...`. They're all modelled and exported in Blender, then converted into C mesh code the engine can load directly: Blender modelling → conversion → in-game loading.

## Game systems

- **AI perception**: enemies use Ray–OBB to check whether a wall blocks their view of the player (`Scene_MinDistanceWall`, a line-of-sight test), so they don't chase what they can't see. They attack once in range, with a random critical hit.
- **Shooting**: the player's `facing` vector plus a Ray–OBB hit test, distinguishing head/body/leg (different tags → different damage multipliers).
- **Frame loop**: `Runner_Run` drives movement/cooldowns/regen with `delta_time` (timed via `gettimeofday`), controls frame rate with `usleep`, and keeps logic separate from rendering.
- **Random generation**: enemies spawn randomly within `RegionSquare` areas, with a `do-while` re-sample that avoids spawning inside walls or other enemies.
- **Generic container**: `ArrayList` is a generic dynamic array via `void*` + `element_size`, auto-growing (capacity ×2).
- **Cross-platform**: `#ifdef __linux__ / _WIN32` support; on Linux, non-canonical `termios` mode + `poll` give non-blocking keyboard input, and signal handling restores the terminal on Ctrl-C.

## Gameplay and controls

The game is set in the distant-future world of NOVA (*Neo Octopus Variant AI*). You play a mysterious practitioner who wakes up on NOVA, fighting off digital lifeforms called *creepers* while searching for a way back to Earth and uncovering the truth of the android company *Artificial Infinity*.

- 5 weapons (AK47 / P1999 / Razor_ELEC / X_114514 / MOSS), each with its own feel and stats;
- Three difficulty levels;
- Besides the normal ending, there's a hidden true ending (the wall behind your spawn can actually be broken...).

Controls: `W/A/S/D` rotate the view, arrow keys move, `R` reloads, `F` fires, `ESC` pauses. A terminal size of at least 200×75 is recommended.

## Known limitations and reflection

Limited by time and expertise, some parts of the project aren't as polished as they could be; looking back, there's plenty we'd improve:

- **Performance**: per-pixel CPU scanning and repeated `malloc/free` per triangle each frame leave lots of room for caching and reuse; backface culling and a BVH would speed up collision and occlusion queries.
- **Numerics**: adding Euler angles directly risks gimbal lock under extreme rotations; production engines use quaternions.
- **Memory**: manual `malloc/free` throughout, and some destructors don't free the struct itself, so there are leak hazards.
- **Output**: character rendering is low-resolution, but every pipeline stage is complete and correct.

## Links

- [GitHub repository](https://github.com/JamesLiu12/FPS-Simulator)
- [Demo video (bilibili)](https://www.bilibili.com/video/BV1FX4y127Eu)
- [Demo video (YouTube)](https://www.youtube.com/watch?v=m_aUEYn7DxA)
