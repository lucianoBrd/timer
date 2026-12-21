"""Copy Coherence's four media files for local playback."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile

apk = Path('.local/coherence/base.apk')
if sha256(apk.read_bytes()).hexdigest() != '5b81e8603042b5d01157fda6b747b9154d8e8fbeee614e1f0bbc6d689a2eaac3':
    raise ValueError('Version attendue de Coherence : 4.216.1730')
with ZipFile(apk) as archive:
    for source,name in [('background_music','music'), ('bell_1','in'), ('bell_2','out'), ('chimes_1','end')]:
        Path(f'web/sounds/coherence-{name}.mp3').write_bytes(archive.read(f'assets/public/media/{source}.mp3'))

