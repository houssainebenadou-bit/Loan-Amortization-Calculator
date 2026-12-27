# Loan Amortization Calculator

[![CI](https://github.com/houssainebenadou-bit/Loan-Amortization-Calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/houssainebenadou-bit/Loan-Amortization-Calculator/actions/workflows/ci.yml)

## ▶ [Ouvrir le simulateur de crédit](https://houssainebenadou-bit.github.io/Loan-Amortization-Calculator/)

Application web gratuite qui calcule la mensualité d'un crédit, son coût total
et son tableau d'amortissement. Le calcul se fait instantanément dans le
navigateur, sans inscription et sans envoyer de données à un serveur.

![Aperçu du simulateur de crédit](docs/apercu.svg)

*Exemple vérifié : 100 000 DH empruntés à 5 % sur 120 mois donnent une
mensualité de 1 060,66 DH et un coût total de 27 278,62 DH.*

## Fonctionnalités

- **Mensualité et coût total** à partir du montant du projet, de l'apport
  personnel, du taux annuel et de la durée
- **Assurance mensuelle et frais de dossier** intégrés au coût total et au
  total remboursé
- **Remboursement anticipé mensuel** : montant payé en plus chaque mois, avec
  la durée réelle, les mois gagnés et les intérêts économisés
  (exemple : +200 DH/mois sur le crédit ci-dessus le termine en 97 mois au
  lieu de 120 et économise 5 624,74 DH d'intérêts)
- **Taux d'endettement** par rapport au revenu mensuel, avec jauge visuelle
  (seuil indicatif de 33 %, voir la note plus bas)
- **Comparaison de deux offres** (taux, durée et frais différents) présentées
  en cartes, avec l'offre la moins chère mise en évidence et l'économie réalisée
- **Graphique** de l'évolution du capital restant dû
- **Tableau d'amortissement** mensuel ou annuel, avec la dernière mensualité
  ajustée pour tomber exactement à zéro
- **Export CSV** du tableau (ouvrable avec Excel), assurance et remboursement
  anticipé compris
- **Lien de partage** : les paramètres de la simulation sont copiés dans
  l'adresse, pour rouvrir exactement la même simulation
- **Impression** propre des résultats, du graphique et du tableau
- Recalcul automatique à chaque saisie et validation des entrées
  (montants négatifs, apport supérieur au projet, durée ou taux hors limites…)

## Technologies

Version web (celle mise en avant ci-dessus) : **HTML, CSS et JavaScript**,
sans aucune bibliothèque. Le graphique est dessiné directement sur un
`<canvas>`.

Le dépôt contient aussi une **version Python** (`app.py`, avec Streamlit,
pandas et plotly) qui reprend la même logique de calcul et les mêmes entrées
(apport, assurance, frais, remboursement anticipé, revenu). Elle se lance en
local, voir ci-dessous.

## Lancer le projet

Version web : ouvrir simplement le fichier `index.html` dans un navigateur,
ou utiliser la [version en ligne](https://houssainebenadou-bit.github.io/Loan-Amortization-Calculator/).

Version Python :

```bash
pip install -r requirements.txt
streamlit run app.py
```

## Tests

Les calculs sont couverts par des tests automatiques : les tests JavaScript
sont relancés à chaque modification par GitHub Actions (voir le badge CI en
haut de page), et les mêmes cas sont vérifiés côté Python en local :

```bash
node tests/test_calcul.js   # mensualité, tableau, remboursement anticipé, validation
python -m unittest discover -s tests   # même logique côté Python
```

Cas de référence testé des deux côtés : 100 000 DH, 5 % par an, 120 mois
→ mensualité de 1 060,66 DH, tableau de 120 lignes se terminant à zéro.

## Construction

Projet conçu, développé, déployé et maintenu par El Houssaine Benadou.
La version web HTML/CSS/JavaScript et la version Python partagent la même
logique de calcul. Le seuil d'endettement de 33 % affiché par le simulateur
est un repère indicatif couramment utilisé, pas une norme officielle sourcée
dans ce dépôt : chaque banque applique ses propres règles d'octroi.

## Auteur, contact et licence

Simulateur conçu, développé, déployé et maintenu par **El Houssaine Benadou**.
Une question, une erreur de calcul repérée, une idée d'amélioration ?
Écrivez à [houssainebenadou@gmail.com](mailto:houssainebenadou@gmail.com)
ou retrouvez ses autres projets sur
[github.com/houssainebenadou-bit](https://github.com/houssainebenadou-bit).

© 2026 El Houssaine Benadou — code publié sous [licence MIT](LICENSE) :
réutilisation libre, à condition de conserver la mention de copyright.
