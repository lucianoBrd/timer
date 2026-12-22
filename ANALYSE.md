# TimerPlus, Métronome, Cohérence et Allure

## Allure • RunMotion

Les deux scripts du [calculateur public](https://run-motion.com/calcul-vitesse-moyenne-allure/) ont été isolés du reste de la page pour analyse statique avec REA. La commande `analyze-javascript-application` a produit la preuve `ev_2c9e678b92e4404176271c1a7c252b6ef3224101e6daf2aa6b6ae2d55fcdcb0d`.

La ressource est du JavaScript. Ghidra a servi uniquement à repérer des chaînes dans les octets du script avec `tools/PaceMarkers.java`, sans désassemblage. L’empreinte SHA-256 est `69bf1279611ab8789b895f90c113c471ff585c8103fa8eaf08a8f5c914732aaf`. Les décalages hexadécimaux 0x0a et 0x5ad repèrent les deux fonctions et 0x497 le formatage de la vitesse.

Le calcul local a été comparé au script de référence isolé dans Chrome hors connexion sur 168 combinaisons de six distances, sept chronos et quatre passages. Les trois résultats coïncident pour chaque cas. Le test `tests/pace-browser.cjs` vérifie séparément la version déployée sur GitHub Pages et son rechargement hors réseau. Les sources de référence restent dans `.local/`, hors du site.

## Coherence 4.216.1730 (42161730)

Le paquet `com.genux.coherence` a été extrait en lecture seule de la partition ext4 de BlueStacks Pie64. Toutes les entrées ZIP ont passé le contrôle CRC. L’empreinte SHA-256 de base.apk est `5b81e8603042b5d01157fda6b747b9154d8e8fbeee614e1f0bbc6d689a2eaac3`. Celle de classes2.dex est `43160c2013ad5ca4656bef787127df15a82d55ad4572650dd52c7278385a45b7`.

REA/JADX a inspecté le manifeste (preuve `ev_1a223b9694ecd730b2d0f0a439ab894b71cda2b3b0b5db7bd80e4d3f62fe7903`) et inventorié les classes du paquet (preuve `ev_2393e933f431cc823b02dfd881a87d5f36c217942350cffa4786cfde54bc362f`). Ghidra confirme que MainActivity hérite de BridgeActivity de Capacitor. Le script `tools/RunningEvidence.java`, avec le second argument `coherence`, a repéré MainActivity.onCreate (500dc3a4) et les méthodes NativeAudio.loop (501c8cfc), play (501c923c) et stop (501ca0b4). Les rapports restent dans `.local/coherence/`.

La logique des exercices se trouve dans les modules JavaScript embarqués sous `assets/public/assets/`. Le module exercises définit les couples inspiration/expiration ci-dessous. Home et media-settings donnent les bornes des sélecteurs. Index indique les valeurs initiales. Sunrise pilote le soleil, les sons et les messages. Le script `tools/coherence_assets.py` extrait uniquement les quatre MP3 nécessaires.

| Exercice | Inspiration | Expiration |
| --- | --- | --- |
| Cohérence cardiaque | 5 s | 5 s |
| Flux énergisant | 6 s | 4 s |
| Sommeil profond | 4 s | 6 s |
| Calme clair | 5 s | 7 s |
| Équilibre intérieur | 4 s | 4 s |
| Les petits | 3 s | 3 s |

La PWA utilise une scène SVG originale. Le journal estime les respirations avec les deux durées mémorisées pour chaque séance. Les raccourcis de durée, la pause au changement d’onglet et les exports CSV et calendrier sont des adaptations web. Les tests Chrome couvrent la consultation hors ligne, l’alternance des phases, une reprise proche de l’échéance, le journal et les quatre pistes. Aucun profil personnel n’a été importé. Les alarmes Android, les services natifs en arrière-plan, les données communautaires, les dons et la télémétrie ne sont pas reproduits. Aucun essai sur téléphone physique ni comparaison acoustique en direct.

## Running Metronome 1.5.4 (41)

Le paquet `com.sports.training.cadence.marathon.runningmetronome` a été lu directement dans la partition ext4 de BlueStacks Pie64. Les archives ont passé le contrôle CRC. L’empreinte SHA-256 de base.apk est `ed73c8251bd334b86df44cb9abfa5af99478f9d5d3f92bd68109b2b9a4864db9`. Celle de classes3.dex est `36ec8349ceba60ee59a8be3f765c2b5d89df179bbdaad91e1afff072a6a490c8`.

REA/JADX a inventorié les classes et décompilé les sélecteurs, les préférences et la préécoute. Les résultats locaux sont dans `.local/metro/`.

| Méthode | Observation | Preuve REA |
| --- | --- | --- |
| MetronomeFragment.initialiseSLNumberPicker | 66 positions circulaires de 70 à 200 par 2 | `ev_5cc6775cfe74ee550c2540dfb18c5eddfb186d26f9626178f1331725b5e8c8bb` |
| MetronomeFragment.getSharedPreference | 180 pas/min, simple, son 1, gain désactivé | `ev_7de1848267b4c39479901252db38580bd3bf641203f7693ccaa033667b0e2787` |
| SettingsFragment.setUpNumberPickerTimer | 0 à 2 heures, 0 à 59 minutes | `ev_67845b23d5dab57011c8082b0435eac89ea7dce3483f959eff70bc3949b0a614` |
| SettingsFragment.settings_AudioTrackWAV | 5 cycles de préécoute à 100 cycles/min | `ev_0a91d4652e12a53fc6f603dc60ba7a63ed1045745fb151542d49030943713e0e` |

Ghidra 12.1.4 a analysé classes3.dex avec `tools/RunningEvidence.java`. L’export local est `.local/metro/ghidra.txt`. MetronomeServices.AudioTrackMetronome (502d26cc) divise la cadence par deux. AudioGenerator.getWAVDoubleSilenceByte (502ce2b0) répartit le silence entre les deux frappes. Le constructeur du service (502d256c) associe les six paires de WAV. customTimer (502d2b44) contrôle le temps écoulé et le signal final. Le script `tools/metronome_assets.py` extrait ces douze sons et finish.mp3.

La PWA utilise les durées des WAV décodés par Web Audio et une boucle calée sur l’horloge audio. Le test Chrome hors ligne rend 36 frappes des six paires, vérifie la fin d’objectif en reprenant à 59,35 s sur une minute, la persistance et les commandes pendant Tabata. Le rendu acoustique n’a pas été comparé sur téléphone. Les commandes multimédias dépendent du navigateur. Les services Android d’arrière-plan, la publicité et les notifications natives ne sont pas intégrés.

## TimerPlus 2.0.8

Le lecteur `tools/read_bluestacks.py` accède en lecture seule au disque Data.vhdx, partition ext4. Il utilise dissect.hypervisor et dissect.extfs. Seul le paquet com.vgfit.timerplus est ciblé. Lecture par blocs de 4096 octets et vérification CRC de toutes les entrées des deux archives utilisées. Aucun besoin d’activer ADB ou de lire la base personnelle.

| Fichier | SHA-256 |
| --- | --- |
| base.apk | d4df708a50f6d4b45108844f48abd3a6afba797ad39d5f99733c01f69f798f62 |
| split_config.x86_64.apk | 10b11a2039b0e8a33f87a68069c2bd7cfa77ac712032f29355f4422d62e9eb02 |
| libapp.so | 852ccbdfd17e41af74f0dea8aeb7d7405c51bf8af72e0160ea7c1c18c3d8a696 |

## Observations

REA avec JADX 0.7.1 identifie com.vgfit.timerplus, version 2.0.8, code 57. La commande `rea inspect-android-package .local/base.apk --format json` a produit la preuve `ev_1202cb262da268610dd8e0b18f8ac55bf57652efd51836e2fc0c10df5d9baa23`.

La commande `rea identify-flutter-build .local/split_config.x86_64.apk --format json` confirme Flutter x86_64 et le snapshot Dart `78da37fed6bf1489361a312568249f3f`. Preuve `ev_f4c487f98422fde3952292966bd659f6bab9a2aea93d50faf8cc5b59c735d6bd`.

Ghidra 12.1.4 a importé libapp.so. Le script headless `tools/FlutterTimer.java` a recherché les chaînes dans la mémoire chargée. Exemples relevés dans .rodata également conservés dans `.local/ghidra.txt`.

| Adresse | Champ |
| --- | --- |
| 00154bfe | restBetweenCycles |
| 00142e96 | cooldown |
| 0019363e | soundScheme |
| 0013b2f4 | stopwatch |
| 001362c3 | intervals |
| 00148e7b | templates.json |

Ces chaînes confirment la présence des champs. Elles ne suffisent pas à établir les transitions du code Dart. La reconstruction utilise les valeurs explicites de `assets/flutter_assets/assets/templates/templates.json` et les démonstrations onboarding_templates et onboarding_builder du paquet. Le script `tools/assets.py` convertit les 33 modèles, traduit les noms et extrait les polices, l’icône et les WAV. La grande icône est une mise à l’échelle de l’icône Android 192 px. Les outils tiers déjà installés localement ont servi uniquement à l’analyse et aux tests.

## Contrôles et périmètre

Les durées affichées dans la démonstration concordent pour HIIT débutant et avancé, corps entier, cardio et abdos, haut et bas du corps, et les trois repos de musculation. Haut du corps affiche 15 min 30 dans la liste et démarre avec 15 min 40 en incluant la préparation. Le moteur joue chaque intervalle explicite, y compris le repos final d’un round répété. Les repos entre cycles interviennent uniquement entre deux cycles. Le test de chaque modèle compare la chronologie à un calcul indépendant des durées.

Le test Chrome contrôle les critères d’installation, la navigation, la pause, la reprise après rechargement hors réseau, le décodage des 20 sons, la création et la fin d’une séance courte, le chronomètre et l’édition de blocs. Les dimensions testées incluent 390 × 844, 568 × 320, 320 × 568 et 1250 × 800.

L’analyse est statique. Aucun relevé en direct de l’application Android, transfert des données personnelles, test sur téléphone physique ou contrôle auditif. L’interface française est adaptée aux navigateurs avec une vue à deux colonnes sur ordinateur. Les achats, les services de compte et les intégrations de montres ne sont pas inclus.

