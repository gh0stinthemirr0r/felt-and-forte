# Felt & Forte artwork

Felt & Forte 0.4.0-beta.1 for Windows. The hand model and animation code have separate terms below. No separate reuse license is supplied for the other artwork.

## Supplied artwork

The grand on Home, the listeners during the recital and the audience after release use the supplied paintings from the design package (01, 05, 02 respectively). Their application copies are `grand-ref.png`, `listening-ref.png` and `audience-ref.png`.

## Generated studies

The threshold, marble, grand, house and wings images are generated visual studies from the design phase, bundled under `public/art`. The interface draws the piano keys, notation, finger indicators and metal inlays.

## Overhead hands

Felt & Forte uses the hand mesh and portions of the motion and rendering code from [OpenPiano, revision e868211](https://github.com/qiao/openpiano/tree/e868211014a4e4963b6491fc2f164488f46d2d39).

- **Model.** `public/art/openpiano/hand.dat` is an unmodified copy of OpenPiano’s `public/stage/hand.dat`. The [upstream credits](https://github.com/qiao/openpiano/blob/e868211014a4e4963b6491fc2f164488f46d2d39/public/stage/credits.txt) identify the starting mesh as *Hand - Realistic* by Dan Ulrich, [Blender Studio Human Base Meshes](https://www.blender.org/download/demo-files/#assets) v1.4.1, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). OpenPiano added the skeleton, skin weights, surface detail and motion. The left hand mirrors the right.
- **Animation and rendering.** Copyright (c) 2026 OpenPiano Contributors, [MIT License](OpenPiano.txt). The files in `src/hands/openpiano/` adapt OpenPiano’s `packages/motion/src` and `packages/stage/src` for an overhead [Three.js](three.txt) view with selectable skin tones. Felt & Forte assigns fingers from live notes and lesson cues and drives the rig as keys go down and come back up.

### Earlier illustrations

Earlier development captures used the [LibHand 3D Hand Model and texture](https://www.libhand.org/license.html) by Marin Šarić. Copyright (c) 2011, Marin Saric, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). That prototype adjusted mesh seams, joint pivots and skin weights and added generated skin detail.

## Black marble

Built-in image generation, text to image, opaque background. Saved in `public/art/nero.png`. The final prompt was

> Single premium black marble material texture to use behind the menus of a luxury piano conservatory application. Landscape 16:10. Orthographic, flat-on view, frame completely filled by just one continuous polished Nero Marquina black marble slab. Natural almost-black ebony and deep very dark neutral plum ink stone, gentle smoky depth, faint fine crystalline veins of muted grey and a few restrained, hair-thin warm rose gold copper mineral seams, especially around the lateral edges, top left and bottom right. True luxurious black marble visible but very low contrast across most of the slab. Vast clean dark negative space for text in the center. EVEN diffuse flat lighting, no frame, no geometric shapes, no banding, avoid any gold splatter, no lettering, no border, no reflections of objects, no interface, no vignetting. Real photographic surface detail.
