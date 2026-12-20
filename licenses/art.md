# Felt & Forte artwork

Felt & Forte 0.3.0 Beta 1 for Windows. The application bundles local artwork. No standalone license for reuse of the artwork is supplied.

## Supplied artwork

The grand on Home, the listeners during the recital and the audience after release use the supplied paintings from the design package (01, 05, 02 respectively). Their application copies are `grand-ref.png`, `listening-ref.png` and `audience-ref.png`.

## Generated studies

The threshold, marble, grand, house, wings, guide, deep and light images are generated visual studies from the design phase, bundled under `public/art`. The interface draws the piano keys, notation, finger indicators and metal inlays.

## Overhead hands

Amara, Julian and Sofia use `deep.png`, `guide.png` and `light.png` respectively as skin textures and chooser previews. The [hand geometry](https://github.com/gh0stinthemirr0r/felt-and-forte/blob/v0.3.0-beta.1/src/hands/anatomy.ts) and [joint positions](https://github.com/gh0stinthemirr0r/felt-and-forte/blob/v0.3.0-beta.1/src/hands/pose.ts) are generated locally. [Three.js](three.txt) renders both hands under an overhead view. Poses illustrate suggested or estimated fingering. No camera images or recordings of the player are used.

## Black marble

Built-in image generation, text to image, opaque background. Saved in `public/art/nero.png`. The final prompt was

> Single premium black marble material texture to use behind the menus of a luxury piano conservatory application. Landscape 16:10. Orthographic, flat-on view, frame completely filled by just one continuous polished Nero Marquina black marble slab. Natural almost-black ebony and deep very dark neutral plum ink stone, gentle smoky depth, faint fine crystalline veins of muted grey and a few restrained, hair-thin warm rose gold copper mineral seams, especially around the lateral edges, top left and bottom right. True luxurious black marble visible but very low contrast across most of the slab. Vast clean dark negative space for text in the center. EVEN diffuse flat lighting, no frame, no geometric shapes, no banding, avoid any gold splatter, no lettering, no border, no reflections of objects, no interface, no vignetting. Real photographic surface detail.
