# Third-party notices

Felt & Forte · Windows x64 · 0.4.0-beta.1

## Interface, graphics, notation and sound

| Component | Local version or source | License |
|---|---|---|
| [svelte](svelte.txt) | 5.61.1 | MIT |
| [clsx](clsx.txt) | 2.1.1 | MIT |
| [devalue](devalue.txt) | 6.0.4 | MIT |
| [esm-env](esm-env.txt) | 1.2.2 | MIT |
| [Three.js](three.txt) | 0.180.0 | MIT |
| [OpenPiano hand animation and rendering](OpenPiano.txt) | OpenPiano Contributors, revision `e868211` | MIT |
| [Hand - Realistic](art.md#overhead-hands) | Dan Ulrich, Blender Studio Human Base Meshes v1.4.1, via OpenPiano | CC0 1.0 |
| [Lucide icons](@lucide-svelte.txt) | @lucide/svelte 1.94.0 | ISC and the accompanying Feather MIT notice |
| [Fraunces](@fontsource-fraunces.txt) | @fontsource/fraunces 5.2.9 | OFL-1.1 |
| [DM Sans](@fontsource-variable-dm-sans.txt) | @fontsource-variable/dm-sans 5.3.1 | OFL-1.1 |
| [Bravura](Bravura.txt) | Steinberg Media Technologies | OFL-1.1 |
| [Salamander Grand Piano v3](piano.md#house-grand) | Alexander Holm, MP3 distribution by Jan Forst | CC BY 3.0 |
| [Steinway B](piano.md#concert-grand) | Versilian Studios LLC, Versilian Community Sample Library | CC0 1.0 |
| [Fuchs & Möhr felt upright](piano.md#felt-piano) | Tom Guder, three-layer WAV collection | Public domain |
| [FreePats Upright Piano KW](piano.md#studio-upright) | Gonzalo and Roberto, Kawai upright, version 2022-02-21 | CC0 1.0 |
| [Wurlitzer EP200 Electric Piano](piano.md#electric-piano) | Greg Sullivan, v1.1, SFZ mapping by kinwie | CC BY 3.0 |
| [Concert applause](piano.md#optional-recital-applause) | Amada44, stereo edit of two excerpts | CC0 1.0 |

The Svelte notice and the three supporting JavaScript notices are verbatim copies from the installed packages. They include libraries referenced by Svelte’s runtime sources even where the bundler can remove unused code.

The [Three.js notice](three.txt) is a verbatim copy of `node_modules/three/LICENSE`. The [art notes](art.md) describe the hand model, animation, supplied paintings and generated studies.

## Native application

* [Rust package index](Rust.md) covers 239 exact external package versions in the release graph, including 149 on normal dependency paths and 90 additional build or procedural macro dependencies.
* [Local Rust notices](Rust-notices.md) groups 426 complete files and two marked source excerpts into 170 distinct texts. The package index identifies the source of each. Notices below the crate root include the Unicode tables in regex-syntax and the spin module in tracing-core.
* [Rust 1.98.1 standard library](Rust-standard-library.html) is the installed toolchain’s original notice document, including its own exceptions and third-party dependencies.
* [Bundled SQLite 3.54.1](Rust-notices.md#n170) includes the author’s disclaimer from the SQLite amalgamation. The Rust wrapper and bindings have separate entries in the package index.

<a id="gaps"></a>

## Additional upstream notices

Five crates omit a standalone license file from their published packages. The source links below use the revisions recorded in each crate’s `.cargo_vcs_info.json`.

| Rust package | Included notice | Source checked |
|---|---|---|
| alloc-stdlib 0.3.0 | [BSD-3-Clause · Dropbox, Inc.](alloc-stdlib-BSD.txt) | The [repository license](https://github.com/dropbox/rust-alloc-no-stdlib/blob/0a81fd6928ea3b33c8cd484aa4575d50ffb98012/LICENSE) matches [N007](Rust-notices.md#n007). |
| selectors 0.41.0 | [Source header](Rust-notices.md#n169) and [MPL-2.0](Rust-notices.md#n032) | The [Servo source](https://github.com/servo/stylo/blob/34d25f741765a0bdb894f8271852e633299352d8/selectors/lib.rs) identifies MPL-2.0. The included text matches [Mozilla’s plain-text license](https://www.mozilla.org/media/MPL/2.0/index.815ca599c9df.txt). |
| webview2-com 0.39.1 and webview2-com-sys 0.39.1 | [MIT · Bill Avery](webview2-rs-MIT.txt) | [Bindings repository license](https://github.com/wravery/webview2-rs/blob/edc2caf886175ccaebe86078c9cfe1ae2a187328/LICENSE) |
| webview2-com-macros 0.8.1 | [MIT · Bill Avery](webview2-rs-MIT.txt) | The [macro revision’s license](https://github.com/wravery/webview2-rs/blob/dffa41a8a46d3f5565eefbff2de57d38d399f158/LICENSE) is byte-identical to the bindings license. |

## Microsoft WebView2 static loader

The [MSVC bindings](https://github.com/wravery/webview2-rs/blob/edc2caf886175ccaebe86078c9cfe1ae2a187328/crates/bindings/src/lib.rs) link Microsoft’s x64 static loader. The [Microsoft.Web.WebView2 1.0.3800.47 SDK package](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3800.47) supplies the [Microsoft license](WebView2-LICENSE.txt) and [third-party notice](WebView2-NOTICE.txt). Both files are unmodified copies of the package’s `LICENSE.txt` and `NOTICE.txt`.

The [NuGet archive](https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3800.47/microsoft.web.webview2.1.0.3800.47.nupkg) contains `build/native/x64/WebView2LoaderStatic.lib`. Its 10,500,472 bytes match the library in webview2-com-sys 0.39.1 and the x64 release build directory. Its SHA-256 digest is `89c6b872783b8f6c3cedbff618adb42082d455c615453ae10cfc753f1e8f25d8`.

The [WebView2 Runtime](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution) is installed separately on Windows. The SDK version above identifies the loader used for this build.

## Inventory scope

Some manifests list choices where the cache contains only one text. The local copies provide the BSD notice for brotli-decompressor 6.4.2, CC0 for dunce 1.0.5 and MIT for ident_case 1.0.1. The original license expressions remain visible in the package index.

This inventory covers the build and bundled material listed above. Recheck it after changing the lockfiles, target platform, toolchain or bundled material.
