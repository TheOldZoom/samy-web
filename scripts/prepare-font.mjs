import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const directory = new URL("../public/fonts/", import.meta.url);
const destination = new URL("satoshi-variable.woff2", directory);

if (!existsSync(destination)) {
  const url =
    "https://cdn.fontshare.com/wf/NWBQYJIM7GCZ5XWD7D26ARB3VDY55ZRT/K63EV2KZIGKLE7RANQ2U42S6SVHU5RJ7/X6XYTKIVDUW7GZTZPZNN4EUM5KH54KHF.woff2";
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok)
    throw new Error(`Satoshi font download failed (${response.status})`);
  const data = Buffer.from(await response.arrayBuffer());
  if (data.toString("ascii", 0, 4) !== "wOF2")
    throw new Error("Fontshare returned an invalid Satoshi font");
  await mkdir(directory, { recursive: true });
  const temporary = new URL(`.satoshi-${process.pid}`, directory);
  await writeFile(temporary, data);
  try {
    await rename(temporary, destination);
  } finally {
    await rm(fileURLToPath(temporary), { force: true });
  }
}
