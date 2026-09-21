import fs from "node:fs/promises";
import path from "node:path";
const target = path.resolve(".next/standalone");
await fs.access(path.join(target, "server.js"));
for (const entry of await fs.readdir(target))
  if (entry.startsWith(".env"))
    throw new Error(
      "Remove environment files from the deployment artifact before packaging."
    );
await fs.cp("public", path.join(target, "public"), { recursive: true });
await fs.cp(".next/static", path.join(target, ".next/static"), {
  recursive: true,
});
console.log(
  "Standalone server packaged. Supply secrets as runtime environment variables."
);
