'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { renderBulletin, renderBulletinBatch } = require('../server/print');

// Le bulletin regroupe les notes de classe, leurs moyennes et la composition ;
// les clés historiques de la base ne bougent pas.
function exemple(mode) {
  const eleve = { id: 1, nom: 'KOUASSI', prenom: 'Exemple', matricule: 'A1', sexe: 'F' };
  const ligne = { eleve, rang: 1, mention: 'Bien', moyenne: 12.67, moyenne_composition: 14,
    total_coef: 1, total_points: 12.67,
    lignes: [{ id: 1, matiere_id: 1, nom: 'Mathématiques', coefficient: 1,
      detail: { devoir1: 8, devoir2: 11, composition: 14 }, moyenne_classe: 9.5,
      moyenne: 12.67, points: 12.67, rang: 1, appreciation: 'Bien' }] };
  const periode = { libelle: '1er Trimestre', annee_scolaire: '2026-2027' };
  return {
    promo: { etablissement: { nom: 'École fictive', annee_scolaire: '2026-2027' },
      classe: { nom: '4ème A', cycle: 'college' }, periode,
      scope: mode ? { mode } : {}, resultats: [ligne],
      stats: { effectif_classe: 1, moyenne: 12.67, max: 12.67, min: 12.67,
        taux_reussite: 100, mediane: 12.67, ecart_type: 0 } },
    ligne, eleve, bulletin: {}, professeurs: {}, principal: null, chef: null
  };
}

test('Bulletin complet : note de classe, devoir, composition dans cet ordre, sans modifier les valeurs', () => {
  const bulletin = exemple();
  const html = renderBulletin(bulletin);
  assert.match(html, /<th colspan="2">Notes de classes<\/th>/);
  assert.match(html, /<th>Interro<span class="th-sub">Note de classe<\/span><\/th>\s*<th>DS<span class="th-sub">Devoir<\/span><\/th>/);
  assert.match(html, /<th rowspan="2">Moy\. Classe<\/th>[\s\S]*?<th rowspan="2">Notes Comp\.<\/th>[\s\S]*?<th rowspan="2">Moy\. Trimes\.<\/th>[\s\S]*?<th rowspan="2">Coef\.<\/th>[\s\S]*?<th rowspan="2">Moy\. Pondérée<\/th>/);
  assert.match(html, /<td class="mat">Mathématiques<\/td>\s*<td class="moy bad">8,00<\/td>\s*<td class="moy warn">11,00<\/td>\s*<td class="moy bad">9,50<\/td>\s*<td class="moy ok">14,00<\/td>/);
  assert.doesNotMatch(html, /<th>Devoir [12]<\/th>/);
  assert.deepEqual(bulletin.ligne.lignes[0].detail,
    { devoir1: 8, devoir2: 11, composition: 14 }, 'aucune note ni clé historique modifiée');

  const lot = renderBulletinBatch([bulletin, bulletin], bulletin.promo.periode);
  assert.equal((lot.match(/<th colspan="2">Notes de classes<\/th>/g) || []).length, 2);
});

test('Le bulletin mentionne séparément l’ancienneté dans l’établissement et la situation scolaire', () => {
  const bulletin = exemple();
  bulletin.eleve.anciennete_etablissement = 'ancien';
  bulletin.eleve.statut_scolaire = 'nouveau';
  let html = renderBulletin(bulletin);
  assert.match(html, /Dans l’établissement :<\/span> <span class="v">Ancienne de l’établissement<\/span>/);
  assert.match(html, /Situation dans le niveau :<\/span> <span class="v">Nouvelle dans ce niveau<\/span>/);

  bulletin.eleve.statut_scolaire = 'doublant';
  html = renderBulletin(bulletin);
  assert.match(html, /Situation dans le niveau :<\/span> <span class="v">Doublante<\/span>/);
});

test('La colonne DS reste affichée si seule une matière ultérieure a un devoir', () => {
  const bulletin = exemple();
  const source = bulletin.ligne.lignes[0];
  const sansDS = { ...source, id: 1, matiere_id: 1, nom: 'Français',
    detail: { devoir1: 8, composition: 14 }, moyenne_classe: 8 };
  const avecDS = { ...source, id: 2, matiere_id: 2, nom: 'Mathématiques',
    detail: { devoir1: 10, devoir2: 14, composition: 12 }, moyenne_classe: 12 };
  bulletin.ligne.lignes = [sansDS, avecDS];
  bulletin.promo.resultats[0].lignes = [sansDS, avecDS];

  const html = renderBulletin(bulletin);
  assert.match(html, /<td class="mat">Mathématiques<\/td>\s*<td class="moy warn">10,00<\/td>\s*<td class="moy ok">14,00<\/td>/,
    'la note de DS de cette matière ne doit pas être masquée par la première matière');
});

test('Bulletin de composition seule : pas de note de classe ni de devoir', () => {
  const html = renderBulletin(exemple('composition'));
  assert.match(html, /<th>Composition<\/th>/);
  assert.doesNotMatch(html, /<th>Note de classe<\/th>|<th>Devoir<\/th>/);
  assert.match(html, /<td class="mat">Mathématiques<\/td>\s*<td class="moy ok">14,00<\/td>/);
});
