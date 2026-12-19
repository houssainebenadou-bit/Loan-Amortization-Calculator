"""Simulateur de crédit — version Python (Streamlit).

Même logique de calcul que la version web (index.html / script.js), qui est
la version mise en avant dans le README. Cette version Python se lance en
local :

    pip install -r requirements.txt
    streamlit run app.py

Les fonctions de calcul sont pures (sans Streamlit) pour être testées par
tests/test_app.py.
"""


def mensualite(capital, taux_annuel, duree_mois):
    """Mensualité d'un crédit à taux fixe (hors assurance)."""
    if capital <= 0:
        raise ValueError("Le capital doit être supérieur à zéro.")
    if taux_annuel < 0:
        raise ValueError("Le taux annuel ne peut pas être négatif.")
    if duree_mois < 1:
        raise ValueError("La durée doit être d'au moins 1 mois.")
    t = taux_annuel / 12 / 100  # taux mensuel
    if t == 0:
        return capital / duree_mois
    return capital * t / (1 - (1 + t) ** -duree_mois)


def construire_lignes(capital, taux_annuel, duree_mois, assurance=0,
                      remboursement_anticipe=0):
    """Lignes du tableau d'amortissement, mois par mois.

    Le remboursement anticipé est un montant payé en plus chaque mois :
    le tableau se termine alors avant la durée prévue, et la dernière
    mensualité est ajustée pour que le reste dû tombe exactement à zéro.
    """
    if assurance < 0:
        raise ValueError("L'assurance mensuelle ne peut pas être négative.")
    if remboursement_anticipe < 0:
        raise ValueError("Le remboursement anticipé ne peut pas être négatif.")

    t = taux_annuel / 12 / 100
    mensualite_base = mensualite(capital, taux_annuel, duree_mois)
    reste = capital
    lignes = []

    for mois in range(1, duree_mois + 1):
        if reste <= 0.005:
            break
        interets = reste * t
        # On ne paie jamais plus que ce qui reste dû, intérêts du mois compris
        paiement = min(mensualite_base + remboursement_anticipe, reste + interets)
        capital_rembourse = paiement - interets
        reste -= capital_rembourse
        if reste < 0.005:
            reste = 0.0
        lignes.append({
            "Mois": mois,
            "Mensualité": round(paiement, 2),
            "Remboursement anticipé": round(max(0.0, paiement - mensualite_base), 2),
            "Assurance": round(assurance, 2),
            "Total payé": round(paiement + assurance, 2),
            "Intérêts": round(interets, 2),
            "Capital remboursé": round(capital_rembourse, 2),
            "Reste dû": round(reste, 2),
        })
    return lignes


def calculer_resume(capital, taux_annuel, duree_mois, assurance=0, frais=0,
                    remboursement_anticipe=0):
    """Résumé complet d'une simulation : totaux, durée réelle et gains
    éventuels du remboursement anticipé par rapport à la même simulation
    sans lui."""
    if frais < 0:
        raise ValueError("Les frais de dossier ne peuvent pas être négatifs.")

    lignes = construire_lignes(capital, taux_annuel, duree_mois, assurance,
                               remboursement_anticipe)
    duree_reelle = len(lignes)
    interets_totaux = sum(ligne["Intérêts"] for ligne in lignes)
    assurance_totale = assurance * duree_reelle
    cout_total = interets_totaux + assurance_totale + frais

    mois_gagnes = 0
    interets_economises = 0.0
    if remboursement_anticipe > 0:
        lignes_sans = construire_lignes(capital, taux_annuel, duree_mois,
                                        assurance, 0)
        interets_sans = sum(ligne["Intérêts"] for ligne in lignes_sans)
        mois_gagnes = len(lignes_sans) - duree_reelle
        interets_economises = interets_sans - interets_totaux

    m = mensualite(capital, taux_annuel, duree_mois)
    return {
        "lignes": lignes,
        "mensualite": m,  # hors assurance
        "mensualite_totale": m + assurance + remboursement_anticipe,
        "duree_reelle": duree_reelle,
        "interets_totaux": interets_totaux,
        "assurance_totale": assurance_totale,
        "frais": frais,
        "cout_total": cout_total,
        "total_rembourse": capital + cout_total,
        "mois_gagnes": mois_gagnes,
        "interets_economises": interets_economises,
    }


def tableau_amortissement(capital, taux_annuel, duree_mois, assurance=0,
                          remboursement_anticipe=0):
    """Tableau d'amortissement sous forme de DataFrame pandas."""
    import pandas as pd

    lignes = construire_lignes(capital, taux_annuel, duree_mois, assurance,
                               remboursement_anticipe)
    return pd.DataFrame(lignes)


def format_dh(montant):
    """Formater un montant en dirhams, par exemple : 1 060,66 DH."""
    texte = f"{montant:,.2f}".replace(",", " ").replace(".", ",")
    return texte + " DH"


def main():
    import pandas as pd
    import plotly.express as px
    import streamlit as st

    st.title("Simulateur de crédit")
    st.write("Version Python du simulateur. La version web, mise en avant "
             "dans le README, offre les mêmes calculs dans le navigateur.")

    colonne1, colonne2 = st.columns(2)
    with colonne1:
        montant = st.number_input("Montant du projet (DH)", min_value=1,
                                  max_value=100_000_000, value=100000, step=1000)
        apport = st.number_input("Apport personnel (DH)", min_value=0,
                                 value=0, step=1000)
        taux = st.number_input("Taux annuel (%)", min_value=0.0, max_value=30.0,
                               value=5.0, step=0.1)
        duree = st.number_input("Durée (mois)", min_value=1, max_value=600,
                                value=120, step=1)
    with colonne2:
        assurance = st.number_input("Assurance mensuelle (DH)", min_value=0,
                                    value=0, step=10)
        frais = st.number_input("Frais de dossier (DH)", min_value=0,
                                value=0, step=100)
        anticipe = st.number_input("Remboursement anticipé mensuel (DH)",
                                   min_value=0, value=0, step=100)
        revenu = st.number_input("Revenu mensuel (DH, 0 si non renseigné)",
                                 min_value=0, value=0, step=500)

    if apport >= montant:
        st.error("L'apport doit être inférieur au montant du projet, "
                 "sinon il n'y a rien à emprunter.")
        return
    if frais > montant:
        st.error("Les frais de dossier ne peuvent pas dépasser "
                 "le montant du projet.")
        return

    capital = montant - apport
    resume = calculer_resume(capital, taux, int(duree), assurance, frais,
                             anticipe)

    st.metric("Mensualité totale (assurance comprise)",
              format_dh(resume["mensualite_totale"]))
    col1, col2, col3, col4 = st.columns(4)
    col1.metric("Capital emprunté", format_dh(capital))
    col2.metric("Durée réelle", f"{resume['duree_reelle']} mois")
    col3.metric("Coût total du crédit", format_dh(resume["cout_total"]))
    col4.metric("Total remboursé", format_dh(resume["total_rembourse"]))
    col1, col2, col3 = st.columns(3)
    col1.metric("Intérêts totaux", format_dh(resume["interets_totaux"]))
    col2.metric("Assurance totale", format_dh(resume["assurance_totale"]))
    col3.metric("Frais de dossier", format_dh(resume["frais"]))

    if anticipe > 0 and resume["mois_gagnes"] > 0:
        st.info(
            f"Avec {format_dh(anticipe)} de remboursement anticipé chaque "
            f"mois, le crédit se termine en {resume['duree_reelle']} mois au "
            f"lieu de {int(duree)} : {resume['mois_gagnes']} mois gagnés et "
            f"{format_dh(resume['interets_economises'])} d'intérêts économisés."
        )

    if revenu > 0:
        taux_endettement = resume["mensualite_totale"] / revenu * 100
        st.metric("Taux d'endettement",
                  f"{taux_endettement:.1f}".replace(".", ",") + " %")
        st.progress(min(taux_endettement, 100) / 100)
        if taux_endettement <= 33:
            st.success("La mensualité reste sous le seuil indicatif de 33 % "
                       "du revenu.")
        else:
            st.warning("Attention : la mensualité dépasse le seuil indicatif "
                       "de 33 % du revenu. Ce seuil est un repère, chaque "
                       "banque applique ses propres règles.")

    # Comparaison avec une deuxième offre (même capital, assurance et
    # remboursement anticipé ; seuls taux, durée et frais changent)
    st.subheader("Comparer avec une autre offre")
    col1, col2, col3 = st.columns(3)
    taux2 = col1.number_input("Taux annuel de l'offre 2 (%)", min_value=0.0,
                              max_value=30.0, value=6.0, step=0.1)
    duree2 = col2.number_input("Durée de l'offre 2 (mois)", min_value=1,
                               max_value=600, value=120, step=1)
    frais2 = col3.number_input("Frais de dossier de l'offre 2 (DH)",
                               min_value=0, value=0, step=100)
    if frais2 > montant:
        st.error("Les frais de dossier de l'offre 2 ne peuvent pas dépasser "
                 "le montant du projet.")
    else:
        resume2 = calculer_resume(capital, taux2, int(duree2), assurance,
                                  frais2, anticipe)
        col1, col2 = st.columns(2)
        col1.metric("Offre 1 — coût total", format_dh(resume["cout_total"]))
        col2.metric("Offre 2 — coût total", format_dh(resume2["cout_total"]))
        difference = resume["cout_total"] - resume2["cout_total"]
        if abs(difference) < 0.01:
            st.write("Les deux offres ont le même coût total.")
        elif difference < 0:
            st.success(f"L'offre 1 est la moins chère : vous économisez "
                       f"{format_dh(-difference)} par rapport à l'offre 2.")
        else:
            st.success(f"L'offre 2 est la moins chère : vous économisez "
                       f"{format_dh(difference)} par rapport à l'offre 1.")

    df = pd.DataFrame(resume["lignes"])
    st.subheader("Tableau d'amortissement")
    st.dataframe(df, width="stretch")

    # Télécharger le tableau en CSV (ouvrable avec Excel)
    csv = df.to_csv(index=False, sep=";").encode("utf-8-sig")
    st.download_button(
        "Exporter en CSV",
        data=csv,
        file_name="tableau-amortissement.csv",
        mime="text/csv",
    )

    fig = px.line(df, x="Mois", y="Reste dû",
                  title="Évolution du capital restant dû")
    st.plotly_chart(fig, width="stretch")


if __name__ == "__main__":
    main()
