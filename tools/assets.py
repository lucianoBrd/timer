"""Convert only the workout data and media needed by the local PWA."""
from pathlib import Path
import json
from zipfile import ZipFile

target = Path("web")
apk = ZipFile(".local/base.apk")
root = "assets/flutter_assets/assets/"
for name in ["BebasNeuePro-Bold", "Inter-Regular", "Inter-SemiBold"]:
    (target / (name+".ttf")).write_bytes(apk.read(root+"fonts/"+name+".ttf"))
(target/"icon.png").write_bytes(apk.read("res/mipmap-xxxhdpi-v4/ic_launcher.png"))
sounds = []
(target/"sounds").mkdir(exist_ok=True)
for path in apk.namelist():
    if path.startswith(root+"sounds/") and "silence" not in path:
        name = Path(path).stem
        key = name[0].lower()+name[1:]
        (target/"sounds"/(key+".wav")).write_bytes(apk.read(path))
        sounds.append(key)

categories = json.loads(apk.read(root+"templates/templates.json"))["categories"]
groups = "HIIT & cardio|Musculation|À la maison|CrossFit|Boxe & arts martiaux|Endurance|Yoga & mobilité|Récupération".split("|")
titles = """Tabata|Intervalles|HIIT débutant|HIIT avancé|Corps entier|Cardio & abdos|Repos court|Repos standard|Repos long|Haut du corps|Bas du corps|Circuit maison|Sans matériel|Routine du matin|EMOM 20|AMRAP 20|Fight Gone Bad|Rounds|Boxe anglaise|MMA|Sac de frappe|Shadow boxing|Chronomètre|Fractionné|Préparation 5 km|Course en pyramide|Étirements|Méditation|Yoga du matin|Mobilité complète|Retour au calme|Rouleau de massage|Étirements doux""".split("|")
labels = """Effort|Repos|Jumping jacks|Pompes|Squats au poids du corps|Mountain climbers|Montées de genoux|Abdos bicyclette|Burpees|Planche|Tirage haltères|Développé épaules|Squats|Fentes en marchant|Pont fessier|Chaise|Air squats|Fentes arrière|Étirement debout|Durée|Wall ball|Soulevé sumo et tirage haut|Sauts sur box|Push press|Rameur|Combat|Direct gauche-droite|Crochets|Uppercuts|Enchaînements puissants|Jeu de jambes|Défense|Combinaisons|Style libre|Sprint|Marche|Footing léger|Course rapide|Trot de récupération|Course|Maintien|Transition|Salutation au soleil|Guerrier I|Guerrier II|Chien tête en bas|Posture de l’enfant|Ischio-jambiers|Fléchisseurs de hanche|Pectoraux|Épaules|Dos|Mollets|Quadriceps|Fessiers|Haut du dos|Nuque""".split("|")
workouts = []
keys = {}
for category, group in zip(categories,groups,strict=True):
    for t in category["templates"]:
        t["group"] = "Essentiels" if t["id"].startswith("essentials.") else group
        t["title"] = titles[len(workouts)]
        del t["nameKey"], t["descriptionKey"]
        blocks = []
        for item in t.pop("items"):
            steps = []
            for step in item.get("intervals",[item]):
                key = step.pop("nameKey")
                step["name"] = keys.setdefault(key,labels[len(keys)] if len(keys)<len(labels) else "")
                step.pop("type",None)
                steps.append(step)
            blocks.append(dict(repeat=item.get("repeats",1),steps=steps))
        t["blocks"] = blocks
        workouts.append(t)
assert len(workouts)==len(titles) and len(labels)==len(keys)
(target/"catalog.json").write_text(json.dumps(dict(sounds=sounds,workouts=workouts),ensure_ascii=False,indent=2),encoding="utf-8")

