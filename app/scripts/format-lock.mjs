import { readFileSync, writeFileSync } from "node:fs";

const path = new URL("../package-lock.json", import.meta.url);
const lock = JSON.parse(readFileSync(path, "utf8"));

writeFileSync(path, `${JSON.stringify(lock, null, "\t")}\n`);
