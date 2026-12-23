# Timer

![Logo de Timer](web/favicon.png)

Timer est une version personnelle en français de TimerPlus Android 2.0.8. Elle réunit les minuteurs, le [Métronome](#métronome-de-course), les exercices de [Cohérence](#cohérence) et le calculateur d’[Allure](#allure). L’application fonctionne sans serveur distant et sans dépendance npm à installer.

Les onglets Métronome et Cohérence s’inspirent de Running Metronome 1.5.4 et Coherence 4.216.1730, étudiés avec REA et Ghidra. L’onglet Allure reprend les conventions de calcul de [RunMotion](https://run-motion.com/calcul-vitesse-moyenne-allure/).

## Ouvrir et installer

Avec Node 24, double-cliquer sur **Timer.cmd** sous Windows, ou exécuter `npm start` (PowerShell accepte `npm.cmd start`). Ouvrir [Timer](http://127.0.0.1:4280/) puis vérifier la mention « Disponible hors connexion » dans Réglages. Choisir « Installer Timer » dans le menu de Chrome ou Edge. Conserver cette adresse et ce profil pour retrouver les données.

Le serveur écoute uniquement sur cet ordinateur. Fermer sa fenêtre ou utiliser Ctrl+C pour l’arrêter. Une ouverture en file:// ne permet pas l’installation. La [version GitHub Pages](https://lucianobrd.github.io/timer/) est publiée par `.github/workflows/pages.yml` sur les envois vers `main`. Les sauvegardes du navigateur sont distinctes pour le site publié et la version locale.

## Mettre Timer à jour

Depuis l’icône de l’écran d’accueil, ouvrir **Réglages → Application** pour voir la version affichée. Avec une connexion Internet, toucher **Vérifier les mises à jour**, puis **Appliquer la mise à jour** si le bouton apparaît. Mettre le métronome en pause avant de recharger. Les minuteurs et les réglages enregistrés sont conservés.

Timer vérifie aussi les mises à jour au retour au premier plan si la dernière vérification date de plus d’une minute. Une fois la nouvelle version téléchargée, Timer peut se recharger automatiquement au démarrage avant toute interaction, sauf si une séance est enregistrée en cours. Si l’ancienne version n’affiche pas encore le bouton, ouvrir Timer en ligne, attendre la fin du téléchargement, fermer complètement Timer et le rouvrir. Éviter de supprimer l’application ou d’effacer les données du site.

## Utilisation

- **Modèles** regroupe les 33 séances. La loupe filtre par nom ou sport. La durée de la liste exclut la préparation. L’aperçu inclut la préparation.
- **Mes minuteurs** regroupe les favoris et les créations. Le cœur ajoute une copie ou propose son retrait. Le crayon ouvre l’éditeur. Modifier un modèle enregistre une copie personnelle.
- Le bouton **+** crée une séance. Un round regroupe plusieurs intervalles répétés. Le réglage des cycles répète l’ensemble des blocs. Pour modifier la couleur ou le son, ouvrir le sélecteur correspondant dans l’intervalle.
- En cours de séance, utiliser le bouton central pour suspendre ou reprendre. Les flèches changent de phase. Le chronomètre poursuit le comptage après chaque signal. Après rechargement, toucher la page pour réactiver l’audio si le navigateur l’exige.
- Les données sont stockées dans le navigateur. Les vider efface les séances personnelles. Les alertes peuvent être suspendues hors premier plan, en veille ou après fermeture. L’horloge est recalculée à la reprise. La voix, la vibration et le maintien de l’écran allumé dépendent de l’appareil.

## Réglages

L’onglet **Réglages** regroupe les préférences et affiche un résumé pour chaque activité. Le bouton à curseurs en haut à droite ouvre le même panneau depuis l’activité en cours. Les modifications sont enregistrées immédiatement sur l’appareil. Fermer le panneau avec la croix ou Échap.

- **Général** permet de garder l’écran allumé pendant les séances et de choisir si Timer doit se mélanger à la musique d’une autre application.
- **Minuteurs** regroupe le volume des signaux, le décompte, les annonces vocales et les vibrations. Les listes **Modèles** et **Minuteurs** partagent ces préférences.
- **Métronome** regroupe le son, le volume indépendant et le thème clair.
- **Cohérence** regroupe la musique, le guidage et les modes Jour, Nuit et Auto. Nuit est le choix initial pour les nouvelles installations. Le choix précédent reste enregistré.
- **Allure** permet de choisir la distance de passage par défaut. Elle s’applique au prochain calcul réinitialisé et préserve le calcul en cours.

### Écouter de la musique pendant une séance

Lancer la musique dans son lecteur, puis ouvrir **Réglages → Général → Garder ma musique**. Cette option est activée par défaut, sauf si le son en mode silencieux a été explicitement choisi auparavant. Timer demande au navigateur de mélanger les sons et laisse les commandes multimédias au lecteur. Le résultat dépend du téléphone et du navigateur.

Sur iPhone, le [mixage respecte le mode silencieux](https://bugs.webkit.org/show_bug.cgi?id=252746#c3). Pour entendre les deux, désactiver le mode silencieux, monter le volume multimédia et essayer **Réglages → Minuteurs → Écouter le signal** pendant la musique. Si la voix perturbe la lecture, désactiver les annonces vocales. Pour la respiration, la musique d’ambiance se coupe séparément dans **Réglages → Cohérence**. Garder Timer au premier plan.

### Verrouiller l’écran sur iPhone

Dans **Réglages → Général**, désactiver **Garder ma musique**, puis lancer un minuteur ou le métronome. Attendre le premier son avant de verrouiller l’écran. Timer prépare sur l’appareil une piste audio avec les bips, le décompte et la cloche finale, ou les battements du métronome. La lecture peut ainsi continuer sans rafraîchissement de l’écran, même hors connexion. Elle reste soumise aux restrictions d’iOS. Le chronomètre sans limite, les annonces vocales et les vibrations nécessitent de garder Timer au premier plan.

Le [mode de lecture multimédia](https://developer.mozilla.org/en-US/docs/Web/API/AudioSession/type) peut interrompre Spotify ou Apple Music. Sur iPhone, le [mode de mixage](https://developer.apple.com/library/archive/documentation/Audio/Conceptual/AudioSessionProgrammingGuide/AudioSessionCategoriesandModes/AudioSessionCategoriesandModes.html) peut devenir silencieux au verrouillage. Pour écouter les deux ensemble, activer **Garder ma musique** et **Garder l’écran allumé**, désactiver le mode silencieux et laisser Timer visible.

## Métronome de course

1. Ouvrir **Métronome** et choisir de 70 à 200 pas/min par incréments de 2. Les boutons − et + permettent de passer d’une extrémité à l’autre.
2. En **Simple**, le signal marque un pas sur deux. En **Double**, deux timbres alternent à chaque pas. À 180 pas/min, cela donne respectivement 90 et 180 sons par minute.
3. Toucher la ligne **Son** et choisir un son de 1 à 6. **Écouter** joue cinq cycles de démonstration à 100 cycles/min. Le volume indépendant agit uniquement sur le métronome. Lorsqu’il est désactivé, régler le volume de l’appareil.
4. Toucher **Objectif** pour choisir **Libre**, une durée de 5, 10, 15 ou 20 minutes, ou ajouter jusqu’à quatre durées entre 1 minute et 2 h 59. Pour retirer une durée personnelle, la sélectionner puis toucher **Supprimer**. Changer d’objectif remet le temps à zéro.
5. Toucher **Démarrer**. La flèche circulaire remet le temps à zéro. Le carré arrête la lecture. À la durée cible, le métronome s’arrête et joue un signal final.

Le métronome continue dans les autres onglets de Timer. Pendant une séance, le bouton de cadence permet de le suspendre et de le reprendre séparément. La pause de la séance ne suspend pas le métronome. Le navigateur conserve les réglages. La reprise après fermeture demande un geste pour activer le son.

## Cohérence

1. Choisir un exercice. Les deux valeurs indiquent les secondes d’inspiration puis d’expiration. Le réglage initial est **5 s / 5 s pendant 5 min**.
2. Choisir une durée rapide ou toucher le crayon pour régler la durée de 1 à 600 minutes et les deux phases de 1 à 999 secondes au dixième près.
3. Toucher **Commencer**. Le soleil monte à l’inspiration et descend à l’expiration. Les réglages en haut à droite permettent de modifier la musique, les sons des phases, le carillon final, les vibrations, les messages et le thème. Ils restent accessibles pendant la séance.
4. Quitter l’onglet suspend la respiration. Le métronome reste indépendant. Pour arrêter la séance avant la fin, toucher **Finir** puis **Confirmer**. À la fin de la séance, Timer revient au choix des exercices sans enregistrer d’historique.
5. La cloche **Rappels** permet de définir plusieurs horaires quotidiens. Les rappels web dépendent de l’exécution de la page et des autorisations du navigateur. Pour les recevoir après fermeture, importer le fichier .ics dans son calendrier. Les changements effectués ensuite dans la PWA ne modifient pas les événements déjà importés.

## Allure

L’onglet **Allure** calcule la vitesse moyenne, le temps par kilomètre et le temps de passage à partir d’une distance et d’un chrono.

1. Choisir **10 km**, **Semi-marathon** (21 097 m) ou **Marathon** (42 195 m), ou saisir une autre distance en mètres.
2. Saisir le **Chrono** en heures, minutes et secondes. Les champs laissés vides valent zéro. Les secondes acceptent les décimales avec une virgule ou un point.
3. Lire la **Vitesse moyenne** en km/h et l’**Allure** en min/km. Les résultats se mettent à jour pendant la saisie. Toucher **Calculer** pour afficher le temps de passage ou revenir au premier champ à corriger.
4. Modifier la **Distance de passage** pour connaître le temps nécessaire à cette allure sur une portion de la course. La valeur initiale est de 400 m.

Par exemple, pour **10 km en 50 min**, Timer affiche **12,00 km/h** et **5:00 min/km**. À cette allure, un tour de piste de **400 m** prend **2 min**.

Timer conserve la dernière saisie sur l’appareil. La flèche circulaire en haut à gauche efface le calcul et rétablit la distance de passage choisie dans **Réglages → Allure**.

Pour le calcul de l’allure, Timer utilise la vitesse exacte. Pour le temps de passage, il utilise la vitesse affichée, arrondie à deux décimales. Les deux durées sont tronquées à la seconde.

## Identité visuelle

Le [logo de Timer](assets/timer.png) reprend le lion LMC dans un chronomètre. Le dossier `web/` contient les icônes de la PWA, du navigateur et de l’écran d’accueil. Le visuel haute définition reste en dehors du cache hors ligne.

## Architecture

Timer utilise des modules JavaScript natifs et adapte [Feature-Sliced Design](https://fsd.how/docs/get-started/overview/) à la taille de la PWA. Les six onglets s’appuient sur cinq modules. **Minuteurs** et **Modèles** partagent le même éditeur et le même moteur de séance.

| Dossier | Responsabilité | Imports autorisés |
| --- | --- | --- |
| [web/app](web/app/main.js) | Démarrage, navigation, coordination entre onglets et cache hors ligne | `app`, `shared` et les `index.js` des pages |
| [web/pages](web/pages) | État, calculs, affichage et commandes de chaque fonctionnalité | La page elle-même et `shared` |
| [web/shared](web/shared) | Audio, stockage, veille et composants d’interface communs | `shared` |

Par exemple, pour modifier une formule d’allure, intervenir dans [model.js](web/pages/pace/model.js) et [ses tests](tests/pace.test.js). Pour modifier la saisie ou le rendu, ouvrir [index.js](web/pages/pace/index.js). Le stockage commun conserve le préfixe `tp2.` des installations existantes.

### Ajouter un onglet

1. Créer `web/pages/demo/index.js` avec une fonction qui reçoit les services nécessaires. La navigation appelle `open` à l’affichage et transmet les commandes des boutons à `action`.

   ```js
   export function createDemo({ root, nav, notify }) {
     return {
       open() {
         root.innerHTML = `<section class="single"><header>Démo</header>
           <div class="scroll"><button data-do="hello">Tester</button></div>${nav()}</section>`
       },
       action(command) {
         if (command === 'hello') notify('Bonjour')
       },
     }
   }
   ```

2. Dans [main.js](web/app/main.js), importer `createDemo` depuis `../pages/demo/index.js` et ajouter `{ id: 'demo', title: 'Démo', symbol: 'heart', page: createDemo(shared) }` à `tabs`. Réserver les identifiants d’onglets à la navigation. La commande `metro:toggle` montre comment piloter un autre onglet depuis `app`.
3. Si nécessaire, ajouter `leave()` pour suspendre une activité quand on quitte la page et `active()` pour signaler un besoin de maintien de l’écran allumé. Lier les styles propres à la page dans [web/index.html](web/index.html). Le build inclut automatiquement les fichiers de `web/` dans le cache.
4. Pour proposer des préférences, exposer `preferences.summary()` et `preferences.mount(panel)` sur la page, puis la référencer dans `panels` dans [main.js](web/app/main.js). Utiliser `settingsButton(id, titre)` dans son en-tête. Le panneau peut renvoyer une fonction de nettoyage à la fermeture. Voir [l’exemple des minuteurs](web/pages/workouts/preferences.js).
5. Ajouter les tests de calcul dans `tests/*.test.js` et les parcours Chrome dans `tests/*.cjs`. Enregistrer tout nouveau parcours dans [tools/test-browser.js](tools/test-browser.js).

## Développement

Avec Node 24 et Chrome installés, exécuter `npm ci --ignore-scripts` une fois pour installer les outils de développement, puis `npm run check`. Sous PowerShell, utiliser `npm.cmd` si nécessaire.

- `npm run check` vérifie le formatage, exécute les tests, construit la PWA et lance les six parcours Chrome.
- `npm run format` applique Prettier au JavaScript et au CSS.
- `npm test` vérifie les calculs, les données, la navigation et les [règles d’import](tests/architecture.test.js).
- `node tests/pace-browser.cjs https://lucianobrd.github.io/timer/` vérifie le calculateur publié et son cache dans un profil Chrome temporaire. Sans URL, ce test utilise le serveur local.
- `npm run build` recrée `dist/` avec un cache versionné. Les huit premiers caractères de la version sont visibles dans Réglages.
- `npm run test:browser` sert le dernier build sous `/timer/` sur un port local temporaire. Il teste les minuteurs, le métronome, la cohérence, l’allure et les réglages, y compris hors connexion. Les captures restent dans `.local/`.

Le [workflow GitHub Pages](.github/workflows/pages.yml) lance les mêmes contrôles pour les demandes de fusion vers `main`. Il déploie après leur réussite lors d’un envoi vers `main` ou d’un déclenchement manuel.

[Analyse et limites](ANALYSE.md). Les médias et modèles de TimerPlus, Running Metronome et Coherence appartiennent à leurs titulaires. Vérifier les droits de diffusion avant tout partage.

