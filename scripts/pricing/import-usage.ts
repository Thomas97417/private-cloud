// Exécuter depuis la racine avec le nom exact du déploiement à mesurer.
import { fileURLToPath } from "node:url";

const deployment = process.argv[2];
if (!deployment || !/^[a-z0-9-]+$/.test(deployment)) {
  throw new Error("Indiquez le nom du déploiement Convex.");
}
const cwd = fileURLToPath(new URL("../../packages/backend/", import.meta.url));
async function run(cli: string, args: string[]) {
  const proc = Bun.spawn(["bunx", "--bun", cli, ...args, "--deployment-name", deployment], {
    cwd, stdout: "pipe", stderr: "inherit",
  });
  const result = await new Response(proc.stdout).text();
  if (await proc.exited) throw new Error("Échec de la commande Convex.");
  return result;
}

const day = new Date().toISOString().slice(0, 10);
const usage = JSON.parse(await run("convex@1.52.0", ["deployment", "usage", "--json"]));
console.log(await run("convex", ["run", "finance/store:importUsage", JSON.stringify({ day, usage })]));
