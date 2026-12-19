# Terminish École — plateforme SaaS de gestion scolaire

Application web complète pour collèges et lycées : **inscription des élèves, saisie des notes à distance,
calcul automatique des moyennes et rangs, bulletins trimestriels et semestriels avec le logo de l'établissement,
statistiques, examens blancs et console multi-établissements** pour l'éditeur.

Elle est pensée pour être **commercialisée** : site vitrine, tarifs, demandes de démonstration, essai gratuit,
console de supervision des écoles clientes et suivi des paiements.

---

## 1. Démarrage rapide

```bash
cd ecole
npm install
npm start
```

→ http://localhost:3000

- Site commercial : `/`
- Application : `/app`

Prérequis : **Node.js ≥ 22.5** (utilise le module natif `node:sqlite`, aucune compilation nécessaire).
Le port peut être changé avec `PORT=8080 npm start`.

La base SQLite est créée automatiquement dans `ecole/data/terminish-ecole.db`.
Par défaut, elle contient seulement un compte administrateur avec un mot de passe aléatoire annoncé
une fois dans les journaux du premier démarrage. Pour obtenir **sur une installation locale uniquement**
un jeu fictif (2 établissements, 7 classes, 142 élèves), lancer `npm run seed:demo`
avec une base vide. Les raccourcis de connexion aux comptes de démonstration ne sont plus affichés
sur l'écran public de connexion.

### Comptes de démonstration (mode explicite seulement, jamais sur un site public)

| Profil | Email | Mot de passe |
|---|---|---|
| Chef d'établissement | `directeur@demo.tg` | `demo1234` |
| Enseignant (Maths) | `prof.maths@demo.tg` | `prof1234` |
| Élève / parent | `eleve@demo.tg` | `eleve1234` |
| Super administrateur (éditeur) | `admin@terminish.tg` | `admin1234` |

> Pour repartir d'une base propre : supprimez le dossier `ecole/data/` puis relancez le serveur.

---

## 2. Fonctionnalités

### Direction (chef d'établissement)
- Tableau de bord : effectifs, dossiers à compléter, progression de la saisie, moyennes par classe, meilleurs élèves, activité récente.
- Élèves : inscription unitaire, **import de listes PDF, Word `.docx`, Excel `.xlsx` et CSV** avec aperçu
  (ou lignes collées), dossier individuel, historique et export CSV. L’arrivée dans l’établissement
  (« Nouveau / Nouvelle », « Ancien / Ancienne » ou « À préciser ») est distincte du statut actif/archivé.
- Classes : cycles collège (trimestres) / lycée (semestres), séries, titulaire, matières et coefficients.
- Matières : bibliothèque de l'établissement, groupes disciplinaires.
- Enseignants : comptes et **affectations classe × matière** (matrice de cases à cocher).
  **Le chef est le seul à gérer les identifiants** : 🔑 *Nouveaux identifiants* (mot de passe lisible,
  affiché **une seule fois**, sessions de l'enseignant fermées), 🚫 *Retirer l'accès* / ✅ *Rétablir*,
  et panneau **🔔 Demandes de mot de passe** alimenté par le lien « Mot de passe oublié » de l'écran
  de connexion.
- Bulletins : calcul automatique, appréciations et décisions, **publication aux familles**, impression
  individuelle ou de toute la classe, export CSV, et **grille complète en paysage** : Interro et DS sous
  « Notes de classes », Moy. Classe, Notes Comp., Moy. Trimes., Coef. et Moy. Pondérée, total des absences
  par période, rubriques du conseil, décision et appréciation. Les absences sont saisies comme un total
  trimestriel ou semestriel, sans pointage journalier. Les bulletins de composition seule restent disponibles.
- Surveillants : comptes créés par la direction, affectés à une ou plusieurs classes et limités à la saisie
  des absences par période ; ils ne peuvent consulter ni modifier les notes, bulletins ou statistiques.
- Statistiques : par classe, par matière et pour tout l'établissement (moyenne, min/max, médiane, écart-type,
  taux de réussite, histogramme, classements) + **volet composition** : nombre d'élèves ayant la moyenne
  (≥ 10), n'ayant pas la moyenne (< 10), non notés, **répartition « qui a 1, qui a 2, qui a 3… »** et
  tableau composition par matière. Le **rapport imprimable** regroupe les niveaux et synthétise par matière
  combien d'élèves ont ≥ 10/20 ; une option ajoute les effectifs de chaque note entière de 1 à 20
  (notes décimales arrondies au plus proche ; 0/20 compte parmi les notés sans colonne de ventilation).
- **Fusion de classes** : réunissez plusieurs divisions d'un même niveau (6ème A + B + C) pour obtenir
  **un seul classement** (rangs recalculés sur l'ensemble), la **meilleure et la plus faible note de chaque
  matière** (nom de l'élève + sa classe), la **répartition note par note** par matière (« combien ont 1,
  puis 2, puis 3… en maths ») et la **répartition des moyennes** (« combien ont 10, 11, 12… »).
  Fonctionne aussi sur un examen blanc et en mode « composition seule » ; export CSV.
- Examens blancs : planification des épreuves (date, heure, durée, salle, coefficient), saisie des notes,
  résultats comparables aux bulletins de période. Un accès direct à l'import de listes de classe permet
  d'inscrire les élèves dans leurs classes avant de saisir les épreuves.
- **Décision finale** : seuil réglable, moyenne annuelle sur les trois trimestres ou deux semestres,
  aperçu élève par élève, confirmation des passages 6ème → 5ème, 5ème → 4ème, 4ème → 3ème et
  2nde → 1ère (choix de la division/série), historique et ouverture de l'année suivante.
- Paramètres : identité, **logo importé**, titre du chef, année scolaire, devise, formule de calcul des
  moyennes, ouverture/clôture des périodes, changement de mot de passe. Une fois des résultats saisis,
  l'année ne se change plus ici : utilisez « Décision finale » pour la suivante. La saisie dans
  Paramètres sert à corriger l'année initiale, **pas à ouvrir la nouvelle année**.
- Abonnement : tarif **mensuel selon les élèves actifs**, paiement Mixx by Yas ou Moov Money,
  déclaration par **capture ou référence + téléphone**, contrôle humain, historique et **reçus PDF validés**.

### Enseignant
- Connexion à distance depuis n'importe quel appareil.
- Accès **limité à ses classes et matières** (contrôlé côté serveur).
- Saisie de la note de classe, du devoir et de la composition avec calcul de moyenne en direct, navigation clavier (`Entrée`),
  enregistrement des seules cases modifiées, verrouillage si la période est clôturée.
- Sur **Android**, l'écran « Saisie des notes » présente **une fiche par élève**, avec de grands champs
  numériques et les absences à cocher ; sur **ordinateur**, il reste un tableau. Choisissez la classe,
  la matière et la période, saisissez 0 à 20 (virgule ou point acceptés) et touchez **« Enregistrer les notes »**.
  Un indicateur signale les modifications en attente et prévient avant de quitter sans enregistrer.
- Saisie des épreuves d'examen blanc, avec la même présentation adaptée au téléphone.
- Consultation des bulletins et statistiques de ses classes, impression.
- Rapport imprimable des compositions pour les classes autorisées, regroupées par niveau/cycle.

### Surveillant
- Compte créé et géré par la direction, avec des classes explicitement affectées.
- Saisie du **nombre total d’heures d’absence par élève et par période** (trimestre ou semestre).
- Navigation limitée à ces classes et à la page Absences : aucun accès aux notes, matières, bulletins ou statistiques.

### Élève / parent
- Espace personnel : bulletins **uniquement après publication** par la direction.
- Moyenne, **rang dans la classe**, mention, appréciation et détail par matière ; impression du bulletin.

### Éditeur (SaaS)
- Console multi-établissements : nombre d'écoles, élèves, revenus, essais en cours.
- Création d'un établissement client + compte direction.
- Suivi des demandes entrantes du site vitrine.
- **Validation des paiements Mobile Money** déclarés par les écoles (Mixx by Yas / Moov Money),
  prolongation automatique de l'abonnement à la validation, **reçus PDF**.
- Configuration des **numéros de réception Mixx/Moov** et suivi de l’alerte WhatsApp (désactivée sans API officielle).
- Enregistrement des paiements hors ligne, création d'établissements, suivi des demandes.
- **Correction des activations erronées** : annulation tracée de la dernière activation manuelle,
  restauration du statut, de la formule et de l'échéance précédents ; suspension prudente pour les
  anciennes activations ou les paiements en ligne, sans suppression des transactions.

---

### Importer une liste de classe (PDF, Word, Excel ou CSV)

1. La direction ouvre **Scolarité → Élèves → « Importer un fichier »** (ou
   **Évaluations → Examens blancs → « Importer un fichier »**).
2. Choisissez une **classe déjà créée** par défaut, puis un PDF, un Word **`.docx`**, un Excel **`.xlsx`** ou
   un **`.csv`**. Cliquez sur **« Lire le fichier »** si la lecture ne démarre pas automatiquement. Les fichiers
   sont lus localement par le serveur, sans service externe. Pour les PDF scannés sans texte, l'application
   essaie un OCR français local : relisez soigneusement le résultat.
3. Dans l'**aperçu**, corrigez noms, classes, matricules, dates, sexes, arrivée et statut scolaire
   (« Nouveau / Doublant / Triplant / Quatriplant ») ; décochez les lignes à écarter, puis cliquez sur
   **« Confirmer l’inscription »**. Les doublons et classes inconnues sont signalés.
   **La lecture et la vérification ne créent aucun élève.**

**Nom + classe uniquement obligatoires** dans cet import. Prénom(s), sexe, naissance et matricule peuvent
rester vides. Un matricule manquant est généré ; aucun sexe ni tuteur n'est inventé. Si la liste n'indique
pas l'arrivée ou le statut scolaire, ils restent **« À préciser »** : une liste peut contenir des élèves
anciens ou redoublants. Un fichier CSV/Word/Excel avec une colonne « Statut scolaire » explicite reconnaît
« Nouveau », « Doublant », « Triplant » ou « Quatriplant » (féminin accepté). Une colonne « Statut » contenant
« actif/inactif » ne sert **pas** à déduire un redoublement. L'export CSV conserve les trois champs distincts.

Dans **Scolarité → Élèves → Compléter/Modifier**, le champ **Statut scolaire (dans ce niveau)** prend les
valeurs Nouveau/Nouvelle (première année dans ce niveau), Doublant/Doublante (deuxième), Triplant/Triplante
(troisième), Quatriplant/Quatriplante (quatrième **ou plus**) ou « À préciser ». Le chef peut le corriger ;
les dossiers **déjà enregistrés** restent « À préciser », sans inventer leur passé. Le champ **Arrivée dans
l'établissement** demeure séparé : « Nouveau/Nouvelle dans l'établissement » devient « Ancien/Ancienne »
uniquement à l'ouverture de l'année suivante. **Archivage du dossier** (Actif/Archivé) est dans une rubrique
séparée de la fiche : lui seul détermine l'effectif facturé. Aucun de ces changements n'efface les notes.

**Compléter plus tard :** après confirmation, cliquez sur **« Voir les dossiers à compléter »** ; ou ouvrez
**Scolarité → Élèves → « À compléter »**, puis **« Compléter »** à côté de l'élève. La liste montre les
renseignements manquants (naissance, sexe, prénom, tuteur, téléphone, arrivée ou statut scolaire). Ils
restent facultatifs : leur absence n'empêche ni l'inscription ni la saisie des notes.

**Limites :** 8 Mo et 300 élèves par fichier/confirmation ; jusqu'à 15 pages PDF (6 scannées avec OCR),
15 tableaux Word ou 15 onglets Excel ; CSV jusqu'à 2 000 lignes. Les anciens formats `.doc` et `.xls`
ne sont pas pris en charge : enregistrez-les d'abord en `.docx` ou `.xlsx`. En cas de mise en page complexe,
relisez les lignes signalées « À vérifier ». Les doublons sont revérifiés côté serveur lors de la confirmation
(matricule ou même nom et prénom dans l'établissement) ; réimporter un fichier n'en crée pas de nouveaux.
Les octets des fichiers et les images OCR ne sont pas conservés par l'application.

L'OCR fonctionne avec les dépendances locales installées depuis `package-lock.json`. Si une future version
modifie ces dépendances, sauvegardez la base avant de les mettre à jour. Sur alwaysdata, **si `npm ci` affiche
`Killed`, ne le relancez pas** : utilisez l'installateur léger décrit dans `HEBERGEMENT.md` pour restaurer
`node_modules` avant tout redémarrage. La lecture des captures réutilise `@napi-rs/canvas`,
`tesseract.js` et la langue française déjà déclarés dans le projet ; vérifiez leur présence avant
un éventuel déploiement, sans relancer `npm ci` sur alwaysdata.

### Décision finale et changement d'année

**Chemin : Évaluations → Décision finale** (également accessible depuis **Résultats → Décision finale**).
Ce parcours est réservé au chef d'établissement. Faites une **sauvegarde SQLite avant la mise à jour de
l'application**, puis vérifiez que les listes et les notes sont complètes avant toute confirmation.

1. Dans **Paramètres → Périodes & verrouillage**, clôturez les trois trimestres du collège et/ou les deux
   semestres du lycée, puis enregistrez. L'aperçu reste possible avant cette clôture, pas la validation.
2. Dans **Décision finale**, choisissez la classe (6ème, 5ème, 4ème ou 2nde), la **classe supérieure précise**
   (division/série) et le **seuil de passage sur 20** (10 par défaut, modifiable). Cliquez sur **Voir l'aperçu** :
   chaque élève apparaît avec ses moyennes de période, sa moyenne annuelle et la décision envisagée.
   Si plusieurs divisions/séries existent, choisissez **la classe supérieure de chaque admis** dans le tableau
   (par exemple 1ère A pour l'un et 1ère D pour un autre) : l'aperçu se recalcule.
3. Cliquez sur **Confirmer le passage** et acceptez la confirmation. Seuls les admis sont déplacés ; les autres
   restent dans leur classe. Recommencez pour chaque classe concernée, y compris les divisions parallèles.
   Un élève sans moyenne pour **au moins une** période est « Période manquante » et ne passe pas. Si les notes
   ou l'effectif changent entre aperçu et validation, il faut demander un nouvel aperçu. Une décision déjà
   validée peut être annulée *avant l'ouverture de la nouvelle année* si la classe des élèves n'a pas changé
   et qu'aucune nouvelle note n'a été enregistrée dans la classe supérieure.
4. Une fois toutes les décisions validées et toutes les périodes clôturées, cliquez sur **Ouvrir l'année
   suivante** : de nouvelles périodes sont créées, les notes de l'année terminée ne sont ni effacées ni
   copiées. Les bulletins et classements antérieurs sont accessibles en sélectionnant leur **année dans
   Bulletins ou Résultats** ; les décisions se retrouvent dans **Décision finale → Décisions enregistrées**.
   À cette ouverture, les élèves « Nouveau/Nouvelle » de cet établissement deviennent « Ancien/Ancienne ».
   **Le statut scolaire évolue aussi** selon la photo de la classe de l'année terminée : même niveau (même
   si la division change) → nouveau devient doublant, doublant devient triplant, puis quatriplant ;
   changement de niveau → nouveau dans ce niveau. En cas d'historique scolaire inconnu, le maintien dans
   le même niveau laisse « À préciser » : la direction peut le corriger. Les dossiers sans classe ou
   archivés ne sont pas modifiés ; l'état actif/archivé et l'effectif facturé ne changent pas.
   Après l'ouverture, une ancienne décision ne peut plus être annulée et les anciennes notes sont protégées.

**Calcul :** moyenne annuelle = moyenne arithmétique des **3 moyennes trimestrielles** (collège) ou des
**2 moyennes semestrielles** (lycée), calculées à partir des notes ordinaires selon la formule de l'établissement.
Le seuil est inclusif (`moyenne ≥ seuil`), avec deux décimales au plus. Il n'y a pas d'arrondi à l'entier,
ni de passage automatique si une moyenne manque. Les examens blancs ne participent pas à ce calcul.

À la première validation, l'application conserve l'effectif, la formule, les intitulés de classes et les
matières/coefficient(s) de l'année : les bulletins anciens gardent leurs moyennes lorsque ces réglages
changent **l'année suivante**. Tant qu'une décision est en cours pour l'année présente, la formule et la
structure des classes/matières sont verrouillées. L'historique des décisions garde toujours la moyenne
annuelle, le seuil et la destination effectivement validés. Ne supprimez pas une base SQLite ou un élève
doté de résultats : privilégiez l'archivage.

---

## 3. Règles de calcul

- Moyenne par matière (paramétrable par établissement) :
  - `co2` (défaut) : `(moyenne de la note de classe et du devoir + 2 × composition) ÷ 3`
  - `moy_co` : `(moyenne de la note de classe et du devoir + composition) ÷ 2`
  - une absence ou une note non saisie est exclue. Les identifiants techniques `devoir1` et `devoir2`
    restent inchangés pour conserver toutes les notes existantes ; seul le nom affiché change ;
- Moyenne générale : `Σ (moyenne matière × coefficient) ÷ Σ coefficients` (seules les matières évaluées comptent).
- Dans la grille du bulletin, **Moy. Classe** affiche la moyenne des notes de classe (`devoir1` et `devoir2`
  lorsqu’elles existent) ; **Moy. Trimes.** et **Moy. Pondérée** reprennent respectivement la moyenne
  existante et ses points pondérés. Cette présentation n’altère ni les notes ni la formule de calcul.
- Absences : total entier saisi par élève et par période ; une valeur non saisie reste explicitement
  « Non renseigné » sur le bulletin (elle n’est pas présentée comme zéro).
- Rang : classement « compétition » (1, 1, 3…), non classé si aucune moyenne. Il figure sur **chaque
  bulletin** (bloc « Résultats et positionnement » + colonne Rang par matière) et sur les **relevés
  d'examens blancs**.
- **Bulletin de composition seule** (`?mode=composition`) : la moyenne de chaque matière devient la note
  de composition ; les moyennes générales et les rangs sont recalculés sur ces notes. Utile en fin de
  trimestre pour ne sortir que les compositions.
- Mentions : < 10 Insuffisant, 10–12 Passable, 12–14 Assez bien, 14–16 Bien, 16–18 Très bien, ≥ 18 Excellent.
- Statistiques : moyenne, min, max, médiane, écart-type (population) et taux de réussite (≥ 10/20).
- Collège : 3 trimestres. Lycée : 2 semestres.

---

## 4. Abonnement mensuel et Mobile Money (Togo)

Le **seul nouveau parcours** est **Direction → Administration → Abonnement** : un mois, payé
par **Mixx by Yas** (`+228 93 15 01 78`) ou **Moov Money** (`+228 97 24 30 86`). Le
serveur compte les élèves enregistrés avec `statut = actif` dans **cet établissement** :

| Élèves actifs dans l'application | Prix pour un mois |
|---|---:|
| 0 à 299 | **7 500 F CFA** |
| 300 à 999 | **15 000 F CFA** |
| 1 000 et plus | **20 000 F CFA** |

Les élèves archivés ne comptent pas. Le montant et l'effectif sont enregistrés au moment de la
déclaration et revérifiés avant validation (si l'effectif a fait monter le tarif, l'éditeur est averti
et ne peut pas valider ce paiement insuffisant). Le client ne peut pas choisir un autre forfait, une
autre durée ou un autre prix ; l'encaissement direct par l'éditeur est également limité au tarif en
vigueur et à 30 jours. Les anciens forfaits et reçus **ne sont pas effacés**.

1. L'école consulte le tarif, paie par Mixx ou Moov vers le numéro affiché et garde le SMS.
2. Elle choisit **une seule des deux options** : **importer une capture d'écran** PNG/JPEG (2,5 Mo)
   **ou saisir l'identifiant de transaction et le numéro du payeur**. Avec une capture, ces deux
   champs sont facultatifs : l'OCR français local essaie de les lire. S'ils restent illisibles, la
   direction peut quand même transmettre l'image ; l'éditeur lit le justificatif et son propre relevé.
3. Un dossier **en attente** apparaît dans **Console → Paiements** avec l'école, le prix, l'effectif,
   le réseau, l'ID, le téléphone, les valeurs lues et les avertissements. Seuls le chef concerné
   et le super-administrateur peuvent voir l'image ; elle est recomposée sans métadonnées dans le
   dossier privé `data/preuves-paiement/`, jamais dans `/public` ni envoyée sur WhatsApp.
4. L'éditeur confirme **sur son propre relevé Mobile Money** le numéro, la référence et la somme ;
   la capture (même avec OCR) et le SMS de l'école **ne prouvent pas l'encaissement**. Il clique
   **« Autoriser le reçu »** ou rejette avec un motif. Le reçu PDF et l'activation n'existent
   qu'après son accord. Les écoles suspendues restent en consultation et peuvent payer pendant ce délai.

La console montre toujours les dossiers, même sans WhatsApp. **L'alerte WhatsApp automatique n'est
pas opérationnelle sans l'API officielle configurée** ; un lien `wa.me` de contact n'est pas un envoi
automatique. Quand l'API Business Cloud, le destinataire consentant et un modèle approuvé sont prêts,
la déclaration déclenche l'envoi des **six champs** : nom de l'école, montant, numéro du payeur (ou
« non précisé »), réseau et ID de transaction (ou « à lire sur la capture »), référence interne du
dossier, effectif. L'API peut accepter un message sans garantir sa remise ; son état est affiché dans
la console et un bouton **« Renvoyer »** est prévu en cas d'échec. Jamais de validation automatique.

**Protection :** au plus 10 déclarations en attente par école ; doublons de référence/opérateur et
de capture refusés ; images limitées en taille et en pixels, converties en JPEG, stockées sous un nom
aléatoire avec droits privés. L'OCR n'enregistre pas le texte brut. Les reçus et historiques antérieurs
restent disponibles. Sauvegardez **la base ET `data/preuves-paiement/`** ensemble en cas de migration :
`npm run backup` ne copie que la base SQLite. Ne publiez pas les captures ni le `.env` dans Git.

### Corriger une activation faite par erreur (super-administrateur)

- **Console → Paiements** : sur la **dernière activation manuelle** de l'école, cliquez sur
  **« Annuler l'activation »**, indiquez le motif puis **« Confirmer »**. Le statut, la formule et
  l'échéance *d'avant cette activation* sont restaurés. La transaction reste en base avec le statut
  « Activation annulée », son montant, sa référence, la date, l'administrateur et le motif. Le total
  « Validé » n'inclut plus cette validation ; le montant apparaît séparément « Activations annulées ».
- **Console → Établissements** : le même bouton annule la dernière modification traçable (y compris
  une activation directe via la liste). **« Suspendre »** est proposé si l'activation précède cette
  mise à jour ou si un paiement en ligne doit être vérifié auprès du prestataire. La suspension
  conserve l'échéance et les transactions ; elle peut être annulée pour rétablir le statut précédent.
  L'onglet **« Historique des modifications et annulations »** montre les motifs et les auteurs.

**Sécurité :** seul le super-administrateur agit ; un motif de 5 à 300 caractères est obligatoire ;
le serveur refuse d'annuler un paiement si une autre activation/modification est intervenue depuis.
Pour corriger plusieurs erreurs successives, commencer par **la plus récente**. Les opérations sont
atomiques en SQLite ; une annulation ne supprime ni une école ni un élève. Une activation faite avant
cette version n'a pas d'état antérieur enregistré : ne pas deviner cet état, choisir la suspension.
Les paiements en ligne ne sont **jamais annulés par la console** : voir le prestataire si nécessaire.
Un webhook tardif ne réactive pas une validation annulée ou rejetée.

**Important :** annuler une activation ou suspendre un établissement **ne rembourse pas** le paiement
réel (Mobile Money, espèces, virement). Vérifiez le relevé et régularisez/remboursez séparément ; un
reçu déjà téléchargé ne peut pas être effacé chez son destinataire.

### Établissement suspendu : consultation seulement
Le statut **« suspendu »** conserve la connexion des comptes de l'établissement (direction,
enseignants, familles) et leurs droits **de lecture et de téléchargement** selon leur profil : notes,
élèves, résultats, bulletins imprimables, PDF de résultats et reçus déjà validés. Un bandeau l'indique
sur chaque page ; la grille des notes devient non modifiable. Le serveur revérifie le statut de l'école
à **chaque requête authentifiée** et rejette les créations/modifications/suppressions scolaires avec
`HTTP 403` et le code `ABONNEMENT_SUSPENDU` : ce blocage ne dépend pas de l'interface.

Restent possibles pour la direction : consulter l'abonnement et déclarer un paiement Mobile Money
(capture ou référence + téléphone). Les anciennes initiations de paiement en ligne sont désactivées ;
l'éditeur vérifie chaque nouveau règlement avant toute réactivation. La déconnexion, le changement du mot de passe personnel
et le calcul de l'aperçu de passage (sans écriture) restent possibles. La récupération du mot de passe
par les voies habituelles reste disponible. Après validation du paiement ou réactivation par l'éditeur,
les écritures reviennent **sans reconnexion** (bouton « Vérifier l'activation » ou navigation).
Les écoles **« actif »** et **« essai »**, ainsi que la console du super-administrateur, ne sont pas
restreintes. La suspension ne rembourse pas un paiement et n'annule pas l'historique.

### Reçus PDF
Chaque paiement validé génère un **reçu PDF A4** téléchargeable (bouton 📄 dans l'historique de l'école ou
dans la console éditeur) : montant, formule, durée, moyen de paiement, référence opérateur, période couverte,
identité de l'éditeur, mention légale et empreinte de vérification. L'identité imprimée (nom commercial,
ville, téléphone, email) se règle dans la console.

### Logos et Cloudinary (optionnel)

Le logo de l'établissement est stocké en **data URL dans la base** : il s'imprime sur les bulletins et les
relevés même hors ligne, et rien ne dépend d'un service externe.

Si `CLOUDINARY_URL` (ou les trois variables `CLOUDINARY_*`) sont renseignées, une copie optimisée du logo
est en plus envoyée sur le CDN ; son URL est enregistrée dans `etablissements.logo_url` et utilisée en priorité
pour l'affichage. La data URL reste en base et sert de **repli automatique** si le CDN est injoignable.

- Seuls PNG, JPEG et WebP sont envoyés (le SVG reste local : quelques Ko, aucun intérêt à le déporter).
- Un identifiant stable (`ecole-<id>`) est réutilisé : un nouveau logo remplace l'ancien, sans doublon.
- Tout échec réseau ou de quota est silencieux : le logo local reste utilisé, un avertissement est renvoyé à
  l'interface et journalisé côté serveur.
- État visible dans Console → Paiements → Cloudinary.

### Anciennes passerelles en ligne (historique uniquement)

Les routes de **nouvelle** initiation CinetPay et PayDunya renvoient `HTTP 410` même si des clés
subsistent : elles ne doivent pas activer directement un reçu à la place de l'éditeur. Les webhooks
conservés ne traitent que les dossiers **déjà initiés** avant cette mise à jour, après confirmation
auprès du prestataire ; aucun nouveau lien n'est créé. Les frais et critères d'ouverture d'un compte
marchand ne sont **pas** présumés nuls. Le parcours actuel utilise les numéros Mobile Money choisis
par l'éditeur, et ne réclame ni carte bancaire, ni identifiants de passerelle.

### Configurer plus tard l'alerte WhatsApp officielle

Dans le `.env` **privé du serveur** seulement (jamais dans un chat, une capture ou un dépôt), définir
`WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_ADMIN_DESTINATION` (format
international `228…`), `WHATSAPP_TEMPLATE_NAME` et `WHATSAPP_TEMPLATE_LANG` (`fr` par défaut).
Le destinataire doit accepter de recevoir les messages ; enregistrer auprès de Meta un modèle approuvé
avec **6 paramètres de texte** dans l'ordre indiqué plus haut. Le nom par défaut du modèle est
`terminish_paiement`. `WHATSAPP_GRAPH_VERSION` (par défaut `v23.0`) permet de suivre la version
supportée de l'API. Sans ID, jeton et numéro de destination valides, l'API est **désactivée** :
aucune requête WhatsApp n'est envoyée. Voir `ecole/.env.example` pour les noms des variables,
**sans y coller de vrais secrets**. L'envoi renvoie « accepté » ou « non remis » ; contrôler aussi
la remise dans la console officielle Meta. Aucun test réel d'envoi n'est possible sans configuration.


---

## 5. Architecture

Monolithe léger, sans étape de build :

```
ecole/
├── server/
│   ├── db.js        schéma SQLite, helpers, jeu de démonstration
│   ├── stats.js     moteur de calcul (moyennes, rangs, statistiques)
│   ├── print.js     génération des bulletins HTML imprimables (A4)
│   ├── recu.js      reçu de paiement PDF (A4)
│   ├── paiements.js Mobile Money, CinetPay, PayDunya
│   ├── cloudinary.js miroir optionnel des logos sur le CDN
│   └── index.js     API REST, authentification, contrôle d'accès
├── public/
│   ├── index.html   site commercial (fonctionnalités, tarifs, contact)
│   ├── app.html     coquille de l'application
│   ├── css/styles.css
│   └── js/util.js, js/app.js  SPA (vanilla JS, routage par hash)
├── data/            base SQLite (ignorée par Git)
├── deploy/          Caddyfile, nginx.conf, systemd, gratuit/ (PC : lanceur, lien stable, service), vm/ (serveur 24 h/24)
├── Dockerfile, docker-compose.yml, render.yaml
├── DEPLOIEMENT.md   guide de mise en ligne pas à pas
├── LIEN-ETERNEL.md  adresse fixe gratuite sans carte (Tailscale Funnel ; Oracle en annexe)
├── FIREBASE.md      publier sur Firebase : ce qui marche sans carte
├── STOCKAGE-EXTERNE.md  Cloudinary, Drive, MEGA, multi-comptes
└── DEPLOIEMENT-GRATUIT.md  mise en ligne à 0 F (ordinateur + Cloudflare Tunnel)
```

- Sessions : cookie `HttpOnly` + table `sessions` (30 jours).
- Mots de passe : `scrypt` avec sel aléatoire, comparaison à temps constant.
- Isolation multi-tenant : chaque requête est filtrée par `ecole_id` issu de l'utilisateur connecté ; les
  enseignants sont en plus restreints à leurs affectations (classes **et** matières).

### Qui peut voir quoi, qui peut modifier quoi

| | Chef d'établissement | Enseignant | Surveillant | Élève / parent |
|---|---|---|---|---|
| Classes visibles | toutes | classes affectées | **classes affectées** | la sienne |
| Matières et saisie des notes | toutes | **seulement les siennes** (classe + matière) | **aucun accès** | — |
| Notes et statistiques | toutes | classes accessibles | **aucun accès** | résultats publiés du sien |
| Bulletins imprimables | toutes ses classes | ses classes seulement | **aucun accès** | le sien, si publié |
| Saisie des absences | oui | non | **oui, par période et pour ses classes** | — |
| Comptes surveillants et affectations | **gère** | non | non | non |
| Rapport imprimable des compositions | oui | ses classes | **aucun accès** | non |
| Journal de saisie (qui a modifié quoi) | **oui** | non | non | non |
| Liste des enseignants | oui | non | non | non |
| Création d'élèves, classes, matières, périodes | oui | non | non | non |

Concrètement : un professeur de Physique-Chimie qui ouvre la grille de Mathématiques de la même
classe reçoit un **403** ; son menu ne propose d'ailleurs que ses propres matières. Le cloisonnement
est fait **côté serveur** (`canAccessClasse` + `canSaisir`), pas seulement dans l'interface.
La direction contrôle tout cela depuis `Enseignants → affectations` (une ligne = une matière dans
une classe). Deux professeurs affectés à la **même** matière peuvent co-saisir : c'est voulu
(remplacement, co-enseignement), et chaque note garde la trace de qui l'a modifiée en dernier
(`notes.saisi_par` + `notes.modifie_le`), visible dans le **journal de saisie** de la page
« Saisie des notes ».

Les surveillants utilisent une table d'affectation distincte (`surveillants_classes`) et des endpoints
propres (`/api/absences/classe`). Le serveur refuse toute autre route contenant des notes ou des bulletins,
y compris l'URL d'impression individuelle.

Autres verrous : une période **clôturée** (`parametres → Périodes`) refuse toute nouvelle saisie aux
enseignants ; une note ne peut viser qu'un élève de la classe de l'évaluation.
- Bulletins imprimables : page HTML A4 **paysage** autonome (`/print/bulletin/:id`, `/print/classe/:id`),
  impression navigateur ou « Enregistrer au format PDF ». La direction, l'enseignant affecté ou l'élève
  concerné (si publié) peuvent y accéder ; les surveillants en sont exclus.

### Bulletin : professeurs et signatures

| Élément du bulletin | D'où il vient |
|---|---|
| Nom de la matière | `matieres.nom` (lycée) ou `matieres.nom_college` si la classe est au collège |
| Nom du professeur, sous chaque matière | affectations (classe + matière) |
| **Colonne « Signature du professeur »**, à droite du tableau | signature importée de l'enseignant affecté à la matière (case vide s'il n'en a pas : elle se signe à la main sur le bulletin imprimé) |
| Bloc « Le Professeur titulaire » | `classes.titulaire_id` → nom **et signature** de l'enseignant |
| Bloc « Le Chef d'Établissement » | `etablissements.chef_nom` / `chef_titre` + photo officielle de cet établissement, liée au nom imprimé (ou signature d'un directeur actif portant ce nom pour les anciens comptes) |
| Le tuteur | **supprimé du bulletin** (les coordonnées du tuteur restent dans la fiche élève) |

La signature s'importe **une seule fois** : console → *Enseignants* → ✏️ → zone de dépôt
(glisser une photo, coller avec `Ctrl+V`, ou choisir un fichier). Elle est réduite à 600 px dans le
navigateur, puis enregistrée dans `data/media/signatures` (ou `TERMINISH_DATA_DIR/media/signatures`).
Les signatures sont conservées **localement, même si MEGA/Cloudinary est configuré** : un lien de partage
MEGA n'est pas une image affichable et une URL distante peut échouer à l'impression. Le serveur incorpore
la photo au bulletin avant l'impression ; faites la sauvegarde de `data/media` en plus de SQLite.
Les anciennes photos stockées sur un fournisseur distant sont incorporées si leur lien public est
encore lisible. Sinon le bulletin signale le nom concerné à l'écran et laisse une place pour signer
à la main : il faut réimporter la photo dans *Enseignants → ✏️*.
Le chef d'établissement importe la photo officielle depuis *Paramètres → Logo & signature* →
*Enregistrer la signature du chef*. Cette même signature est apposée **à la fin des relevés de classe et
fusionnés d'examens blancs**. Si son nom change, l'ancienne photo n'est pas attribuée au nouveau chef ;
elle reste enregistrée et une nouvelle photo peut être importée. Pour les écoles existantes, la signature
d'un compte directeur actif n'est utilisée que si son nom correspond au nom affiché. Si la photo manque,
le relevé garde un emplacement pour signer à la main (un fichier introuvable est signalé).
L'impression par le bouton attend que les images soient chargées et avertit si l'une manque.

### Identifiants des enseignants (récupération de mot de passe)

Il n'y a **pas d'envoi d'e-mail** dans la plateforme (contrainte 0 F). La récupération passe donc par
le chef d'établissement, seul habilité :

| Situation | Ce que fait le chef | Effet |
|---|---|---|
| Un enseignant a perdu son mot de passe | *Enseignants* → 🔑 | Nouveau mot de passe lisible (ex. `baobab-solide-4821`), affiché **une seule fois**, copiable ; anciennes sessions fermées, compte réactivé, demandes marquées traitées |
| Il veut imposer un mot de passe connu | 🔑 → champ « Mot de passe imposé » | Le mot de passe choisi est appliqué (minimum 6 caractères) |
| Il veut retirer l'accès immédiatement | 🚫 | `actif = 0` : sessions fermées (déconnexion immédiate), affectations retirées ; les notes déjà saisies sont conservées |
| Il veut rétablir | ✅ | `actif = 1`, l'enseignant se reconnecte et les affectations peuvent être réattribuées |

L'enseignant, lui, ne peut **jamais** se redonner un accès : l'endpoint est réservé à la direction
(`directionOnly`). Depuis l'écran de connexion, « Mot de passe oublié ? » dépose pour l'enseignant
une **demande** (`demandes_mdp`) qui apparaît en haut de la page *Enseignants* ; seul le chef lui
communique ses nouveaux identifiants. **Aucun e-mail de réinitialisation n'est envoyé à un enseignant.**

Pour les **chefs et le super-administrateur seulement**, ce même formulaire envoie un **lien Gmail** vers
l'adresse e-mail de connexion, *si le serveur Gmail est configuré*. Ouvrir le lien, choisir un mot de
passe d'au moins 12 caractères, puis se reconnecter. Le lien expire au bout de **30 minutes**, n'est
utilisable **qu'une fois** et ferme les anciennes sessions. La base ne conserve que l'empreinte du
jeton ; un nouveau lien n'est envoyé au même compte qu'après **10 minutes**. Une réponse identique est
donnée pour les comptes inconnus et les différents rôles (aucune adresse existante divulguée).

**Activer Gmail sur l'hébergement :** dans le fichier privé `~/app/.env` (ne jamais le publier dans Git,
ni communiquer son contenu dans un chat), ajouter :

```dotenv
APP_PUBLIC_URL=https://votre-compte.alwaysdata.net
GMAIL_USER=votre-adresse@gmail.com
GMAIL_APP_PASSWORD=
```

Activer la validation en deux étapes dans son propre compte Google et créer un **mot de passe
d'application** Gmail ; le placer soi-même, uniquement dans la dernière ligne du `.env` sur le serveur,
puis protéger le fichier (`chmod 600 ~/app/.env`), installer les nouvelles dépendances (`npm ci --omit=dev`)
et redémarrer le site dans **alwaysdata → Web → Sites → Redémarrer**. `APP_PUBLIC_URL` est l'origine
**publique en HTTPS** du site, sans `/app` ni slash final. Sans ces **trois** valeurs valides, le
formulaire indique honnêtement que l'e-mail n'est pas disponible ; les demandes enseignants restent
fonctionnelles. **Aucun envoi réel Gmail n'est garanti sans un test depuis l'hébergement** (boîte de
réception et indésirables ; si besoin, consulter les journaux du site).

### Bulletins de composition seule

- Interface : *Bulletins* → **Type de bulletin → Composition seule**, puis 🖨️ *Bulletins de composition*.
- URL directe : `/print/classe/:classeId?periode_id=…&mode=composition` (ou `/print/bulletin/:eleveId?...`).
- Le bulletin complet affiche **Note de classe → Devoir → Composition**. En mode « Bulletin de
  composition », les colonnes Note de classe / Devoir disparaissent ; seules les compositions et les
  moyennes de composition sont imprimées, avec le rang
  recalculé sur ces notes.
- Les bulletins complets restent disponibles : l'option **remplace l'affichage à l'écran**, elle ne
  supprime rien.

### Fusion de classes (« tous les 6ème réunis »)

- Interface : menu **Évaluations → 🏆 Résultats** (direction), ou **Mes classes → 🏆 Résultats**
  (enseignants). La page affiche directement **🔗 Fusionner les classes** avec les classes à cocher ;
  bouton **📄 Résultats d’une classe** pour revenir aux bulletins par classe. Sur téléphone, ouvrez
  d’abord le menu ☰ ; depuis le tableau de bord, un raccourci **🏆 Résultats** est aussi disponible.
- Cochez les divisions à réunir (bouton **Tout cocher** par niveau), choisissez la période **ou** un
  examen blanc, puis **🔗 Fusionner**. Si plusieurs divisions ont le même niveau, elles sont
  pré-cochées à l'ouverture de la page.
- Résultats : 4 indicateurs (effectif réuni, moyenne du niveau, taux de réussite, premier du niveau),
  bandeau **premier du niveau**, bandeau **plus faible note de la matière principale**,
  tableau **meilleure / plus faible note par matière** (note, élève, classe, effectif ≥ 10),
  **répartition note par note par matière** (histogramme 0→20 et tableau), **répartition des moyennes
  générales**, **classement fusionné** et repères par classe (premier de chaque division et son rang
  dans le niveau).
- **Deux sources indépendantes** : sélectionnez une période puis cochez **Compositions seules (sans note de classe ni devoir)**
  pour utiliser uniquement les notes de composition, ou choisissez dans **Source des résultats** un
  **examen blanc programmé** (ses épreuves et notes sont distinctes). La direction peut passer par
  **🎯 Programmer un examen blanc** pour créer une épreuve séparée.
- **Relevé de fusion d'un examen blanc programmé** : dans *Bulletins*, choisissez une classe et la source
  *Examen blanc*. À côté de **🖨️ Relevé de la classe**, le bouton **⬇️ Relevé fusionné des classes (PDF)**
  réunit automatiquement les divisions accessibles du **même cycle et du même niveau** ; il faut au moins
  deux classes. Le lien **Choisir les classes** ouvre *Résultats* sur le même examen pour ajuster la
  sélection et télécharger le même relevé. Son rendu A4 paysage reprend celui du relevé de classe :
  en-tête de l'établissement, examen et dates, tableau compact à lignes alternées, rang global,
  matricule, nom, **classe d'origine**, notes par matière, coefficients, total des points, moyenne et
  mention. La moyenne et le taux de réussite des classes réunies figurent sous le tableau ; la **photo
  de signature du chef** ou un emplacement pour signer est au bas de la dernière page. Les élèves sans
  moyenne restent visibles après les élèves classés. Au-delà de huit matières, les élèves sont repris
  dans des groupes de colonnes et le visa reste sur la toute dernière page. Le relevé de la classe porte
  également cette signature en bas de son impression. Ces opérations ne modifient aucune note.
- **PDF de proclamation** : après fusion, bouton **⬇️ PDF : tableau des matières** (personnel), ou,
  si la direction utilise les **compositions seules**, bouton **🏆 PDF de proclamation (examen blanc)**.
  Ce dernier titre le document « Examen blanc » mais précise explicitement que les résultats viennent
  des compositions de la période ; il ne crée pas d'épreuve, ne publie rien aux familles et ne modifie
  aucune note. Le PDF de proclamation A4 contient le classement commun, les non-classés, le bilan par
  matière, la répartition des moyennes et celle des mathématiques ; le PDF ordinaire détaille toutes
  les matières note par note. **Les premières pages sont un tableau A4 paysage : une ligne par élève,
  une colonne par matière (MATH, SVT, etc.), rang commun, matricule, nom, classe, total des coefficients,
  total des points, moyenne et mention.** Les codes sont accompagnés d'une légende avec les noms complets
  des matières et les coefficients. Au-delà de huit matières, le tableau répète les élèves sur plusieurs
  groupes de pages. « — » indique une matière non notée ou non enseignée ; les élèves sans moyenne restent
  visibles en fin de classement. Le bilan, les statistiques et la signature suivent en A4 portrait.
- URL directe : `/app#/resultats?classes=1,2,3&periode_id=4` (ou `&examen_id=2`, `&mode=composition`).
  L’ancien lien `/app#/fusion` continue de fonctionner.
- PDF : `GET /api/fusion/pdf?classe_ids=1,2,3&periode_id=4&mode=composition` ; ajouter
  `&presentation=examen-blanc` pour un PDF de proclamation (direction uniquement). La même route
  accepte `examen_id` à la place de `periode_id` pour un examen blanc réellement programmé.
- API : `GET /api/fusion?classe_ids=1,2,3&periode_id=4` — un enseignant ne peut réunir que **ses**
  classes (403 sinon). La fusion ne modifie **aucune** note : elle recalcule un classement commun.

### Stockage externe

`server/storage.js` centralise l'envoi des fichiers : Cloudinary (jusqu'à plusieurs comptes en
rotation), Google Drive, **MEGA via rclone** (25 Go gratuits), et **repli local en cas d'échec**
(`data/media`, servi sous `/media/...`). Les signatures restent toujours sur le disque local pour
être imprimables ; un fichier envoyé sur MEGA n'a pas automatiquement une deuxième copie locale.
Sauvegardez donc la base SQLite **et** `data/media`. Les notes et les bulletins ne partent pas
chez ces fournisseurs.

```bash
npm run stockage                    # état des fournisseurs
npm run stockage -- --test mega     # envoi réel d'un fichier de test
bash deploy/alwaysdata/rclone.sh --installer --configurer   # MEGA en 2 étapes
bash deploy/alwaysdata/cloudinary.sh --configurer            # Cloudinary (CDN)
# Guide d'utilisation (PDF) : python3 guide/generer-guide.py ../documents/GUIDE-TERMINISH-ECOLE.pdf
```

Depuis l'application : **Réglages → Stockage externe** affiche l'état de chaque fournisseur et
permet de le tester en un clic. Diagnostic HTTP : `GET /api/stockage/etat`,
`POST /api/stockage/tester`. Tout est expliqué dans **[STOCKAGE-EXTERNE.md](STOCKAGE-EXTERNE.md)**.

### Sur quelle base tourne le site ? (`npm run base`)

Les données (élèves, notes, bulletins) vivent dans **un seul fichier SQLite** :
`data/terminish-ecole.db` du dossier depuis lequel le site est lancé. Deux
exemplaires du projet dans deux dossiers = deux bases différentes, sans le dire.

```bash
npm run base
```

Ou, sans terminal : menu de gauche, en bas → **🗄️ Base de données** (chef
d'établissement). La fenêtre affiche le dossier, le fichier, sa date, sa taille,
le mode démo/production et le contenu réel. C'est la preuve visuelle de ce que le
site utilise réellement — utile quand deux dossiers « TERMINISH ECOLE » coexistent.

Affiche, sans rien modifier : le dossier de données, le fichier et sa date de
dernière écriture, le mode (démo / production), le nombre réel d'établissements,
d'élèves, de notes et de bulletins, les **autres bases présentes** sur la
machine, et — point clé — **quel processus utilise quelle base**, avec le port
et le contrôle du tunnel (`502` si le tunnel ne pointe pas sur le même port).

### Principales tables

`etablissements`, `utilisateurs`, `sessions`, `classes`, `matieres`, `classe_matieres`, `eleves`,
`periodes`, `affectations`, `surveillants_classes`, `examens`, `epreuves`, `evaluations`, `notes`,
`absences_periodes`, `bulletins`, `paiements`, `operations_abonnement` (états avant/après, auteur,
motif d'annulation), `demandes`, `reglages`
(numéros de réception et éventuelles anciennes clés). Les colonnes de `paiements` pour l’effectif,
les captures privées et l’état de la notification sont ajoutées automatiquement au démarrage ;
les anciens paiements ne sont ni réécrits ni supprimés.

### API (aperçu)

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/health` | public (sonde de supervision) |
| POST | `/api/auth/login`, `/api/auth/logout`, `/api/auth/password` | tous |
| POST | `/api/inscription` | création d'un établissement (essai 30 j) |
| GET | `/api/public/contact` | public (coordonnées de l'éditeur : téléphone, WhatsApp, email, ville) |
| GET/PUT | `/api/etablissement` | direction |
| GET/PUT | `/api/periodes` | direction |
| CRUD | `/api/eleves`, `/api/classes`, `/api/matieres`, `/api/enseignants`, `/api/surveillants` | direction (lecture élargie) |
| GET/PUT | `/api/absences/classe?classe_id=…&periode_id=…` | direction ou surveillant affecté (total par élève/période) |
| POST | `/api/eleves/import` | direction (lignes collées) |
| POST | `/api/eleves/import-fichier/analyser?nom=liste.docx` | direction (octets PDF/.docx/.xlsx/.csv, lecture seule) |
| POST | `/api/eleves/import-fichier/verifier`, `/api/eleves/import-fichier/confirmer` | direction (aperçu/confirmation pour tous les formats ; anciennes URL `/import-pdf/...` conservées) |
| GET | `/api/notes/grille` | personnel (affectations) |
| GET | `/api/journal-notes` | direction (traçabilité des saisies) |
| PUT | `/api/moi/signature` | personnel (sa propre signature manuscrite) |
| GET | `/api/stockage/etat` | direction (fournisseurs de stockage actifs) |
| POST | `/api/stockage/tester` | direction (envoie un fichier de test, `{fournisseur}` facultatif) |
| POST | `/api/notes/saisie` | personnel (affectations) |
| GET | `/api/bulletins/classe` | personnel |
| PUT/POST | `/api/bulletins/...` | direction |
| GET | `/api/stats/classe`, `/api/stats/etablissement` (`?mode=composition`) | personnel |
| GET | `/api/fusion` (`?classe_ids=1,2,3&periode_id=…` ou `&examen_id=…`, `&mode=composition`) | personnel (ses classes pour un enseignant) |
| GET | `/api/rapports/compositions` et `/api/rapports/compositions/pdf` (`classe_ids`, `periode_id`, `repartition=1`) | personnel, selon ses classes |
| CRUD | `/api/examens`, `/api/examens/:id/epreuves` | direction |
| GET | `/api/eleve/espace` | élève |
| POST | `/api/auth/oubli` | public (e-mail sécurisé pour chef/admin si Gmail prêt ; demande au chef pour enseignant) |
| POST | `/api/auth/recuperation/verifier`, `/api/auth/recuperation/terminer` | public (lien à usage unique ; mot de passe ≥ 12 caractères) |
| GET | `/api/demandes-mdp` | direction (demandes des enseignants à traiter) |
| POST | `/api/demandes-mdp/:id/traiter` | direction |
| POST | `/api/enseignants/:id/identifiants` | direction (nouveau mot de passe, affiché une fois) |
| POST | `/api/enseignants/:id/acces` | direction (`actif` 0/1, révoque les sessions) |
| GET | `/api/paiement/options` | direction (tarif calculé, opérateurs, un mois) |
| POST | `/api/paiement/declarer` | direction (capture OU référence + téléphone, statut en attente) |
| GET | `/api/paiements/:id/preuve` | direction de l’école propriétaire uniquement (JPEG privé) |
| GET | `/api/admin/paiements/:id/preuve` | super administrateur (JPEG privé) |
| POST | `/api/admin/paiements/:id/notifier` | super administrateur (renvoi WhatsApp si API prête) |
| POST | `/api/paiement/cinetpay/initier`, `/api/paiement/paydunya/initier` | direction (désactivés : HTTP 410) |
| POST | `/api/webhooks/cinetpay`, `/api/webhooks/paydunya` | seulement pour les anciens dossiers initiés |
| GET | `/api/paiements/:id/recu.pdf` | école propriétaire, seulement après validation |
| GET | `/api/admin/paiements/:id/recu.pdf` | super administrateur, seulement après validation |
| GET/POST | `/api/admin/paiements` | super administrateur (liste / encaissement direct au tarif du mois ; POST exige `reference` et `confirmation_releve: true`) |
| GET | `/api/admin/paiements/tarif?ecole_id=…` | super administrateur (tarif actuel) |
| PATCH | `/api/admin/paiements/:id` (`valider`, `rejeter`, `annuler` + `motif`) | super administrateur (contrôle humain) |
| PATCH | `/api/admin/etablissements/:id/abonnement` (`annuler` + `operation_id` ou `suspendre`, `motif`) | super administrateur |
| GET | `/api/admin/abonnements/historique` | super administrateur (50 derniers changements) |
| GET/PUT | `/api/admin/reglages` | super administrateur |
| GET | `/api/admin/*` | super administrateur |
| GET | `/print/bulletin/:id`, `/print/classe/:id`, `/print/examen/:id` (`?mode=composition`) | personnel / élève concerné |

---

## 6. Déploiement

**Vous voulez que le site tourne sans votre ordinateur ?** Lisez
**[HEBERGEMENT.md](HEBERGEMENT.md)** : une base d'hébergement gratuite, sans carte bancaire, avec
disque permanent (la base SQLite y survit aux redémarrages). Installation en une commande
(`deploy/alwaysdata/installer.sh`).

**Budget zéro ?** Suivez **[DEPLOIEMENT-GRATUIT.md](DEPLOIEMENT-GRATUIT.md)** : le site tourne sur votre
ordinateur et devient accessible en HTTPS via Cloudflare Tunnel (gratuit, sans compte).

**Besoin d'un lien qui ne change jamais, sans carte bancaire ?** **[LIEN-ETERNEL.md](LIEN-ETERNEL.md)** :
**Tailscale Funnel** donne une adresse HTTPS permanente `https://<machine>.<reseau>.ts.net`, gratuite à
vie, sans ouvrir de port (fonctionne même derrière le NAT du Chromebook). Une seule commande :

```bash
bash deploy/gratuit/tout.sh                      # tout remettre en route (site + tunnel + test)
bash deploy/gratuit/service-auto.sh --installer  # le site démarre tout seul (fini le 502)
bash deploy/gratuit/lien-stable.sh --tailscale   # installe, connecte, ouvre le tunnel
bash deploy/gratuit/lien-stable.sh --etat        # où en est-on ?
bash deploy/gratuit/lien-stable.sh --ip          # variante : diagnostic IP publique / CGNAT
bash deploy/gratuit/lien-stable.sh --duckdns NOM TOKEN   # variante : nom fixe DuckDNS
```

Avec une carte bancaire (vérification d'identité, aucun débit), une VM Oracle Cloud « Always Free »
fait tourner le site 24 h/24 : `deploy/vm/installer-vm.sh` installe Docker, HTTPS et l'adresse
`https://ecole.<ip>.sslip.io` en une commande (voir §5 de LIEN-ETERNEL.md).

```bash
bash deploy/gratuit/installer-linux.sh --demo   # Linux : tout installer (sans sudo) et démarrer
npm run partage          # site + lien public https://xxx.trycloudflare.com
npm run partage:demo     # idem avec l'école de démonstration (admin1234 / demo1234)
npm run local            # serveur seul (localhost / réseau Wi-Fi)
npm run motdepasse       # réinitialise le mot de passe du super administrateur
npm run lien             # lien public actuel + état du site
```

Guide complet pour un hébergement permanent : **[DEPLOIEMENT.md](DEPLOIEMENT.md)** (VPS + Docker + HTTPS
automatique, Render, Cloudflare Tunnel, systemd/Nginx, sauvegardes, dépannage, coûts).

Résumé :

```bash
cp .env.example .env      # DOMAIN, ADMIN_EMAIL, ADMIN_PASSWORD, TERMINISH_SEED=prod
docker compose up -d --build
```

Le `Dockerfile` (Node 22, utilisateur non-root, sonde `/api/health`), le `docker-compose.yml`
(application + Caddy pour le HTTPS) et `render.yaml` sont fournis.

Sans Docker : `npm ci --omit=dev` puis le service systemd de `deploy/terminish-ecole.service`,
derrière Nginx (`deploy/nginx.conf`) ou Caddy.

### Variables d'environnement

| Variable | Rôle |
|---|---|
| `PORT` | port d'écoute (3000 par défaut) |
| `TERMINISH_DATA_DIR` | dossier de la base SQLite (ex. `/data` sur un volume) |
| `TERMINISH_SEED` | `prod` (défaut) = uniquement le compte admin ; `demo` = école + comptes publics de démonstration, réservé au local |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NOM` | compte super-admin créé au premier démarrage (mot de passe aléatoire affiché si absent). En mode `TERMINISH_SEED=demo`, le compte est `admin@terminish.tg` / `admin1234` — pour imposer un autre mot de passe : `npm run motdepasse` |
| `COOKIE_SECURE` | `1` pour marquer le cookie de session `Secure` (obligatoire derrière HTTPS) |
| `APP_PUBLIC_URL` | origine HTTPS du site, ex. `https://votre-compte.alwaysdata.net`, sans chemin |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | compte Gmail expéditeur et mot de passe **d'application** privé (jamais celui du compte Google) ; requis avec `APP_PUBLIC_URL` pour la récupération chef/admin |
| `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_ADMIN_DESTINATION` | API WhatsApp Business Cloud pour l’alerte à l’éditeur, désactivée si incomplète ; secrets dans `.env` privé uniquement |
| `WHATSAPP_TEMPLATE_NAME`, `WHATSAPP_TEMPLATE_LANG`, `WHATSAPP_GRAPH_VERSION` | modèle approuvé (6 paramètres), langue (`fr`), version Graph (`v23.0`) |
| `CINETPAY_*`, `PAYDUNYA_*` | uniquement pour les webhooks des anciens dossiers déjà initiés ; aucune nouvelle initiation |
| `CLOUDINARY_URL` **ou** `CLOUDINARY_CLOUD_NAME` + `CLOUDINARY_API_KEY` + `CLOUDINARY_API_SECRET` | copie optionnelle des logos sur le CDN Cloudinary |

### Sauvegarde

```bash
npm run backup            # copie cohérente (VACUUM INTO) dans data/sauvegardes/, rotation 14 fichiers
```

À planifier en cron une fois par jour et à copier hors du serveur (voir DEPLOIEMENT.md, section 8).
**Important :** cette commande copie la base seule ; si des captures de paiement existent,
copier aussi `data/preuves-paiement/` avec des droits privés, sans le publier sur le Web.
Au redémarrage sur une sauvegarde, restaurer la base et ses captures correspondantes.

> ⚠️ Ne déployez jamais avec `TERMINISH_SEED=demo` sur un site public : les comptes `admin1234`
> et `demo1234` seraient accessibles à tous.

Pour un réseau de plusieurs écoles, la console super-admin crée les établissements ; chaque école reste
cloisonnée par `ecole_id`.

---

## 7. Limites connues / pistes d'évolution

- Le mode Mobile Money dépend d'une **vérification humaine du relevé réel** ; l’OCR et les captures
  ne garantissent pas l’encaissement. Les nouvelles initiations CinetPay/PayDunya sont désactivées.
- WhatsApp automatique indisponible sans compte API Business, accord du destinataire et modèle approuvé.
- Pas de paiement récurrent automatique (renouvellement à l'initiative de l'école).
- Les reçus sont des PDF simples (pas de facturation électronique certifiée ni de numérotation fiscale).
- Pas d'envoi automatique de SMS/WhatsApp aux parents (les demandes partent vers WhatsApp en un clic).
- Import des notes depuis Excel non prévu (la grille de saisie est l'interface principale).
- Bulletins au format PDF côté serveur : l'impression navigateur (« Enregistrer en PDF ») est utilisée.
- Notifications e-mail non configurées (pas de fournisseur SMTP).
- Sauvegarde automatique planifiée à mettre en place côté hébergement.

---

© 2026 Terminish École — Lomé, Togo.

---

## 8. Application installable sur Android (PWA)

Le site peut s’installer comme une application sur Android 9 à 13 via Chrome, sans APK ni publication Play Store.
L’application s’ouvre en plein écran avec son icône Terminish École ; les mises à jour viennent du site.

1. Déployer le site sur son domaine avec **HTTPS** actif (Caddy/Nginx configuré dans `deploy/`).
2. Ouvrir l’adresse du site dans Chrome sur Android et se connecter.
3. Toucher **Installer Terminish École** si le bouton apparaît, ou le menu Chrome `⋮` → **Installer l’application** / **Ajouter à l’écran d’accueil**.

Sécurité et fonctionnement hors ligne :
- les API sont marquées `private, no-store` ; le service worker ne met en cache que les fichiers publics de l’interface (CSS, JavaScript, icônes et manifeste) ;
- les dossiers élèves, notes, bulletins, sessions, paiements et médias ne sont jamais stockés par la PWA ; Internet est requis pour utiliser l’application ;
- les cookies de session restent `HttpOnly`, `SameSite` et doivent être `Secure` en production (`COOKIE_SECURE=1`) ; Caddy/Nginx ajoute HTTPS/HSTS et les en-têtes de protection ;
- si la connexion est perdue, une page hors ligne s’affiche au lieu de conserver des données scolaires sur le téléphone.

Cette PWA fonctionne dans Chrome mobile compatible sur Android 9–13. Elle n’est pas un APK natif et n’apparaît pas dans le Play Store.

---

## 9. À compléter avant la mise en vente

Quelques valeurs sont des exemples, à remplacer par les vôtres :

- **numéros marchands** Mixx by Yas / Moov Money : Console → Paiements → Numéros marchands ;
- **identité sur les reçus** (nom commercial, ville, téléphone, email, **WhatsApp**) : Console → Paiements →
  Identité sur les reçus. Ces valeurs alimentent les reçus PDF, le bouton « Une question ? WhatsApp » de la page
  Abonnement et le bloc Contact du site public (servi par `GET /api/public/contact`) ;
- **coordonnées de l'éditeur** déjà renseignées : Mixx by Yas `+228 93 15 01 78`, Moov Money
  `+228 97 24 30 86`, WhatsApp/téléphone `+228 93 15 01 78` (réglages modifiables dans la console,
  valeurs de repli dans `ecole/server/db.js` et `ecole/public/index.html`) ;
- **tarifs** : Console → Paiements (ils alimentent la page Abonnement) et section Tarifs du site public ;
- **mentions légales / nom commercial** de l'éditeur dans le pied de page du site.
