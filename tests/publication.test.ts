import { strict as assert } from "node:assert"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { test } from "node:test"

const root = new URL("../", import.meta.url)
const read = (file: string) => readFileSync(new URL(file, root), "utf8")
const readme = read("README.md")

test("beta attribution, manifests, lockfiles and documentation agree", () => {
  const pkg = JSON.parse(read("package.json"))
  const locked = JSON.parse(read("package-lock.json"))
  const native = JSON.parse(read("src-tauri/tauri.conf.json"))
  assert.match(pkg.version, /^\d+\.\d+\.\d+-beta\.\d+$/)
  assert.equal(pkg.version, locked.version)
  assert.equal(pkg.version, locked.packages[""].version)
  assert.equal(pkg.version, native.version)
  assert.equal(pkg.author, native.bundle.publisher)
  for (const file of ["src-tauri/Cargo.toml", "src-tauri/Cargo.lock"]) {
    const application = read(file).match(/^name = "felt-and-forte"\r?\nversion = "([^"]+)"/m)
    assert.equal(application?.[1], pkg.version, file)
  }
  assert.ok(read("src/App.svelte").includes("Created by " + pkg.author))
  assert.ok(readme.includes("By " + pkg.author))
  assert.ok(readme.includes("Public beta " + pkg.version))
  for (const file of ["packaging/Start here.md", "licenses/README.md", "licenses/Rust.md", "licenses/art.md"]) {
    assert.ok(read(file).includes(pkg.version), file)
  }
})

test("the published download matches its own release tag, asset, and checksum instructions", () => {
  const published = readme.match(/Public beta (\d+\.\d+\.\d+-beta\.\d+)/)?.[1]
  assert.ok(published, "Identify the downloadable beta")
  const base = "https://github.com/gh0stinthemirr0r/felt-and-forte/releases/"
  const tag = "v" + published
  const asset = "Felt-and-Forte-" + published + "-windows-x64.zip"
  assert.ok(readme.includes("](" + base + "download/" + tag + "/" + asset + ")"))
  assert.ok(readme.includes("](" + base + "download/" + tag + "/" + asset + ".sha256)"))
  assert.ok(readme.includes("](" + base + "tag/" + tag + ")"))
  assert.ok(readme.includes("Get-FileHash -Algorithm SHA256 -LiteralPath .\\" + asset))
})

test("the illustrated tour links every capture and every local resource", () => {
  for (const [, path] of readme.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(https?:|#)/.test(path)) continue
    assert.ok(existsSync(new URL(path.split("#")[0], root)), path)
  }
  const shots = [...readme.matchAll(/!\[[^\]]+\]\(media\/screenshots\/([^)]+\.png)\)/g)].map(match => match[1])
  const files = readdirSync(new URL("media/screenshots/", root)).filter(f => f.endsWith(".png"))
  assert.ok(files.length >= 38)
  assert.deepEqual([...new Set(shots)].sort(), files.sort())
  for (const name of files) {
    const png = readFileSync(new URL("media/screenshots/" + name, root))
    assert.equal(png.readUInt32BE(0), 0x89504e47)
    assert.ok(png.readUInt32BE(16) >= 1280 && png.readUInt32BE(20) >= 720, name)
  }
})
