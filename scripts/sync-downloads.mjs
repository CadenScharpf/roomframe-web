// Local release maintenance only. Neither site builds nor tests need the framework checkout.
import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"

// Pin the reviewed archives, including the two nested copies of the framework.
// Review the file lists and package versions again before accepting new digests.
export const version = "0.1.0-alpha.0"
const release = [
  ["roomframe-starter.zip", "roomframe-starter.zip", "91dfdab5bfe933eaabc19bb5c47f640b0dae4f8c2b3fe20cc9c8e98c02f92ed5"],
  ["create-roomframe.tgz", `create-roomframe-${version}.tgz`, "fadb1da0ba2f5c76f53b67336cd2ec59356438810220915c44aff47269aee41f"],
  ["roomframe.tgz", "assets/roomframe.tgz", "2bd073858870c57005ff6c6f4e81674ce0c6061353af7e1ce9968384204043c7"],
]

export function readRelease(directory, upstream = false) {
  const files = new Map()
  let checksums = ""
  for (const [name, source, expected] of release) {
    const bytes = readFileSync(join(directory, upstream ? source : name))
    const digest = createHash("sha256").update(bytes).digest("hex")
    if (digest !== expected) throw new Error(`Unreviewed or damaged ${name} for Roomframe ${version} (SHA-256 ${digest})`)
    files.set(name, bytes)
    checksums += `${digest}  ${name}\n`
  }
  files.set("SHA256SUMS", checksums)
  return files
}

if (import.meta.main) {
  const source = process.argv[2] ? resolve(process.argv[2]) : resolve(import.meta.dirname, "../../roomframe/create-roomframe")
  const destination = resolve(import.meta.dirname, "../public/downloads")
  const files = readRelease(source, true) // Verify every input before writing anything.
  mkdirSync(destination, { recursive: true })
  for (const [name, contents] of files) writeFileSync(join(destination, name), contents)
  console.log(`Synced Roomframe ${version} downloads to ${destination}`)
}
