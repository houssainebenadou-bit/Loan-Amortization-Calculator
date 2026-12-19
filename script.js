// Simulateur de crédit — version web (HTML/CSS/JavaScript, sans bibliothèque)
// Même logique de calcul que la version Python (app.py).
// Les fonctions de calcul sont pures (sans accès à la page) pour être
// testées hors navigateur par tests/test_calcul.js.

// ---------------------------------------------------------------------------
// Calculs purs
// ---------------------------------------------------------------------------

// Mensualité d'un crédit à taux fixe (hors assurance, hors remboursement anticipé)
function calculerMensualite(capital, tauxAnnuel, dureeMois) {
  const t = tauxAnnuel / 12 / 100; // taux mensuel
  if (t === 0) {
    return capital / dureeMois;
  }
  return capital * t / (1 - Math.pow(1 + t, -dureeMois));
}

// Construire le tableau d'amortissement mois par mois.
// Le remboursement anticipé est un montant payé en plus chaque mois :
// le tableau se termine alors avant la durée prévue, et la dernière
// mensualité est ajustée pour que le reste dû tombe exactement à zéro.
function construireTableau(capital, tauxAnnuel, dureeMois, assurance, remboursementAnticipe) {
  const t = tauxAnnuel / 12 / 100;
  const mensualiteBase = calculerMensualite(capital, tauxAnnuel, dureeMois);
  const anticipe = remboursementAnticipe || 0;
  let reste = capital;
  const lignes = [];

  for (let mois = 1; mois <= dureeMois && reste > 0.005; mois++) {
    const interets = reste * t;
    // On ne paie jamais plus que ce qui reste dû, intérêts du mois compris
    const mensualite = Math.min(mensualiteBase + anticipe, reste + interets);
    const capitalRembourse = mensualite - interets;
    reste = reste - capitalRembourse;
    if (reste < 0.005) {
      reste = 0;
    }
    lignes.push({
      mois: mois,
      mensualite: mensualite, // hors assurance, remboursement anticipé compris
      remboursementAnticipe: Math.max(0, mensualite - mensualiteBase),
      interets: interets,
      capitalRembourse: capitalRembourse,
      assurance: assurance || 0,
      totalPaye: mensualite + (assurance || 0),
      resteDu: reste
    });
  }
  return lignes;
}

// Résumé complet d'une simulation : totaux, durée réelle et gains éventuels
// du remboursement anticipé par rapport à la même simulation sans lui.
function calculerResume(capital, tauxAnnuel, dureeMois, assurance, frais, remboursementAnticipe) {
  const tableau = construireTableau(capital, tauxAnnuel, dureeMois, assurance, remboursementAnticipe);
  const mensualite = calculerMensualite(capital, tauxAnnuel, dureeMois);
  const dureeReelle = tableau.length;

  let interetsTotaux = 0;
  tableau.forEach(function (ligne) {
    interetsTotaux += ligne.interets;
  });

  const assuranceTotale = (assurance || 0) * dureeReelle;
  const coutTotal = interetsTotaux + assuranceTotale + (frais || 0);

  // Comparaison avec la même simulation sans remboursement anticipé
  let moisGagnes = 0;
  let interetsEconomises = 0;
  if (remboursementAnticipe > 0) {
    const tableauSans = construireTableau(capital, tauxAnnuel, dureeMois, assurance, 0);
    let interetsSans = 0;
    tableauSans.forEach(function (ligne) {
      interetsSans += ligne.interets;
    });
    moisGagnes = tableauSans.length - dureeReelle;
    interetsEconomises = interetsSans - interetsTotaux;
  }

  return {
    tableau: tableau,
    mensualite: mensualite, // hors assurance
    mensualiteTotale: mensualite + (assurance || 0) + (remboursementAnticipe || 0),
    dureeReelle: dureeReelle,
    interetsTotaux: interetsTotaux,
    assuranceTotale: assuranceTotale,
    frais: frais || 0,
    coutTotal: coutTotal,
    totalRembourse: capital + coutTotal,
    moisGagnes: moisGagnes,
    interetsEconomises: interetsEconomises
  };
}

// Regrouper le tableau mensuel par année (pour l'affichage annuel)
function agregerParAnnee(lignes) {
  const annees = [];
  lignes.forEach(function (ligne) {
    const annee = Math.ceil(ligne.mois / 12);
    if (!annees[annee - 1]) {
      annees[annee - 1] = {
        annee: annee,
        totalPaye: 0,
        interets: 0,
        capitalRembourse: 0,
        assurance: 0,
        resteDu: 0
      };
    }
    const cumul = annees[annee - 1];
    cumul.totalPaye += ligne.totalPaye;
    cumul.interets += ligne.interets;
    cumul.capitalRembourse += ligne.capitalRembourse;
    cumul.assurance += ligne.assurance;
    cumul.resteDu = ligne.resteDu; // reste dû en fin d'année
  });
  return annees;
}

// Valider les entrées du formulaire. Renvoie un message d'erreur en français,
// ou une chaîne vide si tout est correct. Le revenu est optionnel (null ou 0).
function validerEntrees(valeurs) {
  const champsObligatoires = ["montant", "taux", "duree"];
  for (const nom of champsObligatoires) {
    if (typeof valeurs[nom] !== "number" || !isFinite(valeurs[nom])) {
      return "Veuillez saisir un montant, un taux et une durée valides (nombres uniquement).";
    }
  }
  const champsOptionnels = ["apport", "assurance", "frais", "remboursementAnticipe", "revenu"];
  for (const nom of champsOptionnels) {
    const valeur = valeurs[nom];
    if (valeur !== null && valeur !== undefined &&
        (typeof valeur !== "number" || !isFinite(valeur))) {
      return "Un des montants saisis n'est pas un nombre valide.";
    }
  }

  if (valeurs.montant <= 0) {
    return "Le montant du projet doit être supérieur à zéro.";
  }
  if (valeurs.montant > 100000000) {
    return "Le montant du projet ne peut pas dépasser 100 000 000 DH.";
  }
  if (valeurs.apport < 0) {
    return "L'apport personnel ne peut pas être négatif.";
  }
  if (valeurs.apport >= valeurs.montant) {
    return "L'apport doit être inférieur au montant du projet, sinon il n'y a rien à emprunter.";
  }
  if (valeurs.taux < 0 || valeurs.taux > 30) {
    return "Le taux annuel doit être compris entre 0 % et 30 %.";
  }
  if (!Number.isInteger(valeurs.duree) || valeurs.duree < 1 || valeurs.duree > 600) {
    return "La durée doit être un nombre entier de mois, entre 1 et 600.";
  }
  if (valeurs.assurance < 0) {
    return "L'assurance mensuelle ne peut pas être négative.";
  }
  if (valeurs.frais < 0) {
    return "Les frais de dossier ne peuvent pas être négatifs.";
  }
  if (valeurs.frais > valeurs.montant) {
    return "Les frais de dossier ne peuvent pas dépasser le montant du projet.";
  }
  if (valeurs.remboursementAnticipe < 0) {
    return "Le remboursement anticipé mensuel ne peut pas être négatif.";
  }
  if (valeurs.revenu !== null && valeurs.revenu !== undefined && valeurs.revenu < 0) {
    return "Le revenu mensuel ne peut pas être négatif.";
  }
  return "";
}

// ---------------------------------------------------------------------------
// Affichage
// ---------------------------------------------------------------------------

// Dernier tableau calculé, gardé pour l'export CSV et le graphique
let dernierTableau = [];
let dernierCapital = 0;
let affichageAnnuel = false;

// Formater un montant en dirhams, par exemple : 1 060,66 DH
function formatDH(montant) {
  return montant.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + " DH";
}

// Formater une durée en mois, avec l'équivalent en années quand c'est parlant
function formatDuree(mois) {
  if (mois < 12) {
    return mois + (mois > 1 ? " mois" : " mois");
  }
  const annees = Math.floor(mois / 12);
  const reste = mois % 12;
  let texte = mois + " mois (" + annees + (annees > 1 ? " ans" : " an");
  if (reste > 0) {
    texte += " et " + reste + " mois";
  }
  return texte + ")";
}

// Lire un champ numérique ; un champ optionnel vide vaut 0 (ou null pour le revenu)
function lireNombre(id, videVautNull) {
  const texte = document.getElementById(id).value.trim();
  if (texte === "") {
    return videVautNull ? null : 0;
  }
  return parseFloat(texte.replace(",", "."));
}

function lireValeurs() {
  return {
    montant: lireNombre("montant"),
    apport: lireNombre("apport"),
    taux: lireNombre("taux"),
    duree: lireNombre("duree"),
    assurance: lireNombre("assurance"),
    frais: lireNombre("frais"),
    remboursementAnticipe: lireNombre("remboursement-anticipe"),
    revenu: lireNombre("revenu", true)
  };
}

// Dessiner la courbe du capital restant dû, en haute résolution (écrans retina)
function dessinerGraphique(lignes, capital) {
  const canvas = document.getElementById("graphique");
  const ctx = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  const largeur = canvas.clientWidth;
  const hauteur = canvas.clientHeight;
  if (largeur === 0 || lignes.length === 0) {
    return;
  }
  canvas.width = largeur * ratio;
  canvas.height = hauteur * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, largeur, hauteur);

  const duree = lignes.length;
  // Marges calculées d'après la largeur réelle des étiquettes,
  // pour qu'aucun montant ni le dernier mois ne soient coupés.
  ctx.font = "12px Arial";
  const margeGauche = Math.ceil(ctx.measureText(formatDH(capital)).width) + 16;
  const margeDroite = Math.ceil(ctx.measureText("Mois " + duree).width / 2) + 4;
  const margeHaut = 16;
  const margeBas = 34;
  const zoneLargeur = largeur - margeGauche - margeDroite;
  const zoneHauteur = hauteur - margeHaut - margeBas;

  const x = function (mois) {
    return margeGauche + zoneLargeur * mois / duree;
  };
  const y = function (valeur) {
    return margeHaut + zoneHauteur * (1 - valeur / capital);
  };

  // Grille horizontale et étiquettes des montants
  ctx.font = "12px Arial";
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i++) {
    const valeur = capital * i / 4;
    const yLigne = y(valeur);
    ctx.strokeStyle = i === 0 ? "#b9c6bf" : "#eef1ef";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(margeGauche, yLigne);
    ctx.lineTo(largeur - margeDroite, yLigne);
    ctx.stroke();
    ctx.fillStyle = "#4a5a52";
    ctx.fillText(formatDH(valeur), margeGauche - 8, yLigne + 4);
  }

  // Étiquettes des mois
  ctx.textAlign = "center";
  const pasMois = duree <= 12 ? 1 : duree <= 60 ? 12 : duree <= 180 ? 24 : 60;
  for (let mois = 0; mois <= duree; mois += pasMois) {
    ctx.fillText("Mois " + mois, x(mois), hauteur - 12);
  }
  if (duree % pasMois !== 0) {
    ctx.fillText("Mois " + duree, x(duree), hauteur - 12);
  }

  // Aire sous la courbe, puis la courbe (mois 0 = capital de départ)
  const points = [{ mois: 0, resteDu: capital }].concat(lignes);
  ctx.beginPath();
  points.forEach(function (point, i) {
    if (i === 0) {
      ctx.moveTo(x(point.mois), y(point.resteDu));
    } else {
      ctx.lineTo(x(point.mois), y(point.resteDu));
    }
  });
  ctx.lineTo(x(duree), y(0));
  ctx.lineTo(x(0), y(0));
  ctx.closePath();
  ctx.fillStyle = "rgba(29, 122, 68, 0.12)";
  ctx.fill();

  ctx.beginPath();
  points.forEach(function (point, i) {
    if (i === 0) {
      ctx.moveTo(x(point.mois), y(point.resteDu));
    } else {
      ctx.lineTo(x(point.mois), y(point.resteDu));
    }
  });
  ctx.strokeStyle = "#1d7a44";
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Point final à zéro
  ctx.beginPath();
  ctx.arc(x(duree), y(0), 4, 0, Math.PI * 2);
  ctx.fillStyle = "#14532d";
  ctx.fill();

  canvas.setAttribute("aria-label",
    "Graphique du capital restant dû : il part de " + formatDH(capital) +
    " et descend jusqu'à zéro au mois " + duree + ".");
}

// Afficher le tableau, en mensuel ou en annuel selon le bouton choisi
function afficherTableau(lignes) {
  const entete = document.getElementById("entete-corps-tableau");
  const corps = document.getElementById("corps-tableau");
  corps.innerHTML = "";

  if (affichageAnnuel) {
    entete.innerHTML = "<tr><th>Année</th><th>Total payé</th><th>Intérêts</th>" +
      "<th>Capital remboursé</th><th>Assurance</th><th>Reste dû en fin d'année</th></tr>";
    agregerParAnnee(lignes).forEach(function (annee) {
      const tr = document.createElement("tr");
      tr.innerHTML =
        "<td>Année " + annee.annee + "</td>" +
        "<td>" + formatDH(annee.totalPaye) + "</td>" +
        "<td>" + formatDH(annee.interets) + "</td>" +
        "<td>" + formatDH(annee.capitalRembourse) + "</td>" +
        "<td>" + formatDH(annee.assurance) + "</td>" +
        "<td>" + formatDH(annee.resteDu) + "</td>";
      corps.appendChild(tr);
    });
  } else {
    entete.innerHTML = "<tr><th>Mois</th><th>Mensualité</th><th>Remboursement anticipé</th>" +
      "<th>Assurance</th><th>Total payé</th><th>Intérêts</th>" +
      "<th>Capital remboursé</th><th>Reste dû</th></tr>";
    lignes.forEach(function (ligne) {
      const tr = document.createElement("tr");
      tr.innerHTML =
        "<td>" + ligne.mois + "</td>" +
        "<td>" + formatDH(ligne.mensualite) + "</td>" +
        "<td>" + formatDH(ligne.remboursementAnticipe) + "</td>" +
        "<td>" + formatDH(ligne.assurance) + "</td>" +
        "<td>" + formatDH(ligne.totalPaye) + "</td>" +
        "<td>" + formatDH(ligne.interets) + "</td>" +
        "<td>" + formatDH(ligne.capitalRembourse) + "</td>" +
        "<td>" + formatDH(ligne.resteDu) + "</td>";
      corps.appendChild(tr);
    });
  }
}

// Jauge et message du taux d'endettement (seuil de 33 % indicatif)
function afficherEndettement(mensualiteTotale, revenu) {
  const zoneValeur = document.getElementById("res-endettement");
  const message = document.getElementById("message-endettement");
  const jauge = document.getElementById("jauge-endettement");
  const remplissage = document.getElementById("jauge-remplissage");

  if (!revenu || revenu <= 0) {
    zoneValeur.textContent = "—";
    remplissage.style.width = "0%";
    remplissage.className = "jauge-remplissage";
    jauge.setAttribute("aria-valuenow", "0");
    message.textContent = "Renseignez votre revenu mensuel pour voir le taux d'endettement.";
    message.className = "message";
    return;
  }

  const tauxEndettement = mensualiteTotale / revenu * 100;
  zoneValeur.textContent = tauxEndettement.toFixed(1).replace(".", ",") + " %";
  remplissage.style.width = Math.min(tauxEndettement, 100) + "%";
  remplissage.className = "jauge-remplissage" +
    (tauxEndettement <= 33 ? "" : tauxEndettement <= 40 ? " moyen" : " eleve");
  jauge.setAttribute("aria-valuenow", String(Math.round(Math.min(tauxEndettement, 100))));

  if (tauxEndettement <= 33) {
    message.textContent = "La mensualité reste sous le seuil indicatif de 33 % du revenu.";
    message.className = "message bon";
  } else {
    message.textContent = "Attention : la mensualité dépasse le seuil indicatif de 33 % du revenu. " +
      "Ce seuil est un repère, chaque banque applique ses propres règles.";
    message.className = "message attention";
  }
}

// Comparer l'offre principale avec la deuxième offre, en deux cartes
function comparerOffres(valeurs, capital, resume1) {
  const taux2 = lireNombre("taux2");
  const duree2 = lireNombre("duree2");
  const frais2 = lireNombre("frais2");
  const erreur = document.getElementById("erreur-comparaison");
  const message = document.getElementById("resultat-comparaison");

  const offre2Valide = isFinite(taux2) && taux2 >= 0 && taux2 <= 30 &&
    Number.isInteger(duree2) && duree2 >= 1 && duree2 <= 600 &&
    isFinite(frais2) && frais2 >= 0 && frais2 <= valeurs.montant;
  if (!offre2Valide) {
    erreur.textContent = "Offre 2 : vérifiez le taux (0 à 30 %), la durée (1 à 600 mois entiers) et les frais.";
    message.textContent = "";
    return;
  }
  erreur.textContent = "";

  const resume2 = calculerResume(capital, taux2, duree2, valeurs.assurance, frais2,
    valeurs.remboursementAnticipe);

  const remplir = function (prefixe, resume) {
    document.getElementById(prefixe + "-mensualite").textContent = formatDH(resume.mensualiteTotale);
    document.getElementById(prefixe + "-cout").textContent = formatDH(resume.coutTotal);
    document.getElementById(prefixe + "-duree").textContent = formatDuree(resume.dureeReelle);
  };
  remplir("offre1", resume1);
  remplir("offre2", resume2);

  const difference = resume1.coutTotal - resume2.coutTotal;
  const carte1 = document.getElementById("offre1");
  const carte2 = document.getElementById("offre2");
  const badge1 = document.getElementById("badge-offre1");
  const badge2 = document.getElementById("badge-offre2");
  carte1.classList.remove("gagnante");
  carte2.classList.remove("gagnante");
  badge1.hidden = true;
  badge2.hidden = true;

  if (Math.abs(difference) < 0.01) {
    message.textContent = "Les deux offres ont le même coût total.";
  } else if (difference < 0) {
    carte1.classList.add("gagnante");
    badge1.hidden = false;
    message.textContent = "L'offre 1 est la moins chère : vous économisez " +
      formatDH(-difference) + " sur le coût total par rapport à l'offre 2.";
  } else {
    carte2.classList.add("gagnante");
    badge2.hidden = false;
    message.textContent = "L'offre 2 est la moins chère : vous économisez " +
      formatDH(difference) + " sur le coût total par rapport à l'offre 1.";
  }
}

// Fonction principale : lire le formulaire, calculer, tout afficher
function calculer() {
  const valeurs = lireValeurs();
  const erreur = document.getElementById("erreur");
  const messageErreur = validerEntrees(valeurs);
  if (messageErreur) {
    erreur.textContent = messageErreur;
    return;
  }
  erreur.textContent = "";

  const capital = valeurs.montant - valeurs.apport;
  const resume = calculerResume(capital, valeurs.taux, valeurs.duree,
    valeurs.assurance, valeurs.frais, valeurs.remboursementAnticipe);

  dernierTableau = resume.tableau;
  dernierCapital = capital;

  document.getElementById("res-mensualite-totale").textContent = formatDH(resume.mensualiteTotale);
  let detail = "dont " + formatDH(resume.mensualite) + " de mensualité";
  if (valeurs.assurance > 0) {
    detail += " + " + formatDH(valeurs.assurance) + " d'assurance";
  }
  if (valeurs.remboursementAnticipe > 0) {
    detail += " + " + formatDH(valeurs.remboursementAnticipe) + " de remboursement anticipé";
  }
  document.getElementById("res-detail-mensualite").textContent = detail;

  document.getElementById("res-capital").textContent = formatDH(capital);
  document.getElementById("res-duree").textContent = formatDuree(resume.dureeReelle);
  document.getElementById("res-interets").textContent = formatDH(resume.interetsTotaux);
  document.getElementById("res-assurance-totale").textContent = formatDH(resume.assuranceTotale);
  document.getElementById("res-frais").textContent = formatDH(resume.frais);
  document.getElementById("res-cout").textContent = formatDH(resume.coutTotal);
  document.getElementById("res-total").textContent = formatDH(resume.totalRembourse);

  const encadre = document.getElementById("message-anticipe");
  if (valeurs.remboursementAnticipe > 0 && resume.moisGagnes > 0) {
    encadre.hidden = false;
    encadre.textContent = "Avec " + formatDH(valeurs.remboursementAnticipe) +
      " de remboursement anticipé chaque mois, le crédit se termine en " +
      formatDuree(resume.dureeReelle) + " au lieu de " + formatDuree(valeurs.duree) +
      " : " + resume.moisGagnes + (resume.moisGagnes > 1 ? " mois gagnés" : " mois gagné") +
      " et " + formatDH(resume.interetsEconomises) + " d'intérêts économisés.";
  } else {
    encadre.hidden = true;
    encadre.textContent = "";
  }

  afficherEndettement(resume.mensualiteTotale, valeurs.revenu);
  comparerOffres(valeurs, capital, resume);
  afficherTableau(dernierTableau);
  dessinerGraphique(dernierTableau, dernierCapital);
}

// Exporter le tableau mensuel en fichier CSV (ouvrable avec Excel)
function exporterCSV() {
  if (dernierTableau.length === 0) {
    return;
  }
  const nombre = function (valeur) {
    return valeur.toFixed(2).replace(".", ",");
  };
  let csv = "Mois;Mensualité;Remboursement anticipé;Assurance;Total payé;" +
    "Intérêts;Capital remboursé;Reste dû\n";
  dernierTableau.forEach(function (ligne) {
    csv += ligne.mois + ";" +
      nombre(ligne.mensualite) + ";" +
      nombre(ligne.remboursementAnticipe) + ";" +
      nombre(ligne.assurance) + ";" +
      nombre(ligne.totalPaye) + ";" +
      nombre(ligne.interets) + ";" +
      nombre(ligne.capitalRembourse) + ";" +
      nombre(ligne.resteDu) + "\n";
  });

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(blob);
  lien.download = "tableau-amortissement.csv";
  lien.click();
  URL.revokeObjectURL(lien.href);
}

// ---------------------------------------------------------------------------
// Partage par l'adresse (paramètres dans l'URL)
// ---------------------------------------------------------------------------

const PARAMETRES = {
  montant: "montant",
  apport: "apport",
  taux: "taux",
  duree: "duree",
  assurance: "assurance",
  frais: "frais",
  anticipe: "remboursement-anticipe",
  revenu: "revenu",
  taux2: "taux2",
  duree2: "duree2",
  frais2: "frais2"
};

// Au chargement, appliquer les paramètres présents dans l'adresse, s'ils sont valides
function chargerParametres() {
  const params = new URLSearchParams(window.location.search);
  Object.keys(PARAMETRES).forEach(function (nom) {
    if (!params.has(nom)) {
      return;
    }
    const valeur = parseFloat(params.get(nom));
    if (isFinite(valeur) && valeur >= 0) {
      document.getElementById(PARAMETRES[nom]).value = String(valeur);
    }
  });
}

// Copier un lien qui rouvre exactement la même simulation
function partager() {
  const params = new URLSearchParams();
  Object.keys(PARAMETRES).forEach(function (nom) {
    const valeur = document.getElementById(PARAMETRES[nom]).value.trim();
    if (valeur !== "") {
      params.set(nom, valeur);
    }
  });
  const lien = window.location.origin + window.location.pathname + "?" + params.toString();
  const message = document.getElementById("message-partage");

  const confirmer = function () {
    message.textContent = "Lien copié : il rouvre exactement cette simulation.";
    message.className = "message bon";
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(lien).then(confirmer, function () {
      window.prompt("Copiez ce lien de partage :", lien);
    });
  } else {
    window.prompt("Copiez ce lien de partage :", lien);
  }
}

// ---------------------------------------------------------------------------
// Branchements
// ---------------------------------------------------------------------------

document.getElementById("btn-calculer").addEventListener("click", calculer);
document.getElementById("btn-csv").addEventListener("click", exporterCSV);
document.getElementById("btn-partager").addEventListener("click", partager);
document.getElementById("btn-imprimer").addEventListener("click", function () {
  window.print();
});

// Recalcul automatique à chaque saisie
Object.values(PARAMETRES).forEach(function (id) {
  document.getElementById(id).addEventListener("input", calculer);
});

// Bascule mensuel / annuel du tableau
const btnMensuel = document.getElementById("btn-mensuel");
const btnAnnuel = document.getElementById("btn-annuel");
btnMensuel.addEventListener("click", function () {
  affichageAnnuel = false;
  btnMensuel.setAttribute("aria-pressed", "true");
  btnAnnuel.setAttribute("aria-pressed", "false");
  afficherTableau(dernierTableau);
});
btnAnnuel.addEventListener("click", function () {
  affichageAnnuel = true;
  btnAnnuel.setAttribute("aria-pressed", "true");
  btnMensuel.setAttribute("aria-pressed", "false");
  afficherTableau(dernierTableau);
});

// Redessiner le graphique quand la fenêtre change de taille
window.addEventListener("resize", function () {
  if (dernierTableau.length > 0) {
    dessinerGraphique(dernierTableau, dernierCapital);
  }
});

chargerParametres();
calculer();
