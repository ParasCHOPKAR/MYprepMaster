import { register } from "node:module";
import { pathToFileURL } from "node:url";

const loaderCode = `
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const rootDir = process.cwd();

function resolveWithTs(candidate) {
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  if (fs.existsSync(candidate + ".ts")) return candidate + ".ts";
  if (fs.existsSync(path.join(candidate, "index.ts"))) return path.join(candidate, "index.ts");
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const target = path.join(rootDir, "src", specifier.slice(2));
    const found = resolveWithTs(target);
    if (found) {
      return nextResolve(pathToFileURL(found).href, context);
    }
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL) {
    const parentDir = path.dirname(new URL(context.parentURL).pathname.replace(/^\\/([A-Za-z]:)/, "$1"));
    const target = path.resolve(parentDir, specifier);
    const found = resolveWithTs(target);
    if (found) {
      return nextResolve(pathToFileURL(found).href, context);
    }
  }
  return nextResolve(specifier, context);
}
`;

register("data:text/javascript," + encodeURIComponent(loaderCode), pathToFileURL("./"));
