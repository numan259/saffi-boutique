import fs from "node:fs/promises";
import path from "node:path";
const secret = process.env.SUPABASE_SECRET_KEY;
if (!secret || secret.length < 20)
  throw new Error(
    "Load the server environment before running the secret scan."
  );
let checked = 0;
async function scan(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await scan(file);
    else if (entry.isFile()) {
      if (entry.name.startsWith(".env"))
        throw new Error(
          "An environment file is present in a distributable directory."
        );
      const bytes = await fs.readFile(file);
      checked++;
      if (bytes.includes(Buffer.from(secret)))
        throw new Error(
          "Server credential found in a public asset. Build must not be deployed."
        );
    }
  }
}
await scan(".next/static");
await scan("public");
console.log(
  `PASS: ${checked} browser/public assets contain no configured server credential.`
);
