// Simulateur de crédit
// Même logique de calcul que la version Python (app.py).

// Dernier tableau calculé, gardé pour l'export CSV
let dernierTableau = [];

// Formater un montant en dirhams, par exemple : 1 060,66 DH
function formatDH(montant) {
  return montant.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + " DH";
}

// Mensualité d'un crédit à taux fixe
function calculerMensualite(capital, tauxAnnuel, dureeMois) {
  const t = tauxAnnuel / 12 / 100; // taux mensuel
  if (t === 0) {
    return capital / dureeMois;
  }
  return capital * t / (1 - Math.pow(1 + t, -dureeMois));
}

// Construire le tableau d'amortissement mois par mois
function construireTableau(capital, tauxAnnuel, dureeMois, assurance) {
  const t = tauxAnnuel / 12 / 100;
  const mensualite = calculerMensualite(capital, tauxAnnuel, dureeMois);
  let reste = capital;
  const lignes = [];

  for (let mois = 1; mois <= dureeMois; mois++) {
    const interets = reste * t;
    const capitalRembourse = mensualite - interets;
    reste = reste - capitalRembourse;
    lignes.push({
      mois: mois,
      mensualite: mensualite,
      interets: interets,
      capitalRembourse: capitalRembourse,
      assurance: assurance,
      resteDu: Math.max(reste, 0)
    });
  }
  return lignes;
}

// Lire un champ numérique du formulaire
function lireNombre(id) {
  return parseFloat(document.getElementById(id).value);
}

// Dessiner la courbe du capital restant dû sur le canvas
function dessinerGraphique(lignes) {
  const canvas = document.getElementById("graphique");
  const ctx = canvas.getContext("2d");
  const largeur = canvas.width;
  const hauteur = canvas.height;
  const marge = 45;

  ctx.clearRect(0, 0, largeur, hauteur);

  const resteMax = lignes[0].resteDu + lignes[0].capitalRembourse;
  const x = function (i) {
    return marge + (largeur - 2 * marge) * i / (lignes.length - 1 || 1);
  };
  const y = function (valeur) {
    return hauteur - marge - (hauteur - 2 * marge) * valeur / resteMax;
  };

  // Axes
  ctx.strokeStyle = "#b9c6bf";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(marge, marge);
  ctx.lineTo(marge, hauteur - marge);
  ctx.lineTo(largeur - marge, hauteur - marge);
  ctx.stroke();

  // Étiquettes
  ctx.fillStyle = "#4a5a52";
  ctx.font = "13px Arial";
  ctx.fillText(formatDH(resteMax), 5, marge - 8);
  ctx.fillText("Mois 1", marge, hauteur - marge + 20);
  const texteFin = "Mois " + lignes.length;
  ctx.fillText(texteFin, largeur - marge - ctx.measureText(texteFin).width, hauteur - marge + 20);

  // Courbe
  ctx.strokeStyle = "#1d7a44";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  lignes.forEach(function (ligne, i) {
    if (i === 0) {
      ctx.moveTo(x(i), y(ligne.resteDu));
    } else {
      ctx.lineTo(x(i), y(ligne.resteDu));
    }
  });
  ctx.stroke();
}

// Afficher le tableau d'amortissement dans la page
function afficherTableau(lignes) {
  const corps = document.getElementById("corps-tableau");
  corps.innerHTML = "";
  lignes.forEach(function (ligne) {
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td>" + ligne.mois + "</td>" +
      "<td>" + formatDH(ligne.mensualite) + "</td>" +
      "<td>" + formatDH(ligne.interets) + "</td>" +
      "<td>" + formatDH(ligne.capitalRembourse) + "</td>" +
      "<td>" + formatDH(ligne.assurance) + "</td>" +
      "<td>" + formatDH(ligne.resteDu) + "</td>";
    corps.appendChild(tr);
  });
}

// Comparer l'offre principale avec la deuxième offre
function comparerOffres(capital, taux, duree, assurance) {
  const taux2 = lireNombre("taux2");
  const duree2 = Math.round(lireNombre("duree2"));
  const zone = document.getElementById("resultat-comparaison");

  if (isNaN(taux2) || isNaN(duree2) || taux2 < 0 || duree2 < 1) {
    zone.textContent = "";
    return;
  }

  const mensualite1 = calculerMensualite(capital, taux, duree) + assurance;
  const cout1 = mensualite1 * duree - capital;
  const mensualite2 = calculerMensualite(capital, taux2, duree2) + assurance;
  const cout2 = mensualite2 * duree2 - capital;

  let texte =
    "Offre 1 : " + formatDH(mensualite1) + " par mois, coût total " + formatDH(cout1) + ". " +
    "Offre 2 : " + formatDH(mensualite2) + " par mois, coût total " + formatDH(cout2) + ". ";

  if (Math.abs(cout1 - cout2) < 0.01) {
    texte += "Les deux offres coûtent la même chose.";
  } else if (cout1 < cout2) {
    texte += "L'offre 1 est moins chère, vous économisez " + formatDH(cout2 - cout1) + ".";
  } else {
    texte += "L'offre 2 est moins chère, vous économisez " + formatDH(cout1 - cout2) + ".";
  }
  zone.textContent = texte;
}

// Fonction principale : lire le formulaire, calculer, afficher
function calculer() {
  const montant = lireNombre("montant");
  const apport = lireNombre("apport") || 0;
  const taux = lireNombre("taux");
  const duree = Math.round(lireNombre("duree"));
  const assurance = lireNombre("assurance") || 0;
  const revenu = lireNombre("revenu");
  const erreur = document.getElementById("erreur");

  // Vérifications simples des valeurs saisies
  if (isNaN(montant) || isNaN(taux) || isNaN(duree) || montant <= 0 || taux < 0 || duree < 1) {
    erreur.textContent = "Veuillez saisir un montant, un taux et une durée valides.";
    return;
  }
  if (apport < 0 || apport >= montant) {
    erreur.textContent = "L'apport doit être inférieur au montant du projet.";
    return;
  }
  if (assurance < 0) {
    erreur.textContent = "L'assurance ne peut pas être négative.";
    return;
  }
  erreur.textContent = "";

  const capital = montant - apport;
  const mensualite = calculerMensualite(capital, taux, duree);
  const mensualiteTotale = mensualite + assurance;
  const coutTotal = mensualiteTotale * duree - capital;

  document.getElementById("res-capital").textContent = formatDH(capital);
  document.getElementById("res-mensualite").textContent = formatDH(mensualiteTotale);
  document.getElementById("res-cout").textContent = formatDH(coutTotal);

  // Taux d'endettement, si le revenu est renseigné
  const zoneEndettement = document.getElementById("res-endettement");
  const message = document.getElementById("message-endettement");
  if (!isNaN(revenu) && revenu > 0) {
    const tauxEndettement = mensualiteTotale / revenu * 100;
    zoneEndettement.textContent = tauxEndettement.toFixed(1).replace(".", ",") + " %";
    if (tauxEndettement <= 33) {
      message.textContent = "La mensualité reste sous le seuil indicatif de 33 % du revenu.";
      message.className = "message bon";
    } else {
      message.textContent = "Attention : la mensualité dépasse le seuil indicatif de 33 % du revenu.";
      message.className = "message attention";
    }
  } else {
    zoneEndettement.textContent = "—";
    message.textContent = "Renseignez votre revenu mensuel pour voir le taux d'endettement.";
    message.className = "message";
  }

  dernierTableau = construireTableau(capital, taux, duree, assurance);
  afficherTableau(dernierTableau);
  dessinerGraphique(dernierTableau);
  comparerOffres(capital, taux, duree, assurance);
}

// Exporter le tableau en fichier CSV (ouvrable avec Excel)
function exporterCSV() {
  if (dernierTableau.length === 0) {
    return;
  }
  let csv = "Mois;Mensualité;Intérêts;Capital remboursé;Assurance;Reste dû\n";
  dernierTableau.forEach(function (ligne) {
    csv += ligne.mois + ";" +
      ligne.mensualite.toFixed(2) + ";" +
      ligne.interets.toFixed(2) + ";" +
      ligne.capitalRembourse.toFixed(2) + ";" +
      ligne.assurance.toFixed(2) + ";" +
      ligne.resteDu.toFixed(2) + "\n";
  });

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(blob);
  lien.download = "tableau-amortissement.csv";
  lien.click();
  URL.revokeObjectURL(lien.href);
}

// Brancher les boutons et lancer un premier calcul
document.getElementById("btn-calculer").addEventListener("click", calculer);
document.getElementById("btn-csv").addEventListener("click", exporterCSV);
calculer();
