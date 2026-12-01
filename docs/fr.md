# Mega

Calcule le coût de vos contrats d'électricité Mega variables et dynamiques dans Gladys (Belgique).

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes, cherchez **Mega** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration**.

- **Jeton de sécurité ENTSO-E** (contrats dynamiques seulement) : créez un compte gratuit sur la [plateforme de transparence ENTSO-E](https://transparency.entsoe.eu/) et demandez un jeton. Il sert à lire le prix day-ahead belge de l'électricité.
- **Intervalle de mise à jour** : fréquence de récupération des prix (15 minutes minimum, 60 par défaut).

Le bouton **Actualiser les prix spot** les récupère immédiatement.

## Utilisation

Dans l'assistant de contrat d'énergie de Gladys, choisissez un modèle Mega :

- **Mega variable** : saisissez le prix de l'énergie du mois (€/kWh) et votre TVA. Mettez le contrat à jour quand Mega change son tarif mensuel.
- **Mega dynamique** : le prix suit le prix spot : `coefficient × prix spot + marge` (€/kWh), TVA ajoutée. Saisissez le coefficient et la marge de votre contrat Mega. L'intégration alimente le calendrier `spot-be` avec les prix day-ahead belges ; un intervalle sans prix publié est valorisé plus tard, jamais à zéro. Un prix spot négatif est valorisé à zéro, car Gladys refuse un coût négatif.

Les formules sont génériques : vérifiez-les avec votre contrat et vos factures.

## Scènes et tableaux de bord

- **Déclencheur** _Prix spot mis à jour_ : émis quand de nouveaux prix sont publiés. Filtre sur les prix négatifs ; variables : nombre de créneaux, prix le plus bas et le plus haut, prix négatifs.
- **Action** _Actualiser les prix spot_ : récupère les prix maintenant (sorties : créneaux, prix le plus bas et le plus haut).
- **Widget** _Prix spot_ : prix spot actuel, état du jeton, dernière mise à jour et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-mega/issues).
