# Loan Amortization Calculator

🔗 Lien de l'application : [Easy Loan Amortization](https://easy-loan-amortization.streamlit.app)

🔗 Version web : [Simulateur de crédit](https://houssainebenadou-bit.github.io/Loan-Amortization-Calculator/)

Application web qui calcule la mensualité d'un crédit et affiche le tableau d'amortissement.
Le projet existe en deux versions qui partagent la même logique de calcul :

- **Version Python** (`app.py`, Streamlit) : la version déployée en ligne.
- **Version web** (`index.html`, `style.css`, `script.js`) : HTML, CSS et JavaScript,
  sans aucune bibliothèque, à ouvrir directement dans le navigateur.

## Fonctionnalités

Version Python :
- Calcul de la mensualité et du coût total du crédit
- Tableau d'amortissement mois par mois (intérêts, capital remboursé, reste dû)
- Export du tableau en CSV
- Graphique de l'évolution du capital restant dû

Version web, en plus :
- Apport personnel et assurance mensuelle
- Taux d'endettement par rapport au revenu (seuil indicatif de 33 %)
- Comparaison avec une deuxième offre (taux et durée différents)
- Export du tableau en CSV

## Technologies

Python, Streamlit, pandas, plotly — et HTML, CSS, JavaScript pour la version web.

## Lancer le projet

Version Python :

```
pip install -r requirements.txt
streamlit run app.py
```

Version web : ouvrir simplement le fichier `index.html` dans un navigateur.

## Aperçu

![Aperçu1](screenshot1.png)
![Aperçu2](screenshot2.png)
![Aperçu3](screenshot3.png)

## Construction

Projet conçu, développé, déployé et maintenu par El Houssaine Benadou
(version Python/Streamlit et version web HTML/CSS/JavaScript partageant
la même logique de calcul). Le seuil d'endettement de 33 % affiché par
la version web est un repère indicatif couramment utilisé, pas une norme
officielle sourcée dans ce dépôt : chaque banque applique ses propres
règles d'octroi.
