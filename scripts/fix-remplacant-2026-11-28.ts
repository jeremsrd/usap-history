/**
 * Le n°22 rochelais du La Rochelle-Perpignan du 28 novembre 2026 (J10,
 * 34-23) : **Tevita Ofa**, que la page de composition de la LNR oublie.
 *
 * **Ce que dit la LNR.** Sa composition rochelaise ne porte que vingt-deux
 * noms, le n°22 manquant — `seed-lineup` l'accepte, un remplaçant oublié ne
 * coûtant d'ordinaire qu'une ligne. Mais sa page de faits enregistre à la
 * 75ᵉ « entre Tevita OFA, sort Sacha ELISSALDE », et `seed-opponent-sheet`
 * bute sur ce changement non apparié : l'entrant n'est sur aucune liste.
 *
 * **Ce que dit le journal.** La composition publiée le lendemain donne
 * « Elissalde (Ofa, 75) » à l'arrière, et concorde avec la LNR sur les
 * vingt-deux autres Rochelais. Les deux sources s'accordent sur l'homme et
 * la minute ; seul le dossard est déduit — le seul resté libre, le 22.
 *
 * Ce script ajoute la ligne, remplaçant, et **l'atteste** `CONCORDANT`.
 * Réalisations et temps de jeu viennent ensuite de `seed-opponent-sheet`,
 * qui apparie alors le changement. Idempotent ; `--dry`.
 */

import { PrismaClient } from "@prisma/client";
import { trouverOuCreerJoueur } from "./lib/joueurs";
import { attester } from "./lib/attestations";

const prisma = new PrismaClient();
const DRY_RUN = process.argv.includes("--dry");
const JOUR = "2026-11-28";

async function main() {
  console.log(`=== Le n°22 rochelais du ${JOUR}${DRY_RUN ? " (simulation)" : ""} ===\n`);

  const match = await prisma.match.findFirstOrThrow({
    // Minuit à Paris est 23 h UTC la veille : le slug désigne le match sans ambiguïté.
    where: { slug: "top-14-la-rochelle-vs-usap-j10-28-11-2026" },
    select: { id: true, scoreUsap: true, scoreOpponent: true, opponent: { select: { name: true } } },
  });
  if (!/rochel/i.test(match.opponent.name) || match.scoreUsap !== 23 || match.scoreOpponent !== 34) {
    throw new Error(`ce n'est pas le La Rochelle-Perpignan 34-23 attendu : ${match.opponent.name} ${match.scoreUsap}-${match.scoreOpponent}`);
  }

  const rochelais = await prisma.matchPlayer.findMany({
    where: { matchId: match.id, isOpponent: true },
    select: { id: true, shirtNumber: true, playerId: true },
  });
  const occupant = rochelais.find((l) => l.shirtNumber === 22);
  const playerId = await trouverOuCreerJoueur(
    prisma,
    { firstName: "Tevita", lastName: "Ofa", numero: 22, club: "La Rochelle" },
    { dryRun: DRY_RUN },
  );

  let ligneId: string;
  if (occupant) {
    if (playerId && occupant.playerId !== playerId) {
      throw new Error("le n°22 rochelais est déjà porté par une autre fiche : à regarder avant d'écrire");
    }
    console.log("n°22 : Tevita Ofa, déjà en place.");
    ligneId = occupant.id;
  } else {
    if (rochelais.length !== 22) throw new Error(`${rochelais.length} Rochelais en base, 22 attendus`);
    console.log("n°22 : ajout de Tevita Ofa, remplaçant.");
    if (DRY_RUN) {
      ligneId = "(à créer)";
    } else {
      const cree = await prisma.matchPlayer.create({
        data: { matchId: match.id, playerId, isOpponent: true, shirtNumber: 22, isStarter: false },
      });
      ligneId = cree.id;
    }
  }

  await attester(
    prisma,
    {
      entite: "MatchPlayer",
      entiteId: ligneId,
      champ: "playerId",
      degre: "CONCORDANT",
      source: "Faits de la feuille LNR et composition de presse du 29 novembre 2026",
      sourceUrl: "https://top14.lnr.fr/feuille-de-match/2026-2027/j10/11885-la-rochelle-perpignan",
      note:
        "La composition LNR oublie le n°22 rochelais ; ses faits font entrer Tevita Ofa à la 75ᵉ pour Sacha Elissalde, " +
        "et le journal donne « Elissalde (Ofa, 75) ». Le dossard 22 est déduit : c'est le seul resté libre.",
      decidePar: "Claude, sur les deux sources",
    },
    DRY_RUN,
  );
  console.log(DRY_RUN ? "\nSimulation — relancer sans --dry pour appliquer." : "\n✔ n°22 rendu à Ofa, attesté.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
