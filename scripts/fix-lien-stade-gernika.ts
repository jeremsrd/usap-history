/**
 * Le lien Wikipédia du stade de Gernika, mort (contrôle Hermes du 07/12/2026).
 *
 * `seed-attestations.ts` avait posé sur l'attestation `Opponent.venueId` de
 * Gernika la page fr.wikipedia « Estadio Urbieta », qui n'existe pas (404).
 * Le stade n'a d'article dans aucune langue — la page basque « Urbieta futbol
 * zelaia » est le terrain d'Igorre, pas celui de Gernika. La page française
 * « Gernika Rugby Taldea » nomme l'Estadio Urbieta dans son infobox : c'est
 * elle que l'attestation cite désormais. `seed-attestations.ts` est corrigé
 * dans le même sens, une relance ne remettra pas le lien mort.
 *
 * Usage :
 *   npx tsx scripts/fix-lien-stade-gernika.ts --dry
 *   npx tsx scripts/fix-lien-stade-gernika.ts
 *
 * Idempotent : l'attestation est remplacée à l'identique à chaque passage.
 */

import { PrismaClient } from "@prisma/client";
import { attester } from "./lib/attestations";

const prisma = new PrismaClient();
const DRY = process.argv.includes("--dry");

const PAGE = "Gernika Rugby Taldea";
const URL = `https://fr.wikipedia.org/wiki/${encodeURIComponent(PAGE.replace(/ /g, "_"))}`;

async function main() {
  const clubs = await prisma.opponent.findMany({ where: { shortName: "Gernika" }, select: { id: true, name: true } });
  if (clubs.length !== 1) throw new Error(`${clubs.length} club(s) « Gernika » — il en faut exactement un.`);
  const club = clubs[0];
  const avant = await prisma.attestation.findUnique({
    where: { entite_entiteId_champ: { entite: "Opponent", entiteId: club.id, champ: "venueId" } },
  });
  if (!avant) throw new Error(`${club.name} : aucune attestation du stade — à relire.`);
  console.log(`${club.name} : ${avant.source} — ${avant.sourceUrl ?? "sans lien"}`);
  console.log(`  devient : Wikipédia, « ${PAGE} » — ${URL}`);

  await attester(prisma, {
    entite: "Opponent", entiteId: club.id, champ: "venueId", degre: avant.degre,
    source: `Wikipédia, « ${PAGE} »`, sourceUrl: URL,
    note: "Terrain posé à la main d'après Wikipédia, l'EPCR et ESPN ne donnant pas le stade ; c'est le terrain d'aujourd'hui. Le stade n'a pas d'article : la page du club le nomme dans son infobox.",
    decidePar: avant.decidePar, reluPar: avant.reluPar, reluLe: avant.reluLe,
  }, DRY);

  if (DRY) { console.log("\nSimulation — relancer sans --dry pour appliquer."); return; }
  const apres = await prisma.attestation.count({ where: { entite: "Opponent", entiteId: club.id, champ: "venueId", sourceUrl: URL } });
  console.log(`\n${apres} attestation(s) portent le nouveau lien.`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
