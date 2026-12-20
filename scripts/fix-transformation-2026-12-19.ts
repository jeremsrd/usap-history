/**
 * Bayonne-USAP du 19 décembre 2026 (J12, 27-68) : la transformation de
 * l'essai de Mascarenc.
 *
 * La LNR l'inscrit à la 49ᵉ, sans buteur, après l'essai de Coly et sa
 * transformation : la chronologie passait de 13-47 à 15-47. *L'Indépendant*
 * la donne à Tedder, à la 48ᵉ, et son évolution du score — 40-15, puis
 * 47-15 — la place avant l'essai bayonnais.
 *
 * `seed-chronologie.ts`, s'il réécrit ce match, remet l'ordre de la LNR :
 * repasser ce script ensuite.
 *
 * Usage : npx tsx scripts/fix-transformation-2026-12-19.ts [--dry]
 */

import { PrismaClient } from "@prisma/client";
import { attester } from "./lib/attestations";
import { journeeDeParis } from "./lib/dates";

const prisma = new PrismaClient();
const DRY_RUN = process.argv.includes("--dry");

async function main() {
  console.log(`=== Transformation de Tedder, Bayonne-USAP${DRY_RUN ? " (simulation)" : ""} ===\n`);
  const match = await prisma.match.findFirstOrThrow({
    where: { date: journeeDeParis("2026-12-19") },
    select: { id: true, scoreUsap: true, scoreOpponent: true },
  });
  if (match.scoreUsap !== 27 || match.scoreOpponent !== 68) throw new Error("ce n'est pas le 27-68 de Bayonne");
  const tedder = await prisma.matchPlayer.findFirstOrThrow({
    where: { matchId: match.id, isOpponent: false, shirtNumber: 15 },
    select: { playerId: true, player: { select: { lastName: true } } },
  });
  if (tedder.player?.lastName !== "Tedder") throw new Error("le n°15 n'est pas Tedder");

  const evenements = await prisma.matchEvent.findMany({ where: { matchId: match.id, minute: { in: [48, 49] } } });
  const trouver = (type: string, isUsap: boolean) => {
    const trouves = evenements.filter((e) => e.type === type && e.isUsap === isUsap);
    if (trouves.length !== 1) throw new Error(`${trouves.length} ${type} trouvé(s) au lieu d'un, isUsap=${isUsap}`);
    return trouves[0];
  };
  const transformation = trouver("TRANSFORMATION", true);
  const corrections = [
    { id: transformation.id, data: { minute: 48, playerId: tedder.playerId, description: "Transformation de Tristan Tedder (USAP). 15-40." } },
    { id: trouver("ESSAI", false).id, data: { description: "Essai de Léo Coly (Bayonne). 15-45." } },
    { id: trouver("TRANSFORMATION", false).id, data: { description: "Transformation de Joris Segonds (Bayonne). 15-47." } },
  ];
  for (const c of corrections) console.log(`  ${evenements.find((e) => e.id === c.id)!.description} → ${c.data.description}`);
  if (!DRY_RUN) {
    await prisma.$transaction(corrections.map((c) => prisma.matchEvent.update({ where: { id: c.id }, data: c.data })));
  }
  await attester(
    prisma,
    {
      entite: "MatchEvent",
      entiteId: transformation.id,
      degre: "PROBABLE",
      source: "L'Indépendant du 20 décembre 2026, contre la feuille LNR",
      note: "La LNR l'inscrit à la 49ᵉ sans buteur, après l'essai de Coly. Le journal : Tedder, 48ᵉ, et 40-15 avant 47-15.",
      decidePar: "Jérémy, le 20 décembre 2026",
    },
    DRY_RUN,
  );
  console.log(DRY_RUN ? "\nSimulation — relancer sans --dry pour appliquer." : "\n✔ corrigé et attesté.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
