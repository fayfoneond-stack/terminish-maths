'use strict';

const PDFDocument = require('pdfkit');

function rapportCompositions(fusion, { repartition = false } = {}) {
  const matieres = (fusion.matieres || []).map(m => {
    const participants = m.participants || [];
    // Le rapport facultatif présente les notes entières de 1 à 20.
    // Un 0 reste une note saisie (dans l’effectif et le taux), sans colonne dédiée.
    const notes = Array.from({ length: 20 }, (_, index) => {
      const note = index + 1;
      const ligne = (m.repartition || []).find(x => Number(x.note) === note);
      return ligne ? Number(ligne.n) || 0 : 0;
    });
    const notesSaisies = participants.length;
    const reussite = participants.filter(p => Number(p.valeur) >= 10).length;
    return {
      id: m.id,
      nom: m.nom,
      effectif_note: notesSaisies,
      reussite,
      taux_reussite: notesSaisies ? Math.round((reussite / notesSaisies) * 10000) / 100 : null,
      ...(repartition ? { repartition: notes } : {})
    };
  });
  return {
    etablissement: fusion.etablissement?.nom || '',
    annee_scolaire: fusion.periode?.annee_scolaire || fusion.etablissement?.annee_scolaire || '',
    periode: fusion.periode || null,
    classes: (fusion.classes || []).map(c => ({ id: c.id, nom: c.nom, niveau: c.niveau, cycle: c.cycle })),
    effectif_total: Number(fusion.stats?.effectif_total) || 0,
    matieres,
    repartition: !!repartition
  };
}

function dateFr(date = new Date()) {
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

function genererRapportCompositionsPDF(rapport) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 24, compress: true });
    const morceaux = [];
    doc.on('data', morceau => morceaux.push(morceau));
    doc.on('end', () => resolve(Buffer.concat(morceaux)));
    doc.on('error', reject);

    const gauche = doc.page.margins.left;
    const droite = doc.page.width - doc.page.margins.right;
    const largeur = droite - gauche;
    const bas = doc.page.height - doc.page.margins.bottom;
    const titrePeriode = rapport.periode?.libelle || 'Période';
    const classes = rapport.classes.map(c => c.nom).join(' · ') || 'Aucune classe';
    const titre = `Rapport des compositions — ${titrePeriode}`;

    doc.fillColor('#0b3d2e').font('Helvetica-Bold').fontSize(15)
      .text(titre, gauche, 24, { width: largeur, align: 'center', lineBreak: false });
    doc.fillColor('#52675d').font('Helvetica').fontSize(8)
      .text(rapport.etablissement, gauche, 46, { width: largeur, align: 'center', lineBreak: false });
    doc.fontSize(7.5).text(`Année ${rapport.annee_scolaire} · Classes regroupées : ${classes}`,
      gauche, 60, { width: largeur, align: 'center', lineBreak: false });
    doc.fontSize(7.5).text(`Effectif total : ${rapport.effectif_total} · Rapport synthétique des notes de composition`,
      gauche, 73, { width: largeur, align: 'center', lineBreak: false });

    const colonnesRepartition = rapport.repartition ? Array.from({ length: 20 }, (_, i) => i + 1) : [];
    const wEffectif = rapport.repartition ? 47 : 76;
    const wReussite = rapport.repartition ? 53 : 78;
    const wTaux = rapport.repartition ? 0 : 74;
    const wMatiere = rapport.repartition ? 138 : largeur - wEffectif - wReussite - wTaux;
    const largeurNotes = largeur - wMatiere - wEffectif - wReussite - wTaux;
    const wNote = colonnesRepartition.length ? largeurNotes / colonnesRepartition.length : 0;
    const entetes = [
      { label: 'Matière', largeur: wMatiere, align: 'left' },
      { label: 'Élèves notés', largeur: wEffectif, align: 'center' },
      { label: '≥ 10/20', largeur: wReussite, align: 'center' },
      ...(rapport.repartition ? colonnesRepartition.map(n => ({ label: String(n), largeur: wNote, align: 'center' }))
        : [{ label: 'Réussite', largeur: wTaux, align: 'center' }])
    ];
    const enteteY = 91;
    const hauteurEntete = 22;
    const espacePied = 27;
    const lignes = rapport.matieres || [];
    const hauteurDisponible = Math.max(40, bas - enteteY - hauteurEntete - espacePied);
    const hauteurLigne = Math.min(18, hauteurDisponible / Math.max(1, lignes.length));
    const tailleTexte = Math.min(7.2, Math.max(1.2, hauteurLigne * 0.43));

    const dessinerLigne = (valeurs, y, hauteur, entete = false, index = 0) => {
      let x = gauche;
      entetes.forEach((col, i) => {
        doc.lineWidth(0.35).strokeColor(entete ? '#0b3d2e' : '#cbd9d2')
          .fillColor(entete ? '#0b3d2e' : (index % 2 ? '#f3f7f5' : '#ffffff'))
          .rect(x, y, col.largeur, hauteur).fillAndStroke();
        const brut = String(valeurs[i] ?? '');
        doc.fillColor(entete ? '#ffffff' : '#10241c').font(entete ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(entete ? Math.max(5, Math.min(6.5, tailleTexte)) : tailleTexte);
        const pad = entete ? 2 : 3;
        let texte = brut;
        while (texte.length > 1 && doc.widthOfString(texte) > col.largeur - pad * 2) texte = texte.slice(0, -2) + '…';
        doc.text(texte, x + pad, y + Math.max(1, (hauteur - tailleTexte) / 2 - 0.5), {
          width: col.largeur - pad * 2, height: hauteur - 1, align: col.align, lineBreak: false
        });
        x += col.largeur;
      });
    };

    dessinerLigne(entetes.map(c => c.label), enteteY, hauteurEntete, true);
    let y = enteteY + hauteurEntete;
    if (!lignes.length) {
      doc.fillColor('#52675d').font('Helvetica-Oblique').fontSize(9)
        .text('Aucune matière disponible pour les classes et la période sélectionnées.', gauche + 4, y + 12,
          { width: largeur - 8, align: 'center' });
    } else {
      lignes.forEach((m, i) => {
        const valeurs = [m.nom, m.effectif_note, m.reussite,
          ...(rapport.repartition ? (m.repartition || Array(20).fill(0)) : [`${m.taux_reussite == null ? '—' : `${m.taux_reussite} %`}`])];
        dessinerLigne(valeurs, y, hauteurLigne, false, i);
        y += hauteurLigne;
      });
    }

    const legendeY = Math.min(y + 6, bas - 20);
    const legende = rapport.repartition
      ? 'Ventilation : note arrondie à l’entier le plus proche, de 1 à 20. Les 0/20 sont comptés parmi les élèves notés et le taux, sans colonne dédiée. Réussite : note ≥ 10/20.'
      : 'La colonne ≥ 10/20 compte les élèves ayant obtenu au moins 10 en composition. Les absences de notes ne sont pas comptées comme des échecs.';
    doc.fillColor('#52675d').font('Helvetica').fontSize(7)
      .text(legende, gauche, legendeY, { width: largeur - 10, align: 'left', lineBreak: false });
    doc.fillColor('#82938b').fontSize(6.5)
      .text(`Imprimé le ${dateFr()} · Terminish École`, gauche, bas - 10, {
        width: largeur, align: 'right', lineBreak: false
      });
    doc.end();
  });
}

module.exports = { rapportCompositions, genererRapportCompositionsPDF };
