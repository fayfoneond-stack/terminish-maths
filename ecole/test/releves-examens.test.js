'use strict';
/* Relevés d'examens blancs : fusion, droits d'accès et photo réelle du chef. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { createCanvas } = require('@napi-rs/canvas');

const donnees = fs.mkdtempSync(path.join(os.tmpdir(), 'terminish-releves-'));
process.env.TERMINISH_DATA_DIR = donnees;
process.env.TERMINISH_SEED = 'prod';
process.env.ADMIN_EMAIL = 'admin-releves@test.tg';
process.env.ADMIN_PASSWORD = 'mot-de-passe-local-de-test';
const { db, createEtablissement, createUser, now } = require('../server/db');
const { chefPourEtablissement } = require('../server/stats');
test.after(() => { db.close(); fs.rmSync(donnees, { recursive: true, force: true }); });

const mdp = 'mot-de-passe-releve-local';
function creerExemple() {
  const ecole = createEtablissement({ nom: 'École de test A', chef_nom: 'Mme Chef A', ville: 'Lomé',
    annee_scolaire: '2026-2027', type: 'college' });
  const autre = createEtablissement({ nom: 'École de test B', chef_nom: 'Mme Chef B',
    annee_scolaire: '2026-2027', type: 'college' });
  const chef = createUser({ ecole_id: ecole, nom: 'Mme Chef A', email: 'chef-releves@test.tg',
    password: mdp, role: 'directeur' });
  const prof = createUser({ ecole_id: ecole, nom: 'Prof de A', email: 'prof-releves@test.tg',
    password: mdp, role: 'enseignant' });
  const autreChef = createUser({ ecole_id: autre, nom: 'Mme Chef B', email: 'autre-releves@test.tg',
    password: mdp, role: 'directeur' });
  const matiere = Number(db.prepare("INSERT INTO matieres(ecole_id,nom,code) VALUES (?,'Mathématiques','MATH')")
    .run(ecole).lastInsertRowid);
  const classes = {};
  for (const [cle, nom, niveau, ecoleId] of [
    ['a', '3ème A', '3ème', ecole], ['b', '3ème B', '3ème', ecole],
    ['c', '4ème A', '4ème', ecole], ['autre', '3ème X', '3ème', autre]
  ]) {
    const id = Number(db.prepare(`INSERT INTO classes(ecole_id,nom,niveau,cycle,annee)
      VALUES (?,?,?,'college','2026-2027')`).run(ecoleId, nom, niveau).lastInsertRowid);
    classes[cle] = id;
    if (ecoleId === ecole) db.prepare('INSERT INTO classe_matieres(classe_id,matiere_id,coefficient) VALUES (?,?,2)')
      .run(id, matiere);
  }
  db.prepare('INSERT INTO affectations(ecole_id,enseignant_id,classe_id,matiere_id) VALUES (?,?,?,?)')
    .run(ecole, prof, classes.a, matiere);
  const examen = Number(db.prepare(`INSERT INTO examens(ecole_id,nom,annee_scolaire,statut,cree_le)
    VALUES (?,'BEPC blanc test','2026-2027','termine',?)`).run(ecole, now()).lastInsertRowid);
  const autreExamen = Number(db.prepare(`INSERT INTO examens(ecole_id,nom,annee_scolaire,statut,cree_le)
    VALUES (?,'Examen privé','2026-2027','termine',?)`).run(autre, now()).lastInsertRowid);
  const periode = db.prepare("SELECT id FROM periodes WHERE ecole_id = ? AND code = 'T1'").get(ecole).id;
  for (const [cle, eleves] of [
    ['a', [['A01', 'ADJOVI', 14], ['A02', 'KODJO', 8]]],
    ['b', [['B01', 'AKAKPO', 16], ['B02', 'DOSSEH', null]]],
    ['c', [['C01', 'HORS-NIVEAU', 20]]]
  ]) {
    const classeId = classes[cle];
    const epreuve = Number(db.prepare(`INSERT INTO epreuves(ecole_id,examen_id,classe_id,matiere_id,
      date_epreuve,coefficient,bareme) VALUES (?,?,?,?,'2026-12-01',2,20)`)
      .run(ecole, examen, classeId, matiere).lastInsertRowid);
    const evaluation = Number(db.prepare(`INSERT INTO evaluations(ecole_id,classe_id,matiere_id,epreuve_id,
      type,libelle,bareme,cree_le) VALUES (?,?,?,?,'blanc','Mathématiques',20,?)`)
      .run(ecole, classeId, matiere, epreuve, now()).lastInsertRowid);
    const composition = cle === 'c' ? null : Number(db.prepare(`INSERT INTO evaluations
      (ecole_id,classe_id,matiere_id,periode_id,type,libelle,bareme,cree_le)
      VALUES (?,?,?,?,'composition','Composition',20,?)`)
      .run(ecole, classeId, matiere, periode, now()).lastInsertRowid);
    for (const [matricule, nom, valeur] of eleves) {
      const eleveId = Number(db.prepare(`INSERT INTO eleves(ecole_id,matricule,nom,prenom,classe_id,statut,cree_le)
        VALUES (?,?,?,'Test',?,'actif',?)`).run(ecole, matricule, nom, classeId, now()).lastInsertRowid);
      if (valeur !== null) {
        db.prepare('INSERT INTO notes(evaluation_id,eleve_id,valeur,absent,modifie_le) VALUES (?,?,?,0,?)')
          .run(evaluation, eleveId, valeur, now());
        if (composition) db.prepare('INSERT INTO notes(evaluation_id,eleve_id,valeur,absent,modifie_le) VALUES (?,?,?,0,?)')
          .run(composition, eleveId, 20 - valeur, now());
      }
    }
  }
  return { ecole, autre, chef, prof, autreChef, classes, examen, autreExamen, periode };
}

async function portLibre() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => { const port = s.address().port; s.close(() => resolve(port)); });
  });
}
async function lancer(t) {
  const port = await portLibre();
  const enfant = spawn(process.execPath, ['server/index.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(port), IP: '127.0.0.1', NODE_ENV: 'test',
      TERMINISH_DATA_DIR: donnees, TERMINISH_SEED: 'prod' }, stdio: ['ignore', 'pipe', 'pipe']
  });
  t.after(async () => {
    if (enfant.exitCode === null && enfant.signalCode === null) {
      enfant.kill('SIGTERM');
      await new Promise(resolve => {
        const limite = setTimeout(() => { enfant.kill('SIGKILL'); resolve(); }, 4000);
        enfant.once('exit', () => { clearTimeout(limite); resolve(); });
      });
    }
  });
  await new Promise((resolve, reject) => {
    let log = '';
    const limite = setTimeout(() => reject(new Error('Serveur trop lent : ' + log)), 12000);
    enfant.stdout.on('data', b => {
      log += b.toString();
      if (log.includes('serveur démarré')) { clearTimeout(limite); resolve(); }
    });
    enfant.stderr.on('data', b => { log += b.toString(); });
    enfant.once('exit', code => { clearTimeout(limite); reject(new Error(`Serveur arrêté (${code}) : ${log}`)); });
  });
  const appeler = async (url, { method = 'GET', cookie, body } = {}) => {
    const r = await fetch(`http://127.0.0.1:${port}${url}`, { method,
      headers: { ...(cookie ? { cookie } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
    const bytes = Buffer.from(await r.arrayBuffer());
    const type = r.headers.get('content-type') || '';
    const data = type.includes('application/pdf') ? bytes : type.includes('application/json')
      ? JSON.parse(bytes.toString()) : bytes.toString();
    return { status: r.status, data, type, headers: r.headers, cookie: r.headers.get('set-cookie') };
  };
  const connecter = async email => {
    const r = await appeler('/api/auth/login', { method: 'POST', body: { email, password: mdp } });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    return r.cookie.split(';')[0];
  };
  return { appeler, connecter };
}

function photo(couleur) {
  const toile = createCanvas(160, 60);
  const ctx = toile.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 160, 60);
  ctx.strokeStyle = couleur; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(8, 37); ctx.bezierCurveTo(58, 0, 70, 59, 151, 17); ctx.stroke();
  return `data:image/png;base64,${toile.toBuffer('image/png').toString('base64')}`;
}

async function pagesPDF(pdf) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const document = await getDocument({ data: new Uint8Array(pdf), useSystemFonts: true }).promise;
  try {
    return await Promise.all(Array.from({ length: document.numPages }, async (_, i) => {
      const p = await document.getPage(i + 1);
      return (await p.getTextContent()).items.map(x => x.str).join(' ');
    }));
  } finally { await document.destroy(); }
}

test('Examen blanc : relevé de classe et relevé fusionné portent le vrai visa du chef, sans changer les rangs',
  { timeout: 30000 }, async t => {
    const j = creerExemple();
    const { appeler, connecter } = await lancer(t);
    const chef = await connecter('chef-releves@test.tg');
    const prof = await connecter('prof-releves@test.tg');
    const autre = await connecter('autre-releves@test.tg');
    const photoChef = photo('#15985c'), photoAutre = photo('#b42318');
    const depot = async (cookie, signature) => {
      const r = await appeler('/api/etablissement/signature', { method: 'PUT', cookie, body: { signature } });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      return r.data.signature;
    };
    const sigChef = await depot(chef, photoChef);
    const sigAutre = await depot(autre, photoAutre);
    const cheminClasse = `/print/examen/${j.examen}?classe_id=${j.classes.a}`;
    const cheminFusion = `/api/fusion/pdf?classe_ids=${j.classes.a},${j.classes.b}&examen_id=${j.examen}`;
    const c = await appeler(cheminClasse, { cookie: chef });
    assert.equal(c.status, 200);
    assert.match(c.headers.get('cache-control'), /no-store/);
    assert.ok(c.data.includes(photoChef), 'photo officielle incorporée, jamais un lien cassé');
    assert.ok(!c.data.includes(photoAutre) && !c.data.includes(sigAutre));
    assert.ok(c.data.includes('<div class="role">Le Chef d&#39;Établissement</div>'), 'titre du chef imprimé');
    assert.match(c.data, /Fait à Lomé, le/);
    assert.ok(c.data.indexOf('class="visa-examen"') > c.data.indexOf('</table>'), 'visa après toutes les notes');
    assert.ok(c.data.indexOf('class="foot"') > c.data.indexOf('class="visa-examen"'));
    assert.match(c.data, /function imprimerBulletin\(\)/); // attendre le chargement des photos
    assert.match(c.data, /ADJOVI/);
    assert.doesNotMatch(c.data, /AKAKPO|HORS-NIVEAU/);
    assert.equal(chefPourEtablissement(db, j.ecole, db.prepare('SELECT * FROM etablissements WHERE id = ?')
      .get(j.ecole)).signature, sigChef);

    const f = await appeler(cheminFusion, { cookie: chef });
    assert.equal(f.status, 200, String(f.data));
    assert.match(f.type, /application\/pdf/);
    assert.match(f.headers.get('content-disposition'), /releve-fusion-examen-blanc-3eme\.pdf/);
    assert.match(f.headers.get('cache-control'), /no-store/);
    assert.match(f.data.subarray(0, 8).toString(), /^%PDF-1\./);
    assert.match(f.data.toString('latin1'), /\/Subtype \/Image/, 'photo réellement intégrée au PDF');
    const pages = await pagesPDF(f.data);
    assert.match(pages[0], /RELEVÉ DE RÉSULTATS.*BEPC BLANC TEST/);
    assert.match(pages[0], /Classes réunies : 3ème A.*3ème B/);
    assert.match(pages[0], /RANG.*MATRICULE.*NOM.*CLASSE.*MATH/);
    assert.match(pages[0], /1\s+B01\s+AKAKPO Test\s+3ème B\s+16,00/);
    assert.match(pages[0], /2\s+A01\s+ADJOVI Test\s+3ème A\s+14,00/);
    assert.match(f.data.toString('latin1'), /\/MediaBox \[0 0 841\.89 595\.28\]/,
      'le relevé fusionné reprend le paysage A4 du relevé de classe');
    assert.doesNotMatch(pages.join(' '), /Répartition des moyennes|Meilleure et plus faible note/,
      'un relevé d’examen fusionné reste un tableau propre, sans pages d’analyses ajoutées');
    assert.match(pages.join(' '), /AKAKPO Test/);
    assert.match(pages.join(' '), /ADJOVI Test/);
    assert.match(pages.join(' '), /DOSSEH Test/); // non classé visible
    assert.doesNotMatch(pages.join(' '), /HORS-NIVEAU|Examen privé|Mme Chef B/);
    assert.match(pages.at(-1), /Le Chef d'Établissement/);
    assert.match(pages.at(-1), /Mme Chef A/);
    assert.doesNotMatch(pages.at(-1), /Photo de signature introuvable/);
    assert.match(pages[0], /3ème A.*3ème B/);

    const proclamation = `/api/fusion/pdf?classe_ids=${j.classes.a},${j.classes.b}`
      + `&periode_id=${j.periode}&mode=composition&presentation=examen-blanc`;
    const procl = await appeler(proclamation, { cookie: chef });
    assert.equal(procl.status, 200, String(procl.data));
    assert.match(procl.data.toString('latin1'), /\/Subtype \/Image/);
    const pagesProcl = await pagesPDF(procl.data);
    assert.match(pagesProcl[0], /PROCLAMATION.*EXAMEN BLANC/);
    assert.match(pagesProcl[0], /Notes de composition seules|Examen blanc proclamé à partir des compositions/);
    assert.match(pagesProcl.at(-1), /Mme Chef A/);
    assert.equal((await appeler(proclamation, { cookie: prof })).status, 403,
      'la proclamation depuis les compositions reste réservée à la direction');
    assert.equal((await appeler(cheminFusion, { cookie: prof })).status, 403,
      'un professeur ne peut fusionner une classe non affectée');
    assert.equal((await appeler(`/print/examen/${j.examen}?classe_id=${j.classes.b}`, { cookie: prof })).status, 403);
    assert.equal((await appeler(`/api/fusion/pdf?classe_ids=${j.classes.a},${j.classes.autre}&examen_id=${j.examen}`,
      { cookie: chef })).status, 403, 'aucune autre école dans la fusion');
    assert.equal((await appeler(`/api/fusion/pdf?classe_ids=${j.classes.a}&examen_id=${j.autreExamen}`,
      { cookie: chef })).status, 404, 'examen d’une autre école invisible');
    assert.equal((await appeler(cheminFusion)).status, 401);

    // Nom du chef changé : pas de signature de l'ancien chef attribuée au nouveau.
    db.prepare("UPDATE etablissements SET chef_nom = 'Nouveau chef' WHERE id = ?").run(j.ecole);
    assert.doesNotMatch((await appeler(cheminClasse, { cookie: chef })).data, /data:image\/png;base64/);
    const sansChef = await appeler(cheminFusion, { cookie: chef });
    assert.doesNotMatch(sansChef.data.toString('latin1'), /\/Subtype \/Image/);
    assert.match((await pagesPDF(sansChef.data)).at(-1), /Signature du chef à apposer manuellement/);
    db.prepare("UPDATE etablissements SET chef_nom = 'Mme Chef A' WHERE id = ?").run(j.ecole);

    // Photo supprimée du disque, lien resté en base : prévenir, ne pas signer par erreur.
    fs.unlinkSync(path.join(donnees, sigChef));
    const introuvable = await appeler(cheminClasse, { cookie: chef });
    assert.match(introuvable.data, /Photo de signature introuvable : Mme Chef A/);
    assert.doesNotMatch(introuvable.data, /data:image\/png;base64/);
    const pdfSansPhoto = await appeler(cheminFusion, { cookie: chef });
    assert.equal(pdfSansPhoto.status, 200);
    assert.doesNotMatch(pdfSansPhoto.data.toString('latin1'), /\/Subtype \/Image/);
    assert.match((await pagesPDF(pdfSansPhoto.data)).at(-1), /Photo de signature introuvable/);

    // Un ancien dépôt WebP est lisible dans la page et converti en PNG pour PDFKit.
    const { loadImage } = require('@napi-rs/canvas');
    const imageWebp = await loadImage(Buffer.from(photoChef.split(',')[1], 'base64'));
    const toileWebp = createCanvas(imageWebp.width, imageWebp.height);
    toileWebp.getContext('2d').drawImage(imageWebp, 0, 0);
    const webp = `data:image/webp;base64,${toileWebp.toBuffer('image/webp').toString('base64')}`;
    await depot(chef, webp);
    assert.match((await appeler(cheminClasse, { cookie: chef })).data, /src="data:image\/webp;base64,/);
    const pdfWebp = await appeler(cheminFusion, { cookie: chef });
    assert.equal(pdfWebp.status, 200);
    assert.match(pdfWebp.data.toString('latin1'), /\/Subtype \/Image/);
    assert.doesNotMatch((await pagesPDF(pdfWebp.data)).at(-1), /Photo de signature introuvable/);
  });
