// Writes app/tag.json: Even's ERC-8021 attribution suffix, built by the official library,
// so the app can tag the borrower's repayment. Run from the agent folder:  node make-tag.mjs
import { writeFileSync } from "node:fs";
import { toDataSuffix, fromDataSuffix, ERC_8021_MARKER } from "@celo/attribution-tags";
const TAG = "celo_ebbe2cd69837";
const suffix = toDataSuffix(["even", TAG]);
if (typeof suffix !== "string" || !/^0x[0-9a-f]+$/i.test(suffix) || !suffix.toLowerCase().endsWith(ERC_8021_MARKER.slice(2).toLowerCase())) throw new Error("unexpected suffix");
const back = fromDataSuffix(suffix);
console.log("suffix:", suffix);
console.log("reads back as:", JSON.stringify(back));
if (!JSON.stringify(back).includes(TAG)) throw new Error("suffix does not read back with our tag");
writeFileSync("../app/tag.json", JSON.stringify({ codes: ["even", TAG], suffix }, null, 2) + "\n");
console.log("Wrote app/tag.json");
