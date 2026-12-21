"""Extract only the six pairs used by MetronomeServices and its end cue."""
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256

apk = Path('.local/metro/base.apk')
if sha256(apk.read_bytes()).hexdigest() != 'ed73c8251bd334b86df44cb9abfa5af99478f9d5d3f92bd68109b2b9a4864db9':
    raise ValueError('Version du métronome différente de 1.5.4 (41)')
pairs = [
    ('mkssb918partc', 'mkssb918parta06'),
    ('start13691revap18reva', 'testchirp03580600revb'),
    ('tick05rev01', 'notificationalert269289partb04'),
    ('hyoshigi0201a', 'hyoshigi0201p18fout'),
    ('tock02a', 'tock02p025'),
    ('blip131856partb', 'blip131856parta'),
]
out = Path('web/sounds')
with ZipFile(apk) as archive:
    for mode, pair in enumerate(pairs, 1):
        for suffix, name in zip('ab', pair):
            (out / f'metro{mode}{suffix}.wav').write_bytes(archive.read(f'assets/{name}.wav'))
    (out / 'metro-end.mp3').write_bytes(archive.read('res/raw/finish.mp3'))

