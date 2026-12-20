/**
 * Cherche les fiches Player qui désignent le même homme. Lecture seule.
 *
 * **Pourquoi il existe.** Tous les doublons du projet ont été trouvés par
 * hasard, parce qu'un nom coinçait sur autre chose : « Max Hicks » à côté de
 * « Maxwell Hicks » après une fusion, neuf fiches dans la seule composition de
 * Grenoble au barrage 2024-2025, dix autres révélées le 30 août 2026 en
 * relisant des feuilles officielles. Aucun contrôle ne les cherchait.
 *
 * **Et rien ne les rattraperait.** Un doublon recréé par un script d'import
 * relancé porte le nom que la feuille officielle écrit : `audit-opponent-
 * lineups.ts` le lit alors conforme et ne dit rien. `delete-orphan-players.ts`
 * non plus, la fiche portant un vrai match. C'est le trou que ce script bouche.
 *
 * **Ce qu'il ne fait pas.** Il ne fusionne rien et ne propose rien : il
 * classe et il montre ses preuves. C'est ce qui le sépare de
 * `fix-duplicate-players.ts`, qui apparie les prénoms par préfixe et par
 * inclusion — trop large pour être lancé sans revue. Ici l'arbitrage reste à
 * l'œil humain, et la fusion à `merge-players.ts`.
 *
 * **Sur quoi il s'appuie**, dans l'ordre de force :
 *
 *   CERTAIN   deux fiches au nom complet identique une fois normalisé. Rien à
 *             arbitrer : c'est le même nom écrit deux fois — sauf les
 *             `HOMONYMES_PARFAITS` de `lib/joueurs.ts`, que leurs clubs séparent
 *   FORT      même patronyme, jamais sur la même feuille, **même club**, et
 *             même dossard ou même poste. C'est la signature du doublon né
 *             d'un import : un homme, deux écritures de son prénom
 *   À VOIR    même patronyme, jamais sur la même feuille, même poste, mais
 *             des clubs différents — un transfert, ou deux hommes
 *
 * **Jamais sur la même feuille** est le garde-fou central : deux joueurs d'un
 * même match sont deux hommes. Il écarte les frères qui se sont croisés —
 * Richie et Rory Arnold le 5 février 2022, Moses et Paul Alo Emile.
 *
 * **Mais il ne suffit pas**, et le premier passage l'a montré : deux frères
 * qui n'ont jamais joué le même match restent proposés. Sacha et Mathys
 * Lotrian sortaient en tête du lot FORT, Grégory et Mattéo Le Corvec juste
 * après. C'est pourquoi le script ne fusionne rien : la table `DISTINCTS`
 * ci-dessous garde la trace des paires déjà arbitrées, et le reste demande
 * une lecture des feuilles officielles.
 *
 * Usage :
 *   npx tsx scripts/detect-duplicate-players.ts             # CERTAIN et FORT
 *   npx tsx scripts/detect-duplicate-players.ts --tout      # + À VOIR
 *
 * À relancer après tout import de masse, et après toute fusion : c'est
 * précisément une fusion qui réarme les scripts à usage unique dont le nom en
 * dur ne répond plus.
 */

import { PrismaClient } from "@prisma/client";
import { normalize } from "./lib/noms";
import { homonymeParfait } from "./lib/joueurs";

const prisma = new PrismaClient();

const TOUT = process.argv.includes("--tout");

/**
 * Paires déjà arbitrées : deux hommes, malgré le patronyme et le club.
 *
 * Vérifiée à la main comme `NOMS_DUSAGE` et `VARIANTES_DAFFICHAGE` : y ajouter
 * une ligne, c'est affirmer que ce sont deux personnes. Sans elle, le script
 * reproposerait les mêmes faux positifs à chaque passage, et l'on prendrait
 * l'habitude de sauter son résultat — ce qui le rendrait inutile.
 *
 *   Lotrian   Sacha et Mathys sont frères, tous deux passés par l'USAP, Sacha
 *             aussi par Clermont. Ils ne se croisent sur aucune feuille, d'où
 *             la proposition.
 *   Le Corvec Grégory, troisième ligne de la finale 2009, et Mattéo, de
 *             l'effectif 2025-2026. Leur confusion a déjà été démêlée par
 *             merge-duplicate-players-2026.ts, qui avait rattaché à Grégory
 *             quatre matchs de Mattéo.
 *
 * **Les seize suivantes viennent du lot À VOIR**, arbitrées le 30 août 2026 par
 * le même test que les paires FORT : lire la feuille officielle de chaque
 * fiche et voir quel prénom la source écrit. Les deux ont été confirmés à
 * chaque fois, et ce sont deux prénoms différents — souvent deux frères. Une
 * seule paire du lot était un vrai doublon, Elliott / Elliot Stooke, que les
 * deux sources écrivent « Elliott » : fusionnée, elle ne figure pas ici.
 *
 * Le club sert de repère quand le patronyme ne suffit plus : Jonathan Gray est
 * à l'UBB quand Richie est à Glasgow puis Toulouse, Jack Willis à Toulouse
 * quand Tom est à l'UBB.
 *
 * **La dernière est venue avec 2015-2016**, et le même club ne la départageait
 * pas : les deux Marty ont porté le maillot catalan, et tous deux le n°21, ce
 * qui suffit au niveau FORT. Ce sont pourtant deux hommes, et la LNR les nomme
 * l'un et l'autre en toutes lettres : « David Marty » le 21 août et le 29
 * novembre 2015, « Paul Marty » le 17 novembre et le 9 décembre 2016. Leurs
 * carrières ne se recouvrent pas — David finit en mai 2016, Paul commence en
 * novembre — et leurs postes non plus : David est le centre international,
 * n°13 sur douze de ses quinze feuilles ; Paul est ouvreur et arrière, n°10
 * puis n°15.
 *
 * **Et la suivante avec 2014-2015**, où le même club et le même n°5 ne
 * départageaient pas davantage : Henry Tuilagi, deuxième ligne et numéro 8 de
 * l'USAP sur les douze feuilles de 2014-2015, et Posolo, deuxième ligne de
 * l'effectif actuel, soixante-quatre feuilles depuis 2022-2023. Huit ans
 * séparent la dernière de l'un de la première de l'autre, et la LNR écrit
 * « Henry Tuilagi » en toutes lettres sur les feuilles de 2014-2015. Ce sont
 * le père et le fils.
 *
 * **Les deux dernières viennent de 2013-2014**, et tiennent du même motif :
 * deux hommes du même patronyme passés par l'USAP, séparés par des années et
 * rapprochés par un dossard partagé.
 *
 *   Perez     Jean-Pierre Pérez, troisième ligne aile, cinquante-cinq feuilles
 *             de 2009 à 2018 ; Alexandre Perez, demi d'ouverture, neuf
 *             feuilles de 2021 à 2023. Trois ans les séparent, et la LNR écrit
 *             « Jean Pierre Perez » sur les feuilles de 2013-2014.
 *   Bezy      Sébastien, le demi de mêlée de Toulouse puis Clermont, et
 *             Nicolas, son frère, passé par Toulouse, le Stade Français,
 *             Grenoble et Provence. Le même club et le même n°20 les
 *             rapprochaient ; leurs feuilles les nomment séparément.
 *   Campeggia Mikael, deux feuilles à Bourgoin en 2010 et 2011, et Florent,
 *             quatre à Bourgoin puis Rouen de 2016 à 2020. La LNR écrit
 *             « Mikael Campeggia » sur les premières, « Florent Campeggia »
 *             sur les secondes.
 *   Raynaud   Julien, quatre feuilles à Montauban et Albi de 2009 à 2015, et
 *             Marc, une seule — Montauban, le 29 novembre 2008, où la LNR
 *             l'inscrit ainsi au n°8. Une fiche à feuille unique mérite qu'on
 *             regarde à deux fois : ici c'est bien la source qui écrit ce
 *             prénom.
 *   Senio     John, que la LNR met au n°20 de Clermont en finale 2009 puis au
 *             n°9 de Bourgoin dès septembre, et Kevin, n°9 de Clermont à
 *             partir de 2010. Le passage de John par Clermont les rapprochait.
 *   Fernandez Patricio Fernández, l'ouvreur argentin de 2020 à 2023, et Romain
 *             Fernandez, une seule feuille — Toulon, le 22 novembre 2013, où
 *             la LNR l'inscrit ainsi au n°22. Une fiche à feuille unique
 *             mérite qu'on regarde à deux fois : ici c'est bien la source qui
 *             écrit ce prénom, huit ans avant l'arrivée de Patricio.
 *
 * **Les deux dernières viennent de 2006-2007**, et le motif ne change pas : un
 * dossard partagé au même club, à sept ans et plus d'intervalle.
 *
 *   Rouet     Sébastien, n°9 de Bayonne le 3 septembre 2006 puis de Narbonne
 *             de 2014 à 2017, et Guillaume, n°9 de Bayonne de 2013 à 2023. Le
 *             n°9 bayonnais les rapprochait ; la LNR écrit « Sebastien Rouet »
 *             sur la feuille de 2006, et Guillaume, né en 1990, avait alors
 *             seize ans.
 *   Todeschini Joaquín, n°20 de Montpellier le 11 novembre 2006, une seule
 *             feuille, et Federico, l'ouvreur international argentin du même
 *             club de 2008 à 2010. Une fiche à feuille unique mérite qu'on
 *             regarde à deux fois : la LNR y écrit bien « Joaquin
 *             Todeschini », et l'homme existe — il entraîne aujourd'hui au
 *             Chili.
 */
const DISTINCTS: [string, string][] = [
  ["Sacha Lotrian", "Mathys Lotrian"],
  // Trois paires de frères sortis par les coupes d'Europe d'avant l'EPCR, le
  // 5 septembre 2026, chacun nommé par sa propre feuille — l'ERC pour 2008,
  // ESPN pour 2011-2013 : Aled Thomas n°15 des Dragons le 19 janvier 2008,
  // Martyn quatre ans plus tard au même numéro ; Peter Sidoli n°5 en 2008,
  // Robert en 2011-2012 ; Iker Olaeta n°14 de Gernika en octobre 2012, Iñigo
  // en janvier 2013.
  ["Martyn Thomas", "Aled Thomas"],
  ["Robert Sidoli", "Peter Sidoli"],
  ["Iker Olaeta", "Inigo Olaeta"],
  ["Grégory Le Corvec", "Mattéo Le Corvec"],
  // Père et fils, tous deux n°9 de Bayonne : Julien, né en 1977, sur les
  // feuilles de 2006 à 2009 ; Baptiste, né en 2006, le 19 décembre 2026.
  ["Julien Tilloles", "Baptiste Jules Tilloles"],
  // Lot À VOIR, arbitré le 30 août 2026 sur les feuilles officielles.
  ["Jonathan Gray", "Richie Gray"],
  ["Guillaume Marchand", "Julien Marchand"],
  ["Jules Le Bail", "Clovis Le Bail"],
  ["Pagakalasio Tafili", "Paulo Tafili"],
  ["Nathanaël Hulleu", "Wilfried Hulleu"],
  ["Jack Willis", "Tom Willis"],
  ["Teddy Thomas", "Ben Thomas"],
  ["Michael Ruru", "Jonathan Ruru"],
  ["Timothé Mezou", "Corentin Mezou"],
  ["Pierre Garcia", "Gonzalo Garcia"],
  ["Keiran Williams", "James Williams"],
  ["Gareth Thomas", "Yann Thomas"],
  ["Aled Davies", "Luke Davies"],
  ["Andrew Smith", "Ollie Smith"],
  ["Chris Smith", "Fletcher Smith"],
  ["Johannes Jonker", "Rynhardt Jonker"],
  // Venue avec 2015-2016, arbitrée le 31 août 2026 sur les feuilles officielles.
  ["David Marty", "Paul Marty"],
  // Venue avec 2014-2015, arbitrée de même : le père et le fils.
  ["Henry Tuilagi", "Posolo Tuilagi"],
  // Venues avec 2013-2014, arbitrées le 31 août 2026 sur les feuilles.
  ["Jean-Pierre Pérez", "Alexandre Perez"],
  ["Patricio Fernández", "Romain Fernandez"],
  // Venues avec 2010-2011, arbitrées le 31 août 2026 sur les feuilles.
  ["Sebastien Bezy", "Nicolas Bezy"],
  ["Florent Campeggia", "Mikael Campeggia"],
  // Venue avec 2009-2010, arbitrée sur les feuilles.
  ["John Senio", "Kevin Senio"],
  // Venue avec 2008-2009, arbitrée sur les feuilles.
  ["Julien Raynaud", "Marc Raynaud"],
  // Venues avec 2006-2007, arbitrées le 3 septembre 2026 sur les feuilles.
  ["Guillaume Rouet", "Sebastien Rouet"],
  ["Federico Todeschini", "Joaquin Todeschini"],
  // Trois demis d'ouverture nommés Smith, trois clubs, trois époques : Ryan à
  // Montauban de 2006 à 2008, Fletcher à Lyon en 2022, Chris aux Lions en
  // 2026. Chacun tient son prénom de sa propre source officielle — la LNR pour
  // les deux premiers, l'EPCR, apparié au dossard, pour le troisième.
  ["Ryan Smith", "Fletcher Smith"],
  ["Ryan Smith", "Chris Smith"],
  // Venue avec 2005-2006 : le père et le fils, comme les Tuilagi. Trevor
  // Brennan, troisième ligne irlandais de Toulouse, n°19 le 23 septembre 2005
  // et n°5 le 9 septembre 2006 ; Joshua, son fils, deuxième ligne du même
  // club, cinq feuilles depuis 2021 dont un n°19. Quinze ans séparent la
  // dernière de l'un de la première de l'autre.
  ["Trevor Brennan", "Joshua Brennan"],
  // Venues avec 2004-2005, arbitrées le 4 septembre 2026 sur les feuilles.
  //   Mas       Nicolas, le pilier droit aux 128 feuilles, et Ugo, deux
  //             feuilles de banc en 2020-2021 : vingt ans les séparent. C'est
  //             un n°20 de Nicolas en 2004-2005 qui a créé la collision.
  //   Boulogne  Jordan, n°20 de l'USAP à Castres le 18 septembre 2004, une
  //             seule feuille, et Kevin, le demi de mêlée d'Albi, Biarritz et
  //             l'USAP, trente feuilles à partir de 2007. La LNR écrit
  //             « Jordan Boulogne » en toutes lettres sur celle de 2004, où
  //             elle nomme aussi Nicolas Mas au n°16 : la base est fidèle à sa
  //             source, et rien ne permet de les réunir.
  ["Nicolas Mas", "Ugo Mas"],
  ["Kevin Boulogne", "Jordan Boulogne"],
  // Venue avec la J1 de Challenge 2026-2027, arbitrée le 17 octobre 2026 sur
  // les feuilles : deux n°21 des Dragons à dix-huit ans d'écart. Andy, une
  // feuille, le 19 janvier 2008 ; Rhodri, demi de mêlée, identifiant Opta
  // 224767 à l'EPCR sur ses deux feuilles, le 7 décembre 2025 et à Newport.
  ["Rhodri Williams", "Andy Williams"],
  // Venue avec la H Cup 2005-2006, le 18 octobre 2026 : deux n°22 de Cardiff
  // à vingt ans d'écart, chacun écrit en toutes lettres par sa feuille — Lee
  // par l'ERC en octobre 2005 et janvier 2006, Ben par l'EPCR en janvier 2025.
  ["Ben Thomas", "Lee Thomas"],
  // Venue avec la H Cup 2001-2002, le 26 octobre 2026 : deux n°12 de Llanelli
  // à dix ans d'écart. Leigh, né en 1976, le 5 octobre 2001 (initiale de
  // l'ERC, prénom d'après Wikipédia) ; Jonathan, né en 1988, en 2011.
  ["Jonathan Davies", "Leigh Davies"],
  // Venue avec Pau-Perpignan du 7 novembre 2026 : deux n°22 catalans. Nicolas,
  // le demi de mêlée aux 169 feuilles ; Martin, entré à la 69ᵉ pour Mascarenc,
  // un centre, « pour sa première apparition » selon L'Indépendant du
  // lendemain. Le prénom vient des faits de la LNR, « Martin DURAND », et la
  // fiche existait déjà dans l'effectif 2026-2027.
  ["Martin Durand", "Nicolas Durand"],
];

const ARBITREES = new Set(
  DISTINCTS.flatMap(([a, b]) => [
    `${normalize(a)}|${normalize(b)}`,
    `${normalize(b)}|${normalize(a)}`,
  ]),
);

type Force = "CERTAIN" | "FORT" | "À VOIR";

interface Fiche {
  id: string;
  firstName: string;
  lastName: string;
  position: string | null;
  /** Clubs pour lesquels la fiche a joué — « USAP », ou l'identifiant du club adverse. */
  clubs: Set<string>;
  /** Dossards portés, par club. */
  dossards: Map<string, Set<number>>;
  matchs: Set<string>;
  feuilles: number;
}

interface Paire {
  force: Force;
  a: Fiche;
  b: Fiche;
  preuve: string;
}

async function main() {
  console.log(`=== Fiches joueur en double${TOUT ? " (tout)" : ""} ===\n`);

  const joueurs = await prisma.player.findMany({
    select: { id: true, firstName: true, lastName: true, position: true },
  });
  const lignes = await prisma.matchPlayer.findMany({
    select: {
      playerId: true,
      shirtNumber: true,
      isOpponent: true,
      matchId: true,
      match: { select: { opponentId: true } },
    },
  });

  const clubsParId = new Map(
    (await prisma.opponent.findMany({ select: { id: true, shortName: true } })).map((o) => [o.id, o.shortName ?? o.id]),
  );

  const fiches = new Map<string, Fiche>(
    joueurs.map((j) => [
      j.id,
      {
        ...j,
        clubs: new Set<string>(),
        dossards: new Map<string, Set<number>>(),
        matchs: new Set<string>(),
        feuilles: 0,
      },
    ]),
  );

  for (const l of lignes) {
    const f = l.playerId && fiches.get(l.playerId);
    if (!f) continue;
    // Le club d'une ligne : l'adversaire du match, ou l'USAP.
    const club = l.isOpponent ? l.match.opponentId : "USAP";
    f.clubs.add(club);
    f.matchs.add(l.matchId);
    f.feuilles++;
    if (l.shirtNumber != null) {
      if (!f.dossards.has(club)) f.dossards.set(club, new Set());
      f.dossards.get(club)!.add(l.shirtNumber);
    }
  }

  // Regroupement par patronyme normalisé : seules ces fiches-là se comparent.
  const parNom = new Map<string, Fiche[]>();
  for (const f of fiches.values()) {
    const cle = normalize(f.lastName);
    if (!cle) continue;
    if (!parNom.has(cle)) parNom.set(cle, []);
    parNom.get(cle)!.push(f);
  }

  const paires: Paire[] = [];

  for (const groupe of parNom.values()) {
    if (groupe.length < 2) continue;
    for (let i = 0; i < groupe.length; i++) {
      for (let j = i + 1; j < groupe.length; j++) {
        const a = groupe[i];
        const b = groupe[j];

        const nomComplet = (f: Fiche) => normalize(`${f.firstName} ${f.lastName}`);
        if (ARBITREES.has(`${nomComplet(a)}|${nomComplet(b)}`)) continue;
        if (nomComplet(a) === nomComplet(b)) {
          // Un homonyme parfait arbitré : deux fiches dont chacune ne joue
          // que pour les clubs d'un seul des deux hommes, et pas du même.
          const groupes = homonymeParfait(`${a.firstName} ${a.lastName}`);
          const groupeDe = (f: Fiche) => {
            const clubs = [...f.clubs].map((c) => (c === "USAP" ? c : (clubsParId.get(c) ?? c)));
            const g = groupes?.findIndex((g) => clubs.length > 0 && clubs.every((c) => g.includes(c)));
            return g == null || g < 0 ? null : g;
          };
          if (groupes && groupeDe(a) != null && groupeDe(b) != null && groupeDe(a) !== groupeDe(b)) continue;
          paires.push({ force: "CERTAIN", a, b, preuve: "nom complet identique une fois normalisé" });
          continue;
        }

        // Deux joueurs d'une même feuille sont deux hommes. Le garde-fou qui
        // écarte les frères d'office.
        const communs = [...a.matchs].filter((m) => b.matchs.has(m));
        if (communs.length > 0) continue;

        const clubsCommuns = [...a.clubs].filter((c) => b.clubs.has(c));
        const memePoste = a.position != null && a.position === b.position;

        if (clubsCommuns.length > 0) {
          const dossardsCommuns = clubsCommuns.flatMap((c) =>
            [...(a.dossards.get(c) ?? [])].filter((n) => b.dossards.get(c)?.has(n)),
          );
          if (dossardsCommuns.length > 0) {
            paires.push({
              force: "FORT",
              a,
              b,
              preuve: `même club, même dossard (n°${[...new Set(dossardsCommuns)].sort((x, y) => x - y).join(", n°")})`,
            });
          } else if (memePoste) {
            paires.push({ force: "FORT", a, b, preuve: `même club, même poste (${a.position})` });
          }
        } else if (memePoste) {
          paires.push({ force: "À VOIR", a, b, preuve: `même poste (${a.position}), clubs différents` });
        }
      }
    }
  }

  const noms = await prisma.opponent.findMany({ select: { id: true, shortName: true, name: true } });
  const club = (id: string) =>
    id === "USAP" ? "USAP" : (noms.find((o) => o.id === id)?.shortName ?? noms.find((o) => o.id === id)?.name ?? "?");

  const ORDRE: Force[] = ["CERTAIN", "FORT", "À VOIR"];
  const retenues = TOUT ? ORDRE : ORDRE.slice(0, 2);

  for (const force of retenues) {
    const lot = paires.filter((p) => p.force === force);
    if (lot.length === 0) continue;
    console.log(`--- ${force} — ${lot.length} paire(s)\n`);
    for (const p of lot.sort((x, y) => y.a.feuilles + y.b.feuilles - (x.a.feuilles + x.b.feuilles))) {
      console.log(`  ${p.a.firstName} ${p.a.lastName} / ${p.b.firstName} ${p.b.lastName} — ${p.preuve}`);
      for (const f of [p.a, p.b]) {
        console.log(
          `      ${f.id}  ${f.feuilles} feuille(s)` +
            `  ${[...f.clubs].map(club).join(", ") || "aucun club"}` +
            `  ${f.position ?? "poste inconnu"}`,
        );
      }
      console.log(
        `      npx tsx scripts/merge-players.ts --keep=<id> --drop=<id> --nom="Prénom|Nom" --dry\n`,
      );
    }
  }

  const total = ORDRE.map((f) => `${f} ${paires.filter((p) => p.force === f).length}`).join("  ");
  console.log(`=== ${joueurs.length} fiches examinées — ${total} ===`);
  if (!TOUT && paires.some((p) => p.force === "À VOIR")) {
    console.log("    « --tout » ajoute les paires À VOIR (même poste, clubs différents).");
  }
}

main()
  .catch((e) => {
    console.error("Erreur :", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
