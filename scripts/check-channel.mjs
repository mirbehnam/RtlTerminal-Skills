import { ROOT } from "./lib/repository.mjs";
import { channelConfig, channelErrors } from "./lib/channels.mjs";
const expected = process.argv[process.argv.indexOf("--expected") + 1];
const config = channelConfig(ROOT);
if (!["main", "catalog-v2"].includes(expected) || config?.branch !== expected)
  throw new Error("Publication channel does not match the target Git branch.");
const errors = channelErrors(ROOT);
if (errors.length) throw new Error(errors.join("\n"));
console.log(`Publication channel ${expected} verified.`);
