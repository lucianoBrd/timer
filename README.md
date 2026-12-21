# TimerPlus en PWA

Version personnelle en français de TimerPlus Android 2.0.8 avec les onglets Métronome et Cohérence inspirés de Running Metronome 1.5.4 et Coherence 4.216.1730. L’application fonctionne sans BlueStacks, sans serveur distant et sans dépendance npm à installer.

## Ouvrir et installer

Avec Node 24, double-cliquer sur **TimerPlus.cmd** sous Windows, ou exécuter `npm start` (PowerShell accepte `npm.cmd start`). Ouvrir [TimerPlus](http://127.0.0.1:4280/) puis vérifier la mention « Disponible hors connexion » dans Réglages. Choisir « Installer TimerPlus » dans le menu de Chrome ou Edge. Conserver cette adresse et ce profil pour retrouver les données.

Le serveur écoute uniquement sur cet ordinateur. Fermer sa fenêtre ou utiliser Ctrl+C pour l’arrêter. Pour une autre machine, servir le contenu de `dist/` en HTTPS. Une ouverture en file:// ne permet pas l’installation. Aucune publication externe n’a été effectuée.

## Utilisation

- **Modèles** regroupe les 33 séances. La loupe filtre par nom ou sport. La durée de la liste exclut la préparation. L’aperçu inclut la préparation.
- **Mes minuteurs** regroupe les favoris et les créations. Le cœur ajoute une copie ou propose son retrait. Le crayon ouvre l’éditeur. Modifier un modèle enregistre une copie personnelle.
- Le bouton **+** crée une séance. Un round regroupe plusieurs intervalles répétés. Le réglage des cycles répète l’ensemble des blocs. Pour modifier la couleur ou le son, ouvrir le sélecteur correspondant dans l’intervalle.
- En cours de séance, utiliser le bouton central pour suspendre ou reprendre. Les flèches changent de phase. Le chronomètre poursuit le comptage après chaque signal. Après rechargement, toucher la page pour réactiver l’audio si le navigateur l’exige.
- Les données sont stockées dans le navigateur. Les vider efface les séances personnelles. Les alertes peuvent être suspendues hors premier plan, en veille ou après fermeture. L’horloge est recalculée à la reprise. La voix, la vibration et le maintien de l’écran allumé dépendent de l’appareil.

## Métronome de course

1. Ouvrir **Métronome** et choisir de 70 à 200 pas/min par incréments de 2. Les boutons − et + permettent de passer d’une extrémité à l’autre.
2. En **Simple**, le signal marque un pas sur deux. En **Double**, deux timbres alternent à chaque pas. À 180 pas/min, cela donne respectivement 90 et 180 sons par minute.
3. Choisir un son de 1 à 6. **Écouter** joue cinq cycles de démonstration à 100 cycles/min. Le volume indépendant agit uniquement sur le métronome. Lorsqu’il est désactivé, régler le volume de l’appareil.
4. Choisir **Libre**, une durée de 5, 10, 15 ou 20 minutes, ou ajouter jusqu’à quatre durées entre 1 minute et 2 h 59. Pour retirer une durée personnelle, la sélectionner puis toucher **Supprimer**. Changer d’objectif remet le temps à zéro.
5. Toucher **Démarrer**. La flèche circulaire remet le temps à zéro. Le carré arrête la lecture. À la durée cible, le métronome s’arrête et joue un signal final.

Le métronome continue dans les autres onglets de TimerPlus. Pendant une séance, le bouton de cadence permet de le suspendre et de le reprendre séparément. La pause de la séance ne suspend pas le métronome. Le soleil et la lune changent le thème de cet onglet. Le navigateur conserve les réglages. La reprise après fermeture demande un geste pour activer le son.

## Cohérence

1. Choisir un exercice. Les deux valeurs indiquent les secondes d’inspiration puis d’expiration. Le réglage initial est **5 s / 5 s pendant 5 min**.
2. Choisir une durée rapide ou toucher le crayon pour régler la durée de 1 à 600 minutes et les deux phases de 1 à 999 secondes au dixième près.
3. Toucher **Commencer**. Le soleil monte à l’inspiration et descend à l’expiration. Les réglages en haut à droite permettent de modifier la musique, les sons des phases, le carillon final, les vibrations, les messages et le thème. Ils restent accessibles pendant la séance.
4. Quitter l’onglet suspend la respiration. Le métronome reste indépendant. **Finir** permet de conserver la durée déjà effectuée ou d’abandonner. Une séance complète rejoint automatiquement le journal.
5. **Journal** affiche les durées, les respirations estimées à partir des intervalles, les séries de jours et le calendrier. Toucher une séance pour corriger sa durée ou la supprimer. **Exporter** génère un CSV avec les dates en UTC. Les données restent dans ce navigateur.
6. **Rappels** permet de définir plusieurs horaires quotidiens. Les rappels web dépendent de l’exécution de la page et des autorisations du navigateur. Pour les recevoir après fermeture, importer le fichier .ics dans son calendrier. Les changements effectués ensuite dans la PWA ne modifient pas les événements déjà importés.

## Développement

- `npm test` exécute les 51 tests du catalogue, des minuteurs, du métronome et de la respiration.
- `npm run build` recrée `dist/` avec un cache versionné. Fermer les onglets précédents pour activer une nouvelle version.
- `node tests/browser.cjs` utilise Chrome et playwright-core avec un profil temporaire. Démarrer le serveur avant ce test. Installer playwright-core séparément pour reproduire ce contrôle si nécessaire. Les captures restent dans `.local/`.
- `node tests/metro-browser.cjs` vérifie également le métronome hors ligne avec Chrome et playwright-core.
- `node tests/coherence-browser.cjs` contrôle les séances, le journal, les rappels et le décodage audio en mode hors ligne.
- [Analyse et limites](ANALYSE.md). Les médias et modèles de TimerPlus, Running Metronome et Coherence appartiennent à leurs titulaires. Vérifier les droits de diffusion avant tout partage.

