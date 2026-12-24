import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import test from "node:test"
import { gunzipSync, inflateRawSync } from "node:zlib"
import { readRelease, version } from "../scripts/sync-downloads.mjs"

const directory = resolve(import.meta.dirname, "../public/downloads")

test("the site contains exactly the reviewed archives and their SHA-256 manifest", () => {
  const files = readRelease(directory)
  assert.deepEqual(readdirSync(directory).sort(), [...files.keys()].sort())
  const sums = readFileSync(resolve(directory, "SHA256SUMS"), "utf8")
  assert.equal(sums.replaceAll("\r\n", "\n"), files.get("SHA256SUMS"))
})

// Read only the simple, hash-pinned tar and deflated ZIP fixtures in memory.
// No external archive tools, disk extraction, or execution of downloaded code.
function packageFiles(bytes) {
  const tar = gunzipSync(bytes)
  const files = new Map()
  for (let i = 0; tar[i];) {
    const path = tar.toString("utf8", i, tar.indexOf(0, i))
    const size = Number.parseInt(tar.toString("ascii", i + 124, i + 136), 8)
    assert.ok(Number.isFinite(size) && size >= 0)
    files.set(path, tar.subarray(i + 512, i + 512 + size))
    i += 512 + Math.ceil(size / 512) * 512
  }
  return files
}

function starterFiles(zip) {
  const files = new Map()
  for (let i = 0; zip.readUInt32LE(i) === 0x04034b50;) {
    assert.equal(zip.readUInt16LE(i + 6), 0, "expected inline sizes")
    assert.equal(zip.readUInt16LE(i + 8), 8, "expected deflate")
    const nameEnd = i + 30 + zip.readUInt16LE(i + 26)
    const start = nameEnd + zip.readUInt16LE(i + 28)
    const end = start + zip.readUInt32LE(i + 18)
    files.set(zip.toString("utf8", i + 30, nameEnd), inflateRawSync(zip.subarray(start, end)))
    i = end
  }
  return files
}

test("the CLI and ZIP bundle the same Roomframe bytes as the standalone download", () => {
  const files = readRelease(directory)
  const framework = files.get("roomframe.tgz")
  const cli = packageFiles(files.get("create-roomframe.tgz"))
  const starter = starterFiles(files.get("roomframe-starter.zip"))
  for (const [name, entries] of [["roomframe", packageFiles(framework)], ["create-roomframe", cli]]) {
    const manifest = JSON.parse(entries.get("package/package.json"))
    assert.equal(manifest.name, name)
    assert.equal(manifest.version, version)
  }
  assert.deepEqual(cli.get("package/assets/roomframe.tgz"), framework)
  assert.deepEqual(starter.get("cover-vote/vendor/roomframe.tgz"), framework)
  for (const entry of [cli.get("package/template/package.json"), starter.get("cover-vote/package.json")]) {
    assert.equal(JSON.parse(entry).dependencies.roomframe, "file:vendor/roomframe.tgz")
  }
})
