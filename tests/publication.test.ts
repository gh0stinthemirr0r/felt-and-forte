import { strict as assert } from "node:assert"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { test } from "node:test"

const root = new URL("../", import.meta.url)
const read = (file: string) => readFileSync(new URL(file, root), "utf8")
const readme = read("README.md")

test("beta attribution, release link and application versions agree", () => {
  const pkg = JSON.parse(read("package.json"))
  const locked = JSON.parse(read("package-lock.json"))
  const native = JSON.parse(read("src-tauri/tauri.conf.json"))
  assert.equal(pkg.version, locked.packages[""].version)
  assert.equal(pkg.version, native.version)
  assert.equal(pkg.author, native.bundle.publisher)
  assert.ok(read("src-tauri/Cargo.toml").includes('version = "' + pkg.version + '"'))
  assert.ok(read("src/App.svelte").includes("Created by " + pkg.author))
  assert.ok(readme.includes("By " + pkg.author))
  assert.ok(readme.includes("/releases/download/v" + pkg.version + "/Felt-and-Forte-" + pkg.version + "-windows-x64.zip"))
})

test("the illustrated tour links every capture and every local resource", () => {
  for (const [, path] of readme.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(https?:|#)/.test(path)) continue
    assert.ok(existsSync(new URL(path.split("#")[0], root)), path)
  }
  const shots = [...readme.matchAll(/!\[[^\]]+\]\(media\/screenshots\/([^)]+\.png)\)/g)].map(match => match[1])
  const files = readdirSync(new URL("media/screenshots/", root)).filter(f => f.endsWith(".png"))
  assert.ok(files.length >= 31)
  assert.deepEqual([...new Set(shots)].sort(), files.sort())
  for (const name of files) {
    const png = readFileSync(new URL("media/screenshots/" + name, root))
    assert.equal(png.readUInt32BE(0), 0x89504e47)
    assert.ok(png.readUInt32BE(16) >= 1280 && png.readUInt32BE(20) >= 720, name)
  }
})
