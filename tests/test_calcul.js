// Tests du calcul de mensualité, du tableau d'amortissement, du
// remboursement anticipé et de la validation des entrées.
// Les fonctions pures sont extraites de script.js (le reste du fichier
// manipule la page et ne peut pas tourner hors navigateur).
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const source = fs.readFileSync(path.join(__dirname, "..", "script.js"), "utf8");

function extraire(nom) {
  const debut = source.indexOf("function " + nom);
  assert(debut !== -1, "fonction introuvable : " + nom);
  let profondeur = 0;
  for (let i = source.indexOf("{", debut); i < source.length; i++) {
    if (source[i] === "{") profondeur++;
    if (source[i] === "}") {
      profondeur--;
      if (profondeur === 0) return source.slice(debut, i + 1);
    }
  }
  throw new Error("accolade fermante introuvable : " + nom);
}

eval(extraire("calculerMensualite"));
eval(extraire("construireTableau"));
eval(extraire("calculerResume"));
eval(extraire("agregerParAnnee"));
eval(extraire("validerEntrees"));

function proche(valeur, attendu, tolerance, message) {
  assert(Math.abs(valeur - attendu) < tolerance,
    message + " : " + valeur + " au lieu de " + attendu);
}

// Cas de référence : 100 000 DH, 5 % par an, 120 mois -> 1 060,66 DH
const mensualite = calculerMensualite(100000, 5, 120);
proche(mensualite, 1060.66, 0.01, "mensualité inattendue");

// Taux zéro : simple division
assert.strictEqual(calculerMensualite(12000, 0, 12), 1000);

// Le tableau couvre toute la durée et le capital restant finit à zéro
const tableau = construireTableau(100000, 5, 120, 0, 0);
assert.strictEqual(tableau.length, 120);
assert.strictEqual(tableau[119].resteDu, 0, "reste dû final : " + tableau[119].resteDu);
const capitalTotal = tableau.reduce((somme, ligne) => somme + ligne.capitalRembourse, 0);
proche(capitalTotal, 100000, 0.01, "capital remboursé total");

// Résumé de référence : coût total et total remboursé vérifiés
const resume = calculerResume(100000, 5, 120, 0, 0, 0);
proche(resume.interetsTotaux, 27278.62, 0.01, "intérêts totaux");
proche(resume.coutTotal, 27278.62, 0.01, "coût total");
proche(resume.totalRembourse, 127278.62, 0.01, "total remboursé");
assert.strictEqual(resume.dureeReelle, 120);
assert.strictEqual(resume.moisGagnes, 0);

// Assurance et frais comptés dans le coût total, et dans chaque ligne
const resumeAssurance = calculerResume(100000, 5, 120, 50, 1000, 0);
assert.strictEqual(resumeAssurance.assuranceTotale, 6000);
proche(resumeAssurance.coutTotal, 27278.62 + 6000 + 1000, 0.01, "coût avec assurance et frais");
proche(resumeAssurance.mensualiteTotale, 1110.66, 0.01, "mensualité assurance comprise");
proche(resumeAssurance.tableau[0].totalPaye,
  resumeAssurance.tableau[0].mensualite + 50, 0.001, "total payé de la première ligne");

// Remboursement anticipé : durée raccourcie, intérêts économisés, fin à zéro
// (+200 DH/mois : 97 mois au lieu de 120, 5 624,74 DH d'intérêts économisés)
const resumeAnticipe = calculerResume(100000, 5, 120, 0, 0, 200);
assert.strictEqual(resumeAnticipe.dureeReelle, 97);
assert.strictEqual(resumeAnticipe.moisGagnes, 23);
proche(resumeAnticipe.interetsEconomises, 5624.74, 0.01, "intérêts économisés");
assert.strictEqual(resumeAnticipe.tableau[96].resteDu, 0);
assert(resumeAnticipe.tableau[0].remboursementAnticipe === 200,
  "remboursement anticipé de la première ligne");
// La dernière mensualité est ajustée, jamais supérieure à mensualité + anticipé
assert(resumeAnticipe.tableau[96].mensualite <= mensualite + 200 + 0.01,
  "dernière mensualité ajustée");

// Remboursement anticipé énorme : tout est soldé dès le premier mois
const tableauSolde = construireTableau(100000, 5, 120, 0, 200000);
assert.strictEqual(tableauSolde.length, 1);
assert.strictEqual(tableauSolde[0].resteDu, 0);
proche(tableauSolde[0].mensualite, 100000 + 100000 * 5 / 1200, 0.01,
  "mensualité du premier mois soldé");

// Regroupement annuel : 10 années, dernière à zéro, capital complet
const annees = agregerParAnnee(tableau);
assert.strictEqual(annees.length, 10);
assert.strictEqual(annees[9].resteDu, 0);
proche(annees.reduce((somme, annee) => somme + annee.capitalRembourse, 0),
  100000, 0.01, "capital annuel total");

// Validation des entrées
const valeursValides = {
  montant: 100000, apport: 10000, taux: 5, duree: 120,
  assurance: 50, frais: 1000, remboursementAnticipe: 200, revenu: 8000
};
assert.strictEqual(validerEntrees(valeursValides), "");
assert.strictEqual(validerEntrees({ ...valeursValides, revenu: null }), "");
assert(validerEntrees({ ...valeursValides, montant: NaN }) !== "", "montant non numérique");
assert(validerEntrees({ ...valeursValides, montant: 0 }) !== "", "montant nul");
assert(validerEntrees({ ...valeursValides, montant: -5000 }) !== "", "montant négatif");
assert(validerEntrees({ ...valeursValides, apport: 100000 }) !== "", "apport égal au montant");
assert(validerEntrees({ ...valeursValides, apport: 150000 }) !== "", "apport supérieur");
assert(validerEntrees({ ...valeursValides, taux: 31 }) !== "", "taux au-delà de 30 %");
assert(validerEntrees({ ...valeursValides, taux: -1 }) !== "", "taux négatif");
assert(validerEntrees({ ...valeursValides, duree: 601 }) !== "", "durée au-delà de 600");
assert(validerEntrees({ ...valeursValides, duree: 12.5 }) !== "", "durée non entière");
assert(validerEntrees({ ...valeursValides, assurance: -10 }) !== "", "assurance négative");
assert(validerEntrees({ ...valeursValides, frais: -10 }) !== "", "frais négatifs");
assert(validerEntrees({ ...valeursValides, remboursementAnticipe: -10 }) !== "",
  "remboursement anticipé négatif");
assert(validerEntrees({ ...valeursValides, revenu: -10 }) !== "", "revenu négatif");

console.log("OK : mensualité, taux zéro, tableau, assurance/frais, " +
  "remboursement anticipé, regroupement annuel et validation vérifiés.");
