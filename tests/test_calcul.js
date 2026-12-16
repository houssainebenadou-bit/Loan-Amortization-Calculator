// Test du calcul de mensualité et du tableau d'amortissement.
// Les deux fonctions pures sont extraites de script.js (le reste du
// fichier manipule la page et ne peut pas tourner hors navigateur).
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

// Cas de référence : 100 000 DH, 5 % par an, 120 mois -> 1 060,66 DH
const mensualite = calculerMensualite(100000, 5, 120);
assert(Math.abs(mensualite - 1060.66) < 0.01, "mensualité inattendue : " + mensualite);

// Taux zéro : simple division
assert.strictEqual(calculerMensualite(12000, 0, 12), 1000);

// Le tableau couvre toute la durée et le capital restant finit à zéro
const tableau = construireTableau(100000, 5, 120, 0);
assert.strictEqual(tableau.length, 120);
assert(Math.abs(tableau[119].resteDu) < 0.01, "reste dû final : " + tableau[119].resteDu);

console.log("OK : mensualité, taux zéro et tableau d'amortissement vérifiés.");
