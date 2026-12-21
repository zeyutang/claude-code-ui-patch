// What has no place on newer Claude Code builds and is left so by decision,
// each from the release that took its place away. The anchor audit and the
// doctor list these apart from what fails, so a failing verdict means
// something new, and the scenario of each checks there that it is still so.
// An entry goes once its feature finds a place again, which the audit reports.
//
// Dev-only tooling: git-tracked, excluded from the VSIX via .vscodeignore
// (scripts/**).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

// `ids` are the points that read missing, none for a block its point skips
// without a status to show for it, and `markers` what would land.
export const PARKED = [
  {
    name: "last turn delete",
    since: "2.1.334",
    ids: ["turnRewind", "turnRewindHost"],
    markers: [
      "/*ccup:trw:mgr*/",
      "/*ccup:trw:row*/",
      "/*ccup:trw:pick*/",
      "/*ccup:trw:case*/",
      "/*ccup:trw:method*/",
      "/*ccup:trwEnd*/",
    ],
  },
  // The new look has a pin of its own (copyFit, copyRest).
  {
    name: "the old look's sticky copy button",
    since: "2.1.334",
    ids: ["copyPin", "copyPinCss"],
    markers: [
      "/*ccup:copyPin:boot*/",
      "/*ccup:copyPin:open*/",
      "/*ccup:copyPin:close*/",
      "/*ccup:copyPin:css*/",
      "/*ccup:copyPinEnd*/",
    ],
  },
  // An Edit card numbers its lines from 1 there. The line number toggle's
  // other absLn markers still land, and stay owed.
  {
    name: "absolute diff line numbers",
    since: "2.1.334",
    ids: [],
    markers: [
      "/*ccup:absLn:tur*/",
      "/*ccup:absLn:prop*/",
      "/*ccup:absLn:arg*/",
      "/*ccup:absLn:fx*/",
      "/*ccup:absLn:mprop*/",
      "/*ccup:absLn:modal*/",
      "/*ccup:absLnHelper*/",
    ],
  },
];

// The entries that cover a build, none for a version that is not known.
export const parkedOn = (version) =>
  PARKED.filter(
    (p) =>
      /^\d/.test(version) &&
      version.localeCompare(p.since, undefined, { numeric: true }) >= 0,
  );

// For a scenario whose point builds nothing: whether that is expected of the
// build served from `webview`, by the version in the package.json beside it,
// said in a check line of its own.
export function parkedHere(name, webview) {
  let version = "";
  try {
    const file = join(dirname(webview), "package.json");
    version = JSON.parse(readFileSync(file, "utf8")).version;
  } catch {
    // An unknown build: the scenario's own build check speaks.
  }
  const p = parkedOn(version).find((x) => x.name === name);
  if (p)
    console.log(
      `PASS  parked since ${p.since}: ${name} (here Claude Code ${version})`,
    );
  return !!p;
}
