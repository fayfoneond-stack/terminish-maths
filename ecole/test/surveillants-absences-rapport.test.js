'use strict';
/** Parcours réel sur une base SQLite temporaire : comptes, permissions, absences et PDF. */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');

async function portLibre() {
  return new Promise((resolve, reject) => {
    const serveur = net.createServer();
    serveur.once('error', reject);
    serveur.listen(0, '127.0.0.1', () => {
      const port = serveur.address().port;
      serveur.close(() => resolve(port));
    });
  });
}

async function environnement(t) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'terminish-surveillants-'));
  const port = await portLibre();
  const enfant = spawn(process.execPath, ['server/index.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(port), IP: '127.0.0.1', NODE_ENV: 'test',
      TERMINISH_DATA_DIR: dossier, TERMINISH_SEED: 'prod',
      ADMIN_EMAIL: 'admin-surveillants@test.tg', ADMIN_PASSWORD: 'admin-local-test-2026' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let base;
  t.after(async () => {
    if (base) base.close();
    if (enfant.exitCode === null && enfant.signalCode === null) {
      enfant.kill('SIGTERM');
      await new Promise(resolve => {
        const limite = setTimeout(() => { enfant.kill('SIGKILL'); resolve(); }, 4000);
        enfant.once('exit', () => { clearTimeout(limite); resolve(); });
      });
    }
    fs.rmSync(dossier, { recursive: true, force: true });
  });
  await new Promise((resolve, reject) => {
    let journal = '';
    const limite = setTimeout(() => reject(new Error('Démarrage trop lent : ' + journal)), 12000);
    enfant.stdout.on('data', morceau => {
      journal += morceau.toString();
      if (journal.includes('serveur démarré')) { clearTimeout(limite); resolve(); }
    });
    enfant.stderr.on('data', morceau => { journal += morceau.toString(); });
    enfant.once('exit', code => { clearTimeout(limite); reject(new Error(`Serveur arrêté (${code}) : ${journal}`)); });
  });
  base = new DatabaseSync(path.join(dossier, 'terminish-ecole.db'));
  base.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000');
  const appeler = async (url, { method = 'GET', cookie, body } = {}) => {
    const reponse = await fetch(`http://127.0.0.1:${port}${url}`, {
      method,
      headers: { ...(cookie ? { cookie } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
    const type = reponse.headers.get('content-type') || '';
    return {
      status: reponse.status,
      cookie: reponse.headers.get('set-cookie'),
      cacheControl: reponse.headers.get('cache-control'),
      data: type.includes('application/json') ? await reponse.json()
        : type.includes('application/pdf') ? Buffer.from(await reponse.arrayBuffer())
          : await reponse.text()
    };
  };
  const ok = async (url, options) => {
    const resultat = await appeler(url, options);
    assert.equal(resultat.status, 200, `${options?.method || 'GET'} ${url} : ${String(resultat.data).slice(0, 350)}`);
    return resultat.data;
  };
  const connecter = async (email, password) => {
    const resultat = await appeler('/api/auth/login', { method: 'POST', body: { email, password } });
    assert.equal(resultat.status, 200, JSON.stringify(resultat.data));
    return resultat.cookie.split(';')[0];
  };
  const inscription = await appeler('/api/inscription', { method: 'POST', body: {
    etablissement: 'Collège des tests', nom: 'Direction Test', email: 'direction-surv@test.tg',
    password: 'direction-locale-2026', type: 'college'
  } });
  assert.equal(inscription.status, 200, JSON.stringify(inscription.data));
  const direction = inscription.cookie.split(';')[0];
  return { appeler, ok, connecter, direction, base };
}

const creerEleve = async (ok, direction, classe, nom, matricule) => (await ok('/api/eleves', {
  method: 'POST', cookie: direction, body: { nom, prenom: 'Ama', matricule, classe_id: classe }
})).id;

const saisir = (ok, direction, classe, matiere, periode, type, notes) => ok('/api/notes/saisie', {
  method: 'POST', cookie: direction,
  body: { classe_id: classe, matiere_id: matiere, periode_id: periode, type, notes }
});

test('Surveillants : affectations limitées, saisie des absences et aucune lecture des notes',
  { timeout: 30000 }, async t => {
    const { appeler, ok, connecter, direction, base } = await environnement(t);
    const matiere = await ok('/api/matieres', { method: 'POST', cookie: direction,
      body: { nom: 'Mathématiques', code: 'MATH', groupe: 'Scientifique' } });
    const classeA = await ok('/api/classes', { method: 'POST', cookie: direction, body: {
      nom: '6ème A', niveau: '6ème', cycle: 'college', matieres: [{ matiere_id: matiere.id, coefficient: 2 }]
    } });
    const classeB = await ok('/api/classes', { method: 'POST', cookie: direction, body: {
      nom: '6ème B', niveau: '6ème', cycle: 'college', matieres: [{ matiere_id: matiere.id, coefficient: 2 }]
    } });
    const classeC = await ok('/api/classes', { method: 'POST', cookie: direction, body: {
      nom: '5ème A', niveau: '5ème', cycle: 'college', matieres: [{ matiere_id: matiere.id, coefficient: 1 }]
    } });
    const eleveA = await creerEleve(ok, direction, classeA.id, 'KOUASSI', '20260001');
    const eleveB = await creerEleve(ok, direction, classeA.id, 'DOSSEH', '20260002');
    const eleveC = await creerEleve(ok, direction, classeB.id, 'AMOUZOU', '20260003');
    const eleveD = await creerEleve(ok, direction, classeC.id, 'AYIVI', '20260004');
    const eleveE = await creerEleve(ok, direction, classeB.id, 'TCHALLA', '20260005');
    const periode = (await ok('/api/periodes', { cookie: direction })).find(p => p.cycle === 'college' && p.code === 'T1');
    assert.ok(periode);

    await saisir(ok, direction, classeA.id, matiere.id, periode.id, 'devoir1', [
      { eleve_id: eleveA, valeur: 8 }, { eleve_id: eleveB, valeur: 10 }
    ]);
    await saisir(ok, direction, classeA.id, matiere.id, periode.id, 'devoir2', [
      { eleve_id: eleveA, valeur: 10 }, { eleve_id: eleveB, valeur: 14 }
    ]);
    await saisir(ok, direction, classeA.id, matiere.id, periode.id, 'composition', [
      { eleve_id: eleveA, valeur: 11 }, { eleve_id: eleveB, valeur: 9 }
    ]);
    await saisir(ok, direction, classeB.id, matiere.id, periode.id, 'composition', [
      { eleve_id: eleveC, valeur: 20 }, { eleve_id: eleveE, valeur: 0 }
    ]);
    await saisir(ok, direction, classeC.id, matiere.id, periode.id, 'composition', [
      { eleve_id: eleveD, valeur: 1 }
    ]);

    const nouveau = await ok('/api/surveillants', { method: 'POST', cookie: direction, body: {
      nom: 'Surveillante A', email: 'surveillante@test.tg', password: 'surv-local-2026',
      telephone: '+22890000000', classes: [classeA.id]
    } });
    assert.equal((await appeler(`/api/surveillants/${nouveau.id}`, { method: 'PUT', cookie: direction,
      body: { classes: [] } })).status, 400, 'un surveillant doit conserver au moins une classe affectée');
    const surveillant = await connecter('surveillante@test.tg', 'surv-local-2026');
    const me = await ok('/api/me', { cookie: surveillant });
    assert.equal(me.user.role, 'surveillant');
    assert.deepEqual(me.affectations, []);

    const mesClasses = await ok('/api/classes', { cookie: surveillant });
    assert.deepEqual(mesClasses.map(c => c.id), [classeA.id]);
    assert.deepEqual(mesClasses[0].matieres, [], 'aucune information sur les matières n’est fournie');
    for (const url of [
      '/api/eleves', '/api/matieres',
      `/api/notes/grille?classe_id=${classeA.id}&matiere_id=${matiere.id}&periode_id=${periode.id}`,
      `/api/bulletins/classe?classe_id=${classeA.id}&periode_id=${periode.id}`,
      `/api/stats/classe?classe_id=${classeA.id}&periode_id=${periode.id}`,
      `/api/stats/etablissement?periode_id=${periode.id}`,
      `/api/fusion?classe_ids=${classeA.id}&periode_id=${periode.id}`,
      `/api/fusion/pdf?classe_ids=${classeA.id}&periode_id=${periode.id}`,
      `/api/rapports/compositions?classe_ids=${classeA.id}&periode_id=${periode.id}`,
      '/api/examens', '/api/examens/epreuve/1', '/api/dashboard', '/api/journal-notes',
      `/print/bulletin/${eleveA}?periode_id=${periode.id}`,
      `/print/classe/${classeA.id}?periode_id=${periode.id}`,
      `/print/examen/1?classe_id=${classeA.id}`
    ]) {
      const refus = await appeler(url, { cookie: surveillant });
      assert.equal(refus.status, 403, `${url} doit refuser l’accès aux notes`);
    }
    assert.equal((await appeler('/api/notes/saisie', { method: 'POST', cookie: surveillant, body: {} })).status, 403,
      'le surveillant ne peut pas modifier les notes');
    assert.equal((await appeler(`/api/bulletins/${eleveA}/${periode.id}`, {
      method: 'PUT', cookie: surveillant, body: { appreciation: 'non' }
    })).status, 403, 'le surveillant ne peut pas modifier un bulletin');
    assert.equal((await appeler('/api/surveillants', { cookie: surveillant })).status, 403,
      'seule la direction gère les comptes');

    const absenceUrl = `/api/absences/classe?classe_id=${classeA.id}&periode_id=${periode.id}`;
    const grille = await ok(absenceUrl, { cookie: surveillant });
    assert.deepEqual(grille.eleves.map(e => e.id).sort((a, b) => a - b), [eleveA, eleveB].sort((a, b) => a - b));
    assert.ok(grille.eleves.every(e => e.total_absences === null));
    assert.doesNotMatch(JSON.stringify(grille), /note|moyenne|bulletin/i, 'la grille d’absences ne contient aucun résultat');
    assert.equal((await appeler(`/api/absences/classe?classe_id=${classeB.id}&periode_id=${periode.id}`,
      { cookie: surveillant })).status, 403, 'un surveillant ne peut pas choisir une autre classe');

    const invalide = await appeler('/api/absences/classe', { method: 'PUT', cookie: surveillant, body: {
      classe_id: classeA.id, periode_id: periode.id,
      absences: [{ eleve_id: eleveA, total_absences: 2 }, { eleve_id: eleveB, total_absences: -1 }]
    } });
    assert.equal(invalide.status, 400, 'un total négatif est rejeté');
    assert.equal(base.prepare('SELECT COUNT(*) AS n FROM absences_periodes WHERE ecole_id = ?')
      .get(me.user.ecole_id).n, 0, 'la requête invalide ne laisse aucune écriture partielle');

    const sauvegarde = await ok('/api/absences/classe', { method: 'PUT', cookie: surveillant, body: {
      classe_id: classeA.id, periode_id: periode.id,
      absences: [{ eleve_id: eleveA, total_absences: 2 }, { eleve_id: eleveB, total_absences: 0 }]
    } });
    assert.equal(sauvegarde.enregistres, 2);
    assert.deepEqual(base.prepare(`SELECT eleve_id, total FROM absences_periodes
      WHERE periode_id = ? ORDER BY eleve_id`).all(periode.id).map(r => [r.eleve_id, r.total]), [[eleveA, 2], [eleveB, 0]]);

    const affectations = await ok('/api/surveillants', { cookie: direction });
    assert.equal(affectations.find(s => s.id === nouveau.id).classes[0].id, classeA.id);
    const directionGrille = await ok(absenceUrl, { cookie: direction });
    assert.deepEqual(directionGrille.eleves.map(e => [e.id, e.total_absences]).sort((a, b) => a[0] - b[0]),
      [[eleveA, 2], [eleveB, 0]]);

    const sauvegardeRubriques = await ok(`/api/bulletins/${eleveA}/${periode.id}`, {
      method: 'PUT', cookie: direction, body: {
        appreciation: 'Très bon travail et participation régulière.', decision: 'Admis(e)',
        rubriques_conseil: ['felicitations', 'tableau_honneur', 'avertissement_travail', 'ignoree']
      }
    });
    assert.equal(sauvegardeRubriques.ok, true);
    const storedBulletin = base.prepare('SELECT appreciation, decision, rubriques_conseil FROM bulletins WHERE eleve_id = ? AND periode_id = ?')
      .get(eleveA, periode.id);
    assert.deepEqual(JSON.parse(storedBulletin.rubriques_conseil), ['felicitations', 'tableau_honneur', 'avertissement_travail']);
    assert.equal(storedBulletin.decision, 'Admis(e)');

    const html = await ok(`/print/bulletin/${eleveA}?periode_id=${periode.id}`, { cookie: direction });
    for (const morceau of ['@page { size: A4 landscape', 'Notes de classes', 'Interro', 'DS', 'Moy. Classe',
      'Notes Comp.', 'Moy. Trimes.', 'Coef.', 'Moy. Pondérée', 'Nombre total d’absences', '2 absences',
      'Rubriques du conseil de classe', 'Félicitations', 'Tableau d’honneur', 'Avertissement travail',
      'Décision du conseil', 'Très bon travail et participation régulière.']) {
      assert.ok(html.includes(morceau), `le bulletin complet contient « ${morceau} »`);
    }
    assert.match(html, /class="moy bad">9,00<\/td>/, 'la moyenne de classe affiche les deux notes sans changer la formule de moyenne du bulletin');

    await ok('/api/bulletins/publier', { method: 'POST', cookie: direction,
      body: { classe_id: classeA.id, periode_id: periode.id, publie: true } });
    const sel = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync('eleve-local-2026', sel, 64).toString('hex');
    const userId = Number(base.prepare(`INSERT INTO utilisateurs
      (ecole_id, nom, email, mot_de_passe, role, cree_le) VALUES (?,?,?,?,?,?)`)
      .run(me.user.ecole_id, 'KOUASSI Ama', 'eleve-kouassi@test.tg', `scrypt$${sel}$${hash}`, 'eleve', new Date().toISOString())
      .lastInsertRowid);
    base.prepare('UPDATE eleves SET user_id = ? WHERE id = ?').run(userId, eleveA);
    const compteEleve = await connecter('eleve-kouassi@test.tg', 'eleve-local-2026');
    const bulletinPersonnel = await appeler(`/print/bulletin/${eleveA}?periode_id=${periode.id}`, { cookie: compteEleve });
    assert.equal(bulletinPersonnel.status, 200, 'un élève peut imprimer son bulletin après publication');
    assert.equal(bulletinPersonnel.cacheControl, 'private, no-store', 'le bulletin personnel ne doit pas être mis en cache');
    assert.equal((await appeler(`/print/bulletin/${eleveB}?periode_id=${periode.id}`, { cookie: compteEleve })).status, 403,
      'un élève ne peut jamais imprimer le bulletin d’un autre élève, même publié');
    await ok('/api/bulletins/publier', { method: 'POST', cookie: direction,
      body: { classe_id: classeA.id, periode_id: periode.id, publie: false } });
    assert.equal((await appeler(`/print/bulletin/${eleveA}?periode_id=${periode.id}`, { cookie: compteEleve })).status, 403,
      'le bulletin personnel reste fermé tant que la publication est retirée');

    const ids = [classeA.id, classeB.id, classeC.id].join(',');
    const rapport = await ok(`/api/rapports/compositions?classe_ids=${ids}&periode_id=${periode.id}&repartition=1`, { cookie: direction });
    assert.equal(rapport.effectif_total, 5);
    assert.equal(rapport.classes.length, 3);
    const maths = rapport.matieres.find(m => m.id === matiere.id);
    assert.ok(maths);
    assert.equal(maths.effectif_note, 5);
    assert.equal(maths.reussite, 2, 'deux élèves sur cinq ont au moins 10/20 en composition');
    assert.equal(maths.repartition.length, 20, 'la ventilation couvre les notes entières de 1 à 20');
    assert.equal(maths.repartition.reduce((somme, n) => somme + n, 0), 4,
      'la note 0 est incluse dans les notes saisies mais n’a pas de colonne dans la ventilation 1–20');
    assert.equal(maths.repartition[0], 1, 'la note 1 est présentée dans la première colonne');
    assert.equal(maths.repartition[8], 1, 'la note 9 est à l’index correspondant au 1–20');
    assert.equal(maths.repartition[10], 1, 'la note 11 est à l’index correspondant au 1–20');
    assert.equal(maths.repartition[19], 1, 'la note 20 est présentée dans la dernière colonne');

    const pdf = await ok(`/api/rapports/compositions/pdf?classe_ids=${ids}&periode_id=${periode.id}&repartition=1`, { cookie: direction });
    assert.ok(pdf.length > 500);
    assert.match(pdf.subarray(0, 8).toString(), /^%PDF-/);
    assert.equal((pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length, 1,
      'le rapport imprimable reste regroupé sur une page');
  });
