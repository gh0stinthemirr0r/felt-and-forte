# Rust dependencies for Felt & Forte

[Notice index](README.md) · [Collected texts](Rust-notices.md) · [Additional notices](README.md#gaps) · [Rust standard library](Rust-standard-library.html)

The Windows x64 build of 0.4.0-beta.1 uses Rust 1.98.1 with the MSVC target and the default features in the application manifest. The local frozen Cargo graph and the release dependency files agree on **239 external package versions**. The snapshot excludes inactive platforms, development-only dependencies and the application's own code.

* **Normal** covers 149 versions reached through normal edges without procedural macros.
* **Build** adds 90 versions reached only through build scripts or procedural macros. The inventory includes these as a precaution. Graph membership alone does not establish that a particular function survives linking.

Names link to the corresponding published package versions for provenance. The license column follows each cached Cargo manifest, including original slash notation. Notice numbers link to complete local files or labeled source excerpts. The notices from the Rust toolchain are indexed separately.

| Package | Version | Graph | Declared license | Local notice |
|---|---|---|---|---|
| [adler2](https://crates.io/crates/adler2/2.0.1) | 2.0.1 | Build | 0BSD OR MIT OR Apache-2.0 | [N001](Rust-notices.md#n001) [N002](Rust-notices.md#n002) [N003](Rust-notices.md#n003) |
| [aho-corasick](https://crates.io/crates/aho-corasick/1.1.5) | 1.1.5 | Normal | Unlicense OR MIT | [N004](Rust-notices.md#n004) [N005](Rust-notices.md#n005) [N006](Rust-notices.md#n006) |
| [alloc-no-stdlib](https://crates.io/crates/alloc-no-stdlib/3.0.0) | 3.0.0 | Normal | BSD-3-Clause | [N007](Rust-notices.md#n007) |
| [alloc-stdlib](https://crates.io/crates/alloc-stdlib/0.3.0) | 0.3.0 | Normal | BSD-3-Clause | [Dropbox BSD](alloc-stdlib-BSD.txt) · [N007](Rust-notices.md#n007) |
| [anyhow](https://crates.io/crates/anyhow/1.0.105) | 1.0.105 | Normal | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [base64](https://crates.io/crates/base64/0.23.1) | 0.23.1 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N010](Rust-notices.md#n010) |
| [bit-set](https://crates.io/crates/bit-set/0.11.1) | 0.11.1 | Build | Apache-2.0 OR MIT | [N011](Rust-notices.md#n011) [N012](Rust-notices.md#n012) |
| [bit-vec](https://crates.io/crates/bit-vec/0.10.2) | 0.10.2 | Build | Apache-2.0 OR MIT | [N011](Rust-notices.md#n011) [N012](Rust-notices.md#n012) |
| [bitflags](https://crates.io/crates/bitflags/2.13.2) | 2.13.2 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N013](Rust-notices.md#n013) |
| [block-buffer](https://crates.io/crates/block-buffer/0.10.4) | 0.10.4 | Normal | MIT OR Apache-2.0 | [N014](Rust-notices.md#n014) [N015](Rust-notices.md#n015) |
| [block-buffer](https://crates.io/crates/block-buffer/0.12.2) | 0.12.2 | Build | MIT OR Apache-2.0 | [N014](Rust-notices.md#n014) [N016](Rust-notices.md#n016) |
| [brotli](https://crates.io/crates/brotli/9.1.6) | 9.1.6 | Normal | BSD-3-Clause AND MIT | [N007](Rust-notices.md#n007) [N017](Rust-notices.md#n017) |
| [brotli-decompressor](https://crates.io/crates/brotli-decompressor/6.4.2) | 6.4.2 | Normal | BSD-3-Clause/MIT | [N007](Rust-notices.md#n007) |
| [byteorder](https://crates.io/crates/byteorder/1.5.1) | 1.5.1 | Build | Unlicense OR MIT | [N004](Rust-notices.md#n004) [N005](Rust-notices.md#n005) [N006](Rust-notices.md#n006) |
| [bytes](https://crates.io/crates/bytes/1.12.2) | 1.12.2 | Normal | MIT | [N018](Rust-notices.md#n018) |
| [camino](https://crates.io/crates/camino/1.2.6) | 1.2.6 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N003](Rust-notices.md#n003) |
| [cargo-platform](https://crates.io/crates/cargo-platform/0.3.3) | 0.3.3 | Build | MIT OR Apache-2.0 | [N002](Rust-notices.md#n002) [N003](Rust-notices.md#n003) |
| [cargo_metadata](https://crates.io/crates/cargo_metadata/0.23.1) | 0.23.1 | Build | MIT | [N003](Rust-notices.md#n003) |
| [cargo_toml](https://crates.io/crates/cargo_toml/1.0.1) | 1.0.1 | Build | Apache-2.0 OR MIT | [N019](Rust-notices.md#n019) |
| [cc](https://crates.io/crates/cc/1.14.0) | 1.14.0 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N020](Rust-notices.md#n020) |
| [cfb](https://crates.io/crates/cfb/0.14.0) | 0.14.0 | Normal | MIT | [N021](Rust-notices.md#n021) |
| [cfg-if](https://crates.io/crates/cfg-if/1.0.5) | 1.0.5 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N020](Rust-notices.md#n020) |
| [const-oid](https://crates.io/crates/const-oid/0.10.3) | 0.10.3 | Build | Apache-2.0 OR MIT | [N014](Rust-notices.md#n014) [N022](Rust-notices.md#n022) |
| [cookie](https://crates.io/crates/cookie/0.18.4) | 0.18.4 | Normal | MIT OR Apache-2.0 | [N023](Rust-notices.md#n023) [N024](Rust-notices.md#n024) |
| [cpufeatures](https://crates.io/crates/cpufeatures/0.2.17) | 0.2.17 | Normal | MIT OR Apache-2.0 | [N014](Rust-notices.md#n014) [N025](Rust-notices.md#n025) |
| [cpufeatures](https://crates.io/crates/cpufeatures/0.3.2) | 0.3.2 | Build | MIT OR Apache-2.0 | [N014](Rust-notices.md#n014) [N022](Rust-notices.md#n022) |
| [crc32fast](https://crates.io/crates/crc32fast/1.5.6) | 1.5.6 | Build | MIT OR Apache-2.0 | [N026](Rust-notices.md#n026) [N027](Rust-notices.md#n027) |
| [crossbeam-channel](https://crates.io/crates/crossbeam-channel/0.5.17) | 0.5.17 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N028](Rust-notices.md#n028) [N029](Rust-notices.md#n029) |
| [crossbeam-utils](https://crates.io/crates/crossbeam-utils/0.8.23) | 0.8.23 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N028](Rust-notices.md#n028) |
| [crypto-common](https://crates.io/crates/crypto-common/0.1.7) | 0.1.7 | Normal | MIT OR Apache-2.0 | [N014](Rust-notices.md#n014) [N030](Rust-notices.md#n030) |
| [crypto-common](https://crates.io/crates/crypto-common/0.2.2) | 0.2.2 | Build | MIT OR Apache-2.0 | [N014](Rust-notices.md#n014) [N031](Rust-notices.md#n031) |
| [cssparser](https://crates.io/crates/cssparser/0.38.0) | 0.38.0 | Build | MPL-2.0 | [N032](Rust-notices.md#n032) |
| [cssparser-macros](https://crates.io/crates/cssparser-macros/0.7.1) | 0.7.1 | Build | MPL-2.0 | [N032](Rust-notices.md#n032) |
| [ctor](https://crates.io/crates/ctor/1.0.15) | 1.0.15 | Normal | Apache-2.0 OR MIT | [N033](Rust-notices.md#n033) [N034](Rust-notices.md#n034) |
| [darling](https://crates.io/crates/darling/0.24.1) | 0.24.1 | Build | MIT | [N035](Rust-notices.md#n035) |
| [darling_core](https://crates.io/crates/darling_core/0.24.1) | 0.24.1 | Build | MIT | [N035](Rust-notices.md#n035) |
| [darling_macro](https://crates.io/crates/darling_macro/0.24.1) | 0.24.1 | Build | MIT | [N035](Rust-notices.md#n035) |
| [deranged](https://crates.io/crates/deranged/0.5.9) | 0.5.9 | Normal | MIT OR Apache-2.0 | [N036](Rust-notices.md#n036) [N037](Rust-notices.md#n037) |
| [derive_more](https://crates.io/crates/derive_more/2.1.1) | 2.1.1 | Build | MIT | [N038](Rust-notices.md#n038) |
| [derive_more-impl](https://crates.io/crates/derive_more-impl/2.1.1) | 2.1.1 | Build | MIT | [N038](Rust-notices.md#n038) |
| [digest](https://crates.io/crates/digest/0.10.7) | 0.10.7 | Normal | MIT OR Apache-2.0 | [N014](Rust-notices.md#n014) [N039](Rust-notices.md#n039) |
| [digest](https://crates.io/crates/digest/0.11.3) | 0.11.3 | Build | MIT OR Apache-2.0 | [N014](Rust-notices.md#n014) [N040](Rust-notices.md#n040) |
| [dirs](https://crates.io/crates/dirs/7.0.0) | 7.0.0 | Normal | MIT OR Apache-2.0 | [N041](Rust-notices.md#n041) [N042](Rust-notices.md#n042) |
| [dirs-sys](https://crates.io/crates/dirs-sys/0.5.0) | 0.5.0 | Normal | MIT OR Apache-2.0 | [N041](Rust-notices.md#n041) [N042](Rust-notices.md#n042) |
| [displaydoc](https://crates.io/crates/displaydoc/0.2.7) | 0.2.7 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N003](Rust-notices.md#n003) |
| [dom_query](https://crates.io/crates/dom_query/0.30.0) | 0.30.0 | Build | MIT | [N043](Rust-notices.md#n043) |
| [dpi](https://crates.io/crates/dpi/0.1.2) | 0.1.2 | Normal | Apache-2.0 AND MIT | [N044](Rust-notices.md#n044) [N045](Rust-notices.md#n045) |
| [dtoa](https://crates.io/crates/dtoa/1.0.11) | 1.0.11 | Build | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [dtoa-short](https://crates.io/crates/dtoa-short/0.3.5) | 0.3.5 | Build | MPL-2.0 | [N046](Rust-notices.md#n046) |
| [dunce](https://crates.io/crates/dunce/1.0.5) | 1.0.5 | Normal | CC0-1.0 OR MIT-0 OR Apache-2.0 | [N047](Rust-notices.md#n047) |
| [dyn-clone](https://crates.io/crates/dyn-clone/1.0.20) | 1.0.20 | Build | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [embed-resource](https://crates.io/crates/embed-resource/3.0.12) | 3.0.12 | Build | MIT | [N048](Rust-notices.md#n048) |
| [equivalent](https://crates.io/crates/equivalent/1.0.3) | 1.0.3 | Normal | Apache-2.0 OR MIT | [N009](Rust-notices.md#n009) [N049](Rust-notices.md#n049) |
| [erased-serde](https://crates.io/crates/erased-serde/0.4.12) | 0.4.12 | Normal | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [fallible-iterator](https://crates.io/crates/fallible-iterator/0.3.0) | 0.3.0 | Normal | MIT/Apache-2.0 | [N026](Rust-notices.md#n026) [N050](Rust-notices.md#n050) |
| [fallible-streaming-iterator](https://crates.io/crates/fallible-streaming-iterator/0.1.9) | 0.1.9 | Normal | MIT/Apache-2.0 | [N026](Rust-notices.md#n026) [N051](Rust-notices.md#n051) |
| [fastrand](https://crates.io/crates/fastrand/2.5.0) | 2.5.0 | Normal | Apache-2.0 OR MIT | [N009](Rust-notices.md#n009) [N003](Rust-notices.md#n003) |
| [fdeflate](https://crates.io/crates/fdeflate/0.3.7) | 0.3.7 | Build | MIT OR Apache-2.0 | [N052](Rust-notices.md#n052) [N053](Rust-notices.md#n053) |
| [find-msvc-tools](https://crates.io/crates/find-msvc-tools/0.1.18) | 0.1.18 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N020](Rust-notices.md#n020) |
| [flate2](https://crates.io/crates/flate2/1.1.11) | 1.1.11 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N054](Rust-notices.md#n054) |
| [fnv](https://crates.io/crates/fnv/1.0.7) | 1.0.7 | Normal | Apache-2.0 / MIT | [N009](Rust-notices.md#n009) [N055](Rust-notices.md#n055) |
| [foldhash](https://crates.io/crates/foldhash/0.2.0) | 0.2.0 | Normal | Zlib | [N056](Rust-notices.md#n056) |
| [form_urlencoded](https://crates.io/crates/form_urlencoded/1.2.3) | 1.2.3 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N057](Rust-notices.md#n057) |
| [generic-array](https://crates.io/crates/generic-array/0.14.7) | 0.14.7 | Normal | MIT | [N058](Rust-notices.md#n058) |
| [getrandom](https://crates.io/crates/getrandom/0.3.4) | 0.3.4 | Normal | MIT OR Apache-2.0 | [N059](Rust-notices.md#n059) [N060](Rust-notices.md#n060) |
| [getrandom](https://crates.io/crates/getrandom/0.4.4) | 0.4.4 | Normal | MIT OR Apache-2.0 | [N059](Rust-notices.md#n059) [N061](Rust-notices.md#n061) |
| [glob](https://crates.io/crates/glob/0.3.4) | 0.3.4 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N013](Rust-notices.md#n013) |
| [hashbrown](https://crates.io/crates/hashbrown/0.17.2) | 0.17.2 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N062](Rust-notices.md#n062) |
| [hashlink](https://crates.io/crates/hashlink/0.12.2) | 0.12.2 | Normal | MIT OR Apache-2.0 | [N063](Rust-notices.md#n063) [N064](Rust-notices.md#n064) |
| [heck](https://crates.io/crates/heck/0.5.0) | 0.5.0 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N065](Rust-notices.md#n065) |
| [html5ever](https://crates.io/crates/html5ever/0.40.1) | 0.40.1 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N066](Rust-notices.md#n066) |
| [http](https://crates.io/crates/http/1.6.0) | 1.6.0 | Normal | MIT OR Apache-2.0 | [N067](Rust-notices.md#n067) [N068](Rust-notices.md#n068) |
| [hybrid-array](https://crates.io/crates/hybrid-array/0.4.16) | 0.4.16 | Build | MIT OR Apache-2.0 | [N014](Rust-notices.md#n014) [N069](Rust-notices.md#n069) |
| [ico](https://crates.io/crates/ico/0.6.0) | 0.6.0 | Build | MIT | [N070](Rust-notices.md#n070) |
| [icu_collections](https://crates.io/crates/icu_collections/2.4.0) | 2.4.0 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [icu_locale_core](https://crates.io/crates/icu_locale_core/2.4.0) | 2.4.0 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [icu_normalizer](https://crates.io/crates/icu_normalizer/2.4.0) | 2.4.0 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [icu_normalizer_data](https://crates.io/crates/icu_normalizer_data/2.4.0) | 2.4.0 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [icu_properties](https://crates.io/crates/icu_properties/2.4.0) | 2.4.0 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [icu_properties_data](https://crates.io/crates/icu_properties_data/2.4.0) | 2.4.0 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [icu_provider](https://crates.io/crates/icu_provider/2.4.0) | 2.4.0 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [ident_case](https://crates.io/crates/ident_case/1.0.1) | 1.0.1 | Build | MIT/Apache-2.0 | [N072](Rust-notices.md#n072) |
| [idna](https://crates.io/crates/idna/1.1.0) | 1.1.0 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N073](Rust-notices.md#n073) |
| [idna_adapter](https://crates.io/crates/idna_adapter/1.2.2) | 1.2.2 | Normal | Apache-2.0 OR MIT | [N009](Rust-notices.md#n009) [N074](Rust-notices.md#n074) |
| [indexmap](https://crates.io/crates/indexmap/2.15.0) | 2.15.0 | Normal | Apache-2.0 OR MIT | [N009](Rust-notices.md#n009) [N075](Rust-notices.md#n075) |
| [infer](https://crates.io/crates/infer/0.22.0) | 0.22.0 | Normal | MIT | [N076](Rust-notices.md#n076) |
| [itoa](https://crates.io/crates/itoa/1.0.19) | 1.0.19 | Normal | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [json-patch](https://crates.io/crates/json-patch/5.0.0) | 5.0.0 | Normal | MIT/Apache-2.0 | [N077](Rust-notices.md#n077) [N078](Rust-notices.md#n078) |
| [jsonptr](https://crates.io/crates/jsonptr/0.8.2) | 0.8.2 | Normal | MIT OR Apache-2.0 | [N079](Rust-notices.md#n079) [N080](Rust-notices.md#n080) |
| [keyboard-types](https://crates.io/crates/keyboard-types/0.8.3) | 0.8.3 | Normal | MIT OR Apache-2.0 | [N081](Rust-notices.md#n081) [N082](Rust-notices.md#n082) |
| [libc](https://crates.io/crates/libc/0.2.192) | 0.2.192 | Normal | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N083](Rust-notices.md#n083) |
| [libsqlite3-sys](https://crates.io/crates/libsqlite3-sys/0.39.1) | 0.39.1 | Normal | MIT | [N084](Rust-notices.md#n084) [N170](Rust-notices.md#n170) |
| [litemap](https://crates.io/crates/litemap/0.8.3) | 0.8.3 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [lock_api](https://crates.io/crates/lock_api/0.4.14) | 0.4.14 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N085](Rust-notices.md#n085) |
| [log](https://crates.io/crates/log/0.4.35) | 0.4.35 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N013](Rust-notices.md#n013) |
| [markup5ever](https://crates.io/crates/markup5ever/0.40.0) | 0.40.0 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N066](Rust-notices.md#n066) |
| [memchr](https://crates.io/crates/memchr/2.8.4) | 2.8.4 | Normal | Unlicense OR MIT | [N004](Rust-notices.md#n004) [N005](Rust-notices.md#n005) [N006](Rust-notices.md#n006) |
| [mime](https://crates.io/crates/mime/0.3.18) | 0.3.18 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N086](Rust-notices.md#n086) |
| [miniz_oxide](https://crates.io/crates/miniz_oxide/0.8.9) | 0.8.9 | Build | MIT OR Zlib OR Apache-2.0 | [N087](Rust-notices.md#n087) [N052](Rust-notices.md#n052) [N088](Rust-notices.md#n088) [N089](Rust-notices.md#n089) |
| [miniz_oxide](https://crates.io/crates/miniz_oxide/0.9.1) | 0.9.1 | Build | MIT OR Zlib OR Apache-2.0 | [N087](Rust-notices.md#n087) [N052](Rust-notices.md#n052) [N088](Rust-notices.md#n088) [N089](Rust-notices.md#n089) |
| [mio](https://crates.io/crates/mio/1.2.6) | 1.2.6 | Normal | MIT | [N090](Rust-notices.md#n090) |
| [muda](https://crates.io/crates/muda/0.22.3) | 0.22.3 | Normal | Apache-2.0 OR MIT | [N009](Rust-notices.md#n009) [N091](Rust-notices.md#n091) [N092](Rust-notices.md#n092) |
| [new_debug_unreachable](https://crates.io/crates/new_debug_unreachable/1.0.6) | 1.0.6 | Build | MIT | [N093](Rust-notices.md#n093) |
| [num-conv](https://crates.io/crates/num-conv/0.2.2) | 0.2.2 | Normal | MIT OR Apache-2.0 | [N052](Rust-notices.md#n052) [N094](Rust-notices.md#n094) |
| [once_cell](https://crates.io/crates/once_cell/1.21.4) | 1.21.4 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N003](Rust-notices.md#n003) |
| [option-ext](https://crates.io/crates/option-ext/0.2.0) | 0.2.0 | Normal | MPL-2.0 | [N095](Rust-notices.md#n095) |
| [parking_lot](https://crates.io/crates/parking_lot/0.12.5) | 0.12.5 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N085](Rust-notices.md#n085) |
| [parking_lot_core](https://crates.io/crates/parking_lot_core/0.9.12) | 0.9.12 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N085](Rust-notices.md#n085) |
| [percent-encoding](https://crates.io/crates/percent-encoding/2.3.2) | 2.3.2 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N073](Rust-notices.md#n073) |
| [phf](https://crates.io/crates/phf/0.14.0) | 0.14.0 | Normal | MIT | [N096](Rust-notices.md#n096) |
| [phf_codegen](https://crates.io/crates/phf_codegen/0.14.0) | 0.14.0 | Build | MIT | [N096](Rust-notices.md#n096) |
| [phf_generator](https://crates.io/crates/phf_generator/0.14.0) | 0.14.0 | Build | MIT | [N096](Rust-notices.md#n096) |
| [phf_macros](https://crates.io/crates/phf_macros/0.14.0) | 0.14.0 | Build | MIT | [N096](Rust-notices.md#n096) |
| [phf_shared](https://crates.io/crates/phf_shared/0.14.0) | 0.14.0 | Normal | MIT | [N096](Rust-notices.md#n096) |
| [pin-project-lite](https://crates.io/crates/pin-project-lite/0.2.19) | 0.2.19 | Normal | Apache-2.0 OR MIT | [N052](Rust-notices.md#n052) [N003](Rust-notices.md#n003) |
| [pkg-config](https://crates.io/crates/pkg-config/0.3.34) | 0.3.34 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N020](Rust-notices.md#n020) |
| [plist](https://crates.io/crates/plist/1.10.5) | 1.10.5 | Normal | MIT | [N097](Rust-notices.md#n097) |
| [png](https://crates.io/crates/png/0.18.1) | 0.18.1 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N098](Rust-notices.md#n098) |
| [potential_utf](https://crates.io/crates/potential_utf/0.1.6) | 0.1.6 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [powerfmt](https://crates.io/crates/powerfmt/0.2.1) | 0.2.1 | Normal | MIT OR Apache-2.0 | [N099](Rust-notices.md#n099) [N100](Rust-notices.md#n100) |
| [precomputed-hash](https://crates.io/crates/precomputed-hash/0.1.1) | 0.1.1 | Build | MIT | [N101](Rust-notices.md#n101) |
| [proc-macro2](https://crates.io/crates/proc-macro2/1.0.107) | 1.0.107 | Build | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [quick-xml](https://crates.io/crates/quick-xml/0.42.0) | 0.42.0 | Normal | MIT | [N102](Rust-notices.md#n102) |
| [quote](https://crates.io/crates/quote/1.0.47) | 1.0.47 | Build | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [raw-window-handle](https://crates.io/crates/raw-window-handle/0.6.2) | 0.6.2 | Normal | MIT OR Apache-2.0 OR Zlib | [N052](Rust-notices.md#n052) [N103](Rust-notices.md#n103) [N104](Rust-notices.md#n104) |
| [regex](https://crates.io/crates/regex/1.13.2) | 1.13.2 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N013](Rust-notices.md#n013) |
| [regex-automata](https://crates.io/crates/regex-automata/0.4.19) | 0.4.19 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N013](Rust-notices.md#n013) |
| [regex-syntax](https://crates.io/crates/regex-syntax/0.8.12) | 0.8.12 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N013](Rust-notices.md#n013) [N105](Rust-notices.md#n105) |
| [rusqlite](https://crates.io/crates/rusqlite/0.41.0) | 0.41.0 | Normal | MIT | [N084](Rust-notices.md#n084) |
| [rustc-hash](https://crates.io/crates/rustc-hash/2.1.5) | 2.1.5 | Build | Apache-2.0 OR MIT | [N106](Rust-notices.md#n106) [N107](Rust-notices.md#n107) |
| [rustc_version](https://crates.io/crates/rustc_version/0.4.1) | 0.4.1 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N085](Rust-notices.md#n085) |
| [same-file](https://crates.io/crates/same-file/1.0.6) | 1.0.6 | Normal | Unlicense/MIT | [N004](Rust-notices.md#n004) [N108](Rust-notices.md#n108) [N006](Rust-notices.md#n006) |
| [schemars](https://crates.io/crates/schemars/0.8.22) | 0.8.22 | Build | MIT | [N109](Rust-notices.md#n109) |
| [schemars_derive](https://crates.io/crates/schemars_derive/0.8.22) | 0.8.22 | Build | MIT | [N109](Rust-notices.md#n109) |
| [scopeguard](https://crates.io/crates/scopeguard/1.2.0) | 1.2.0 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N110](Rust-notices.md#n110) |
| [selectors](https://crates.io/crates/selectors/0.41.0) | 0.41.0 | Build | MPL-2.0 | [N169](Rust-notices.md#n169) · MPL text [N032](Rust-notices.md#n032) |
| [semver](https://crates.io/crates/semver/1.0.28) | 1.0.28 | Normal | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [serde](https://crates.io/crates/serde/1.0.230) | 1.0.230 | Normal | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [serde-untagged](https://crates.io/crates/serde-untagged/0.1.9) | 0.1.9 | Normal | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [serde_core](https://crates.io/crates/serde_core/1.0.230) | 1.0.230 | Normal | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [serde_derive](https://crates.io/crates/serde_derive/1.0.230) | 1.0.230 | Build | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [serde_derive_internals](https://crates.io/crates/serde_derive_internals/0.29.1) | 0.29.1 | Build | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [serde_json](https://crates.io/crates/serde_json/1.0.157) | 1.0.157 | Normal | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [serde_repr](https://crates.io/crates/serde_repr/0.1.21) | 0.1.21 | Build | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [serde_spanned](https://crates.io/crates/serde_spanned/1.1.3) | 1.1.3 | Normal | MIT OR Apache-2.0 | [N111](Rust-notices.md#n111) [N112](Rust-notices.md#n112) |
| [serde_with](https://crates.io/crates/serde_with/3.25.0) | 3.25.0 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N113](Rust-notices.md#n113) |
| [serde_with_macros](https://crates.io/crates/serde_with_macros/3.25.0) | 3.25.0 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N113](Rust-notices.md#n113) |
| [serialize-to-javascript](https://crates.io/crates/serialize-to-javascript/0.1.2) | 0.1.2 | Normal | MIT OR Apache-2.0 | [N114](Rust-notices.md#n114) [N115](Rust-notices.md#n115) |
| [serialize-to-javascript-impl](https://crates.io/crates/serialize-to-javascript-impl/0.1.2) | 0.1.2 | Build | MIT OR Apache-2.0 | [N114](Rust-notices.md#n114) [N115](Rust-notices.md#n115) |
| [servo_arc](https://crates.io/crates/servo_arc/0.5.0) | 0.5.0 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N003](Rust-notices.md#n003) |
| [sha2](https://crates.io/crates/sha2/0.10.9) | 0.10.9 | Normal | MIT OR Apache-2.0 | [N014](Rust-notices.md#n014) [N116](Rust-notices.md#n116) |
| [sha2](https://crates.io/crates/sha2/0.11.3) | 0.11.3 | Build | MIT OR Apache-2.0 | [N014](Rust-notices.md#n014) [N117](Rust-notices.md#n117) |
| [shlex](https://crates.io/crates/shlex/2.0.1) | 2.0.1 | Build | MIT OR Apache-2.0 | [N118](Rust-notices.md#n118) [N119](Rust-notices.md#n119) |
| [simd-adler32](https://crates.io/crates/simd-adler32/0.3.10) | 0.3.10 | Build | MIT | [N120](Rust-notices.md#n120) |
| [siphasher](https://crates.io/crates/siphasher/1.0.5) | 1.0.5 | Normal | MIT OR Apache-2.0 | [N121](Rust-notices.md#n121) [N122](Rust-notices.md#n122) [N123](Rust-notices.md#n123) |
| [smallvec](https://crates.io/crates/smallvec/1.16.6) | 1.16.6 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N124](Rust-notices.md#n124) |
| [socket2](https://crates.io/crates/socket2/0.6.7) | 0.6.7 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N020](Rust-notices.md#n020) |
| [stable_deref_trait](https://crates.io/crates/stable_deref_trait/1.2.1) | 1.2.1 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N125](Rust-notices.md#n125) |
| [static_vcruntime](https://crates.io/crates/static_vcruntime/3.0.0) | 3.0.0 | Build | MIT OR Apache-2.0 OR Zlib | [N126](Rust-notices.md#n126) [N127](Rust-notices.md#n127) [N128](Rust-notices.md#n128) [N129](Rust-notices.md#n129) |
| [string_cache](https://crates.io/crates/string_cache/0.11.0) | 0.11.0 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N130](Rust-notices.md#n130) |
| [string_cache_codegen](https://crates.io/crates/string_cache_codegen/0.11.2) | 0.11.2 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N130](Rust-notices.md#n130) |
| [strsim](https://crates.io/crates/strsim/0.11.1) | 0.11.1 | Build | MIT | [N131](Rust-notices.md#n131) |
| [syn](https://crates.io/crates/syn/2.0.119) | 2.0.119 | Build | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [syn](https://crates.io/crates/syn/3.0.10) | 3.0.10 | Build | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [synstructure](https://crates.io/crates/synstructure/0.14.0) | 0.14.0 | Build | MIT | [N132](Rust-notices.md#n132) |
| [tao](https://crates.io/crates/tao/0.38.0) | 0.38.0 | Normal | Apache-2.0 | [N044](Rust-notices.md#n044) [N133](Rust-notices.md#n133) |
| [tauri](https://crates.io/crates/tauri/2.13.1) | 2.13.1 | Normal | Apache-2.0 OR MIT | [N052](Rust-notices.md#n052) [N134](Rust-notices.md#n134) |
| [tauri-build](https://crates.io/crates/tauri-build/2.8.1) | 2.8.1 | Build | Apache-2.0 OR MIT | [N052](Rust-notices.md#n052) [N134](Rust-notices.md#n134) |
| [tauri-codegen](https://crates.io/crates/tauri-codegen/2.8.1) | 2.8.1 | Build | Apache-2.0 OR MIT | [N052](Rust-notices.md#n052) [N134](Rust-notices.md#n134) |
| [tauri-macros](https://crates.io/crates/tauri-macros/2.8.1) | 2.8.1 | Build | Apache-2.0 OR MIT | [N052](Rust-notices.md#n052) [N134](Rust-notices.md#n134) |
| [tauri-plugin-single-instance](https://crates.io/crates/tauri-plugin-single-instance/2.5.4) | 2.5.4 | Normal | Apache-2.0 OR MIT | [N135](Rust-notices.md#n135) [N136](Rust-notices.md#n136) [N137](Rust-notices.md#n137) |
| [tauri-runtime](https://crates.io/crates/tauri-runtime/2.13.1) | 2.13.1 | Normal | Apache-2.0 OR MIT | [N052](Rust-notices.md#n052) [N134](Rust-notices.md#n134) |
| [tauri-runtime-wry](https://crates.io/crates/tauri-runtime-wry/2.14.0) | 2.14.0 | Normal | Apache-2.0 OR MIT | [N052](Rust-notices.md#n052) [N134](Rust-notices.md#n134) |
| [tauri-utils](https://crates.io/crates/tauri-utils/2.11.1) | 2.11.1 | Normal | Apache-2.0 OR MIT | [N052](Rust-notices.md#n052) [N134](Rust-notices.md#n134) |
| [tauri-winres](https://crates.io/crates/tauri-winres/0.3.7) | 0.3.7 | Build | MIT | [N138](Rust-notices.md#n138) |
| [tempfile](https://crates.io/crates/tempfile/3.27.0) | 3.27.0 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N139](Rust-notices.md#n139) |
| [tendril](https://crates.io/crates/tendril/0.5.1) | 0.5.1 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N140](Rust-notices.md#n140) |
| [thiserror](https://crates.io/crates/thiserror/2.0.21) | 2.0.21 | Normal | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [thiserror-impl](https://crates.io/crates/thiserror-impl/2.0.21) | 2.0.21 | Build | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [time](https://crates.io/crates/time/0.3.55) | 0.3.55 | Normal | MIT OR Apache-2.0 | [N052](Rust-notices.md#n052) [N141](Rust-notices.md#n141) |
| [time-core](https://crates.io/crates/time-core/0.1.9) | 0.1.9 | Normal | MIT OR Apache-2.0 | [N052](Rust-notices.md#n052) [N141](Rust-notices.md#n141) |
| [time-macros](https://crates.io/crates/time-macros/0.2.32) | 0.2.32 | Build | MIT OR Apache-2.0 | [N052](Rust-notices.md#n052) [N141](Rust-notices.md#n141) |
| [tinystr](https://crates.io/crates/tinystr/0.8.5) | 0.8.5 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [tokio](https://crates.io/crates/tokio/1.54.2) | 1.54.2 | Normal | MIT | [N142](Rust-notices.md#n142) |
| [toml](https://crates.io/crates/toml/1.2.3+spec-1.1.0) | 1.2.3+spec-1.1.0 | Normal | MIT OR Apache-2.0 | [N111](Rust-notices.md#n111) [N112](Rust-notices.md#n112) |
| [toml_datetime](https://crates.io/crates/toml_datetime/1.1.3+spec-1.1.0) | 1.1.3+spec-1.1.0 | Normal | MIT OR Apache-2.0 | [N111](Rust-notices.md#n111) [N112](Rust-notices.md#n112) |
| [toml_parser](https://crates.io/crates/toml_parser/1.1.7+spec-1.1.0) | 1.1.7+spec-1.1.0 | Normal | MIT OR Apache-2.0 | [N111](Rust-notices.md#n111) [N112](Rust-notices.md#n112) |
| [toml_writer](https://crates.io/crates/toml_writer/1.2.0+spec-1.1.0) | 1.2.0+spec-1.1.0 | Normal | MIT OR Apache-2.0 | [N111](Rust-notices.md#n111) [N112](Rust-notices.md#n112) |
| [tracing](https://crates.io/crates/tracing/0.1.44) | 0.1.44 | Normal | MIT | [N143](Rust-notices.md#n143) |
| [tracing-attributes](https://crates.io/crates/tracing-attributes/0.1.31) | 0.1.31 | Build | MIT | [N143](Rust-notices.md#n143) |
| [tracing-core](https://crates.io/crates/tracing-core/0.1.37) | 0.1.37 | Normal | MIT | [N143](Rust-notices.md#n143) [N144](Rust-notices.md#n144) |
| [typeid](https://crates.io/crates/typeid/1.0.3) | 1.0.3 | Normal | MIT OR Apache-2.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) |
| [typenum](https://crates.io/crates/typenum/1.20.1) | 1.20.1 | Normal | MIT OR Apache-2.0 | [N145](Rust-notices.md#n145) [N146](Rust-notices.md#n146) [N147](Rust-notices.md#n147) |
| [unicode-ident](https://crates.io/crates/unicode-ident/1.0.27) | 1.0.27 | Build | (MIT OR Apache-2.0) AND Unicode-3.0 | [N008](Rust-notices.md#n008) [N003](Rust-notices.md#n003) [N148](Rust-notices.md#n148) |
| [unicode-segmentation](https://crates.io/crates/unicode-segmentation/1.14.0) | 1.14.0 | Normal | MIT OR Apache-2.0 | [N149](Rust-notices.md#n149) [N009](Rust-notices.md#n009) [N065](Rust-notices.md#n065) |
| [url](https://crates.io/crates/url/2.5.9) | 2.5.9 | Normal | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N073](Rust-notices.md#n073) |
| [urlpattern](https://crates.io/crates/urlpattern/0.6.0) | 0.6.0 | Normal | MIT | [N150](Rust-notices.md#n150) |
| [utf8_iter](https://crates.io/crates/utf8_iter/1.1.0) | 1.1.0 | Normal | Apache-2.0 OR MIT | [N151](Rust-notices.md#n151) [N122](Rust-notices.md#n122) [N152](Rust-notices.md#n152) |
| [utf_types](https://crates.io/crates/utf_types/1.0.0) | 1.0.0 | Normal | Apache-2.0 OR MIT | [N153](Rust-notices.md#n153) [N122](Rust-notices.md#n122) [N152](Rust-notices.md#n152) |
| [uuid](https://crates.io/crates/uuid/1.29.3) | 1.29.3 | Normal | Apache-2.0 OR MIT | [N009](Rust-notices.md#n009) [N154](Rust-notices.md#n154) |
| [vcpkg](https://crates.io/crates/vcpkg/0.2.15) | 0.2.15 | Build | MIT/Apache-2.0 | [N155](Rust-notices.md#n155) [N156](Rust-notices.md#n156) |
| [version_check](https://crates.io/crates/version_check/0.9.5) | 0.9.5 | Build | MIT/Apache-2.0 | [N009](Rust-notices.md#n009) [N157](Rust-notices.md#n157) |
| [vswhom](https://crates.io/crates/vswhom/0.1.0) | 0.1.0 | Build | MIT | [N158](Rust-notices.md#n158) |
| [vswhom-sys](https://crates.io/crates/vswhom-sys/0.1.3) | 0.1.3 | Build | MIT | [N158](Rust-notices.md#n158) |
| [walkdir](https://crates.io/crates/walkdir/2.5.1) | 2.5.1 | Normal | Unlicense/MIT | [N004](Rust-notices.md#n004) [N005](Rust-notices.md#n005) [N006](Rust-notices.md#n006) |
| [web-time](https://crates.io/crates/web-time/1.1.0) | 1.1.0 | Normal | MIT OR Apache-2.0 | [N159](Rust-notices.md#n159) [N160](Rust-notices.md#n160) |
| [web_atoms](https://crates.io/crates/web_atoms/0.3.0) | 0.3.0 | Build | MIT OR Apache-2.0 | [N009](Rust-notices.md#n009) [N066](Rust-notices.md#n066) |
| [webview2-com](https://crates.io/crates/webview2-com/0.39.1) | 0.39.1 | Normal | MIT | [Bill Avery MIT](webview2-rs-MIT.txt) |
| [webview2-com-macros](https://crates.io/crates/webview2-com-macros/0.8.1) | 0.8.1 | Build | MIT | [Bill Avery MIT](webview2-rs-MIT.txt) |
| [webview2-com-sys](https://crates.io/crates/webview2-com-sys/0.39.1) | 0.39.1 | Normal | MIT | [Bill Avery MIT](webview2-rs-MIT.txt) · [Microsoft loader notices](README.md#microsoft-webview2-static-loader) |
| [winapi-util](https://crates.io/crates/winapi-util/0.1.11) | 0.1.11 | Normal | Unlicense OR MIT | [N004](Rust-notices.md#n004) [N108](Rust-notices.md#n108) [N006](Rust-notices.md#n006) |
| [window-vibrancy](https://crates.io/crates/window-vibrancy/0.8.1) | 0.8.1 | Normal | Apache-2.0 OR MIT | [N009](Rust-notices.md#n009) [N161](Rust-notices.md#n161) [N162](Rust-notices.md#n162) |
| [windows](https://crates.io/crates/windows/0.62.2) | 0.62.2 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-collections](https://crates.io/crates/windows-collections/0.3.2) | 0.3.2 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-core](https://crates.io/crates/windows-core/0.62.2) | 0.62.2 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-future](https://crates.io/crates/windows-future/0.3.2) | 0.3.2 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-implement](https://crates.io/crates/windows-implement/0.60.2) | 0.60.2 | Build | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-interface](https://crates.io/crates/windows-interface/0.59.3) | 0.59.3 | Build | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-link](https://crates.io/crates/windows-link/0.101.0) | 0.101.0 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-link](https://crates.io/crates/windows-link/0.2.1) | 0.2.1 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-numerics](https://crates.io/crates/windows-numerics/0.3.1) | 0.3.1 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-result](https://crates.io/crates/windows-result/0.4.1) | 0.4.1 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-strings](https://crates.io/crates/windows-strings/0.5.1) | 0.5.1 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-sys](https://crates.io/crates/windows-sys/0.101.0) | 0.101.0 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-sys](https://crates.io/crates/windows-sys/0.61.2) | 0.61.2 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-threading](https://crates.io/crates/windows-threading/0.2.1) | 0.2.1 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [windows-version](https://crates.io/crates/windows-version/0.1.7) | 0.1.7 | Normal | MIT OR Apache-2.0 | [N163](Rust-notices.md#n163) [N164](Rust-notices.md#n164) |
| [winnow](https://crates.io/crates/winnow/1.0.5) | 1.0.5 | Normal | MIT | [N165](Rust-notices.md#n165) |
| [winreg](https://crates.io/crates/winreg/0.56.0) | 0.56.0 | Build | MIT | [N166](Rust-notices.md#n166) |
| [writeable](https://crates.io/crates/writeable/0.6.4) | 0.6.4 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [wry](https://crates.io/crates/wry/0.58.2) | 0.58.2 | Normal | Apache-2.0 OR MIT | [N009](Rust-notices.md#n009) [N167](Rust-notices.md#n167) [N168](Rust-notices.md#n168) |
| [yoke](https://crates.io/crates/yoke/0.8.4) | 0.8.4 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [yoke-derive](https://crates.io/crates/yoke-derive/0.8.4) | 0.8.4 | Build | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [zerofrom](https://crates.io/crates/zerofrom/0.1.8) | 0.1.8 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [zerofrom-derive](https://crates.io/crates/zerofrom-derive/0.1.8) | 0.1.8 | Build | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [zerotrie](https://crates.io/crates/zerotrie/0.2.5) | 0.2.5 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [zerovec](https://crates.io/crates/zerovec/0.11.9) | 0.11.9 | Normal | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [zerovec-derive](https://crates.io/crates/zerovec-derive/0.11.7) | 0.11.7 | Build | Unicode-3.0 | [N071](Rust-notices.md#n071) |
| [zmij](https://crates.io/crates/zmij/1.0.23) | 1.0.23 | Normal | MIT | [N003](Rust-notices.md#n003) |
