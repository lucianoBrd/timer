"""Read the installed APKs from a stopped Pie64 instance with Dissect."""
from pathlib import Path
from dissect.hypervisor.disk.vhdx import VHDX
from dissect.extfs import ExtFS
from dissect.util.stream import RangeStream
import hashlib, zipfile, io

target=Path('.local')
target.mkdir(exist_ok=True)
with open(r'C:\ProgramData\BlueStacks_nxt\Engine\Pie64\Data.vhdx','rb') as disk:
    v=VHDX(disk)
    mbr=v.read(512)
    assert mbr[450]==0x83 and mbr[510:]==bytes.fromhex('55aa')
    offset=int.from_bytes(mbr[454:458],'little')*512
    fs=ExtFS(RangeStream(v,offset,v.size-offset))
    app,=[x for x in fs.get('/app').listdir() if x.startswith('com.vgfit.timerplus-')]
    for name in ['base.apk','split_config.x86_64.apk']:
        f=fs.get('/app/'+app+'/'+name).open()
        data=b''.join(iter(lambda:f.read(4096),b''))
        z=zipfile.ZipFile(io.BytesIO(data))
        if z.testzip() is not None:
            raise ValueError('CRC invalide')
        print(name,hashlib.sha256(data).hexdigest())
        (target/name).write_bytes(data)
        if name!='base.apk':
            (target/'libapp.so').write_bytes(z.read('lib/x86_64/libapp.so'))

