from pathlib import Path
import sys

APPROVED = {
    'src/camera/CameraProvider.tsx',
}

offenders = []

for path in Path('src').rglob('*.[tj]s*'):

    path_str = str(path)

    if path_str in APPROVED:
        continue

    try:
        txt = path.read_text()
    except:
        continue

    count = txt.count('getUserMedia(')

    if count > 0:
        offenders.append((count, path_str))

if offenders:

    print('\n❌ CAMERA CENTRALIZATION CHECK FAILED\n')

    for count, path in offenders:
        print(f'{count:3}  {path}')

    sys.exit(1)

print('\n✅ CAMERA CENTRALIZATION CHECK PASSED')
