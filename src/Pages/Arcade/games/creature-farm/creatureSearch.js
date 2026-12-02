// Smart search for the Ranch's creature list.
//
// Type words, separated by spaces or commas. Each word is worked out to be one kind of thing:
//   a type     "mossling", "moss", "emberpups", "fire"   (anyone with genes of that type)
//   a job      "hauler", "haulers", "haul", "no job"
//   golden     "golden", "gold", "shiny"
//   a state    "baby", "hungry", "sad", "resting", "meadow", "away", "nesting", "hurt"
//   extras     "pure", "champion", "favorite", "mine"
//   a farmer   their name: "bash" shows Bash's creatures
//   otherwise  part of a creature's name
// Words of the same kind are OR ("mossling emberpup" = moss OR ember creatures).
// Different kinds are AND ("golden hauler" = golden Haulers only).
import { SPECIES } from "./species";
import { JOBS, stateOf } from "./ranch";
import { typesOf, purityOf, GENE_SLOTS } from "./eggs";
import { isChampion } from "./battleBonus";

const ELEMENTS = {};
for (const [k, sp] of Object.entries(SPECIES)) if (sp.element) (ELEMENTS[sp.element] ||= []).push(k);

// Special words → [kind, test]
const WORDS = {
  golden: ["golden", c => !!c.traits?.rare], gold: ["golden", c => !!c.traits?.rare], shiny: ["golden", c => !!c.traits?.rare],
  baby: ["state", c => c.grow != null], babies: ["state", c => c.grow != null],
  hungry: ["state", c => c.hunger < 40], starving: ["state", c => stateOf(c) === "starving"],
  sad: ["state", c => c.happy < 40], unhappy: ["state", c => c.happy < 40],
  happy: ["state", c => c.happy >= 80],
  resting: ["state", c => !!c.resting], tired: ["state", c => !!c.resting], sleeping: ["state", c => !!c.resting], napping: ["state", c => !!c.resting],
  meadow: ["state", c => stateOf(c) === "meadow"],
  away: ["state", c => !!c.away], trip: ["state", c => !!c.away],
  nesting: ["state", c => !!c.nest], hurt: ["state", c => c.hurt > 0],
  idle: ["job", c => !c.job], jobless: ["job", c => !c.job],
  pure: ["pure", c => purityOf(c) >= GENE_SLOTS], purebred: ["pure", c => purityOf(c) >= GENE_SLOTS],
  champion: ["champ", c => isChampion(c)], champ: ["champ", c => isChampion(c)],
};

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "");
// "haulers" → "hauler", "babies" stays (it's its own word), "puddlets" → "puddlet"
const single = (w) => (w.length > 3 && w.endsWith("s") && !WORDS[w] ? w.slice(0, -1) : w);
// a word matches a name if it's the start of it ("moss" → mossling) or the whole thing
const starts = (word, name) => word.length >= 3 && norm(name).startsWith(word);

// Work out what each word means. Returns [{ kind, test, word }].
export function parseSearch(text, { myId, favs, owners = {} } = {}) {
  const raw = norm(String(text || "").replace(/,/g, " ")).replace(/\bno job\b/g, "idle").split(/\s+/).filter(Boolean);
  const out = [];
  for (const w0 of raw) {
    const w = single(w0);
    if (WORDS[w0] || WORDS[w]) { const [kind, test] = WORDS[w0] || WORDS[w]; out.push({ kind, test, word: w0 }); continue; }
    if (w === "mine" || w === "my") { out.push({ kind: "owner", test: c => c.owner === myId, word: w0 }); continue; }
    if (w === "fav" || w === "favorite" || w === "favourite") { out.push({ kind: "fav", test: c => !!favs?.has(c.id), word: w0 }); continue; }
    const sp = Object.keys(SPECIES).find(k => starts(w, SPECIES[k].name) || starts(w, k));
    if (sp) { out.push({ kind: "type", test: c => typesOf(c).includes(sp), word: w0 }); continue; }
    if (ELEMENTS[w]) { const ks = ELEMENTS[w]; out.push({ kind: "type", test: c => typesOf(c).some(t => ks.includes(t)), word: w0 }); continue; }
    const job = Object.keys(JOBS).find(k => starts(w, JOBS[k].name) || starts(w, k));
    if (job) { out.push({ kind: "job", test: c => c.job === job, word: w0 }); continue; }
    const owner = Object.keys(owners).find(id => starts(w, owners[id]));
    if (owner) { out.push({ kind: "owner", test: c => c.owner === owner, word: w0 }); continue; }
    out.push({ kind: "name", test: c => norm(c.name).includes(w0), word: w0 });
  }
  return out;
}

// One test for the whole search: OR inside a kind, AND across kinds. Empty search = everyone.
export function searchTest(text, ctx) {
  const terms = parseSearch(text, ctx);
  if (!terms.length) return null;
  const kinds = {};
  for (const t of terms) (kinds[t.kind] ||= []).push(t.test);
  const groups = Object.values(kinds);
  return (c) => groups.every(g => g.some(test => test(c)));
}

// A short "Showing: ..." line so it's clear how the words were read.
const KIND_NAMES = { type: "type", job: "job", golden: "golden", state: "how they're doing", pure: "purebred", champ: "Champion", owner: "farmer", fav: "favorite", name: "name" };
export function searchSummary(text, ctx) {
  return parseSearch(text, ctx).map(t => `${t.word} (${KIND_NAMES[t.kind]})`).join(", ");
}