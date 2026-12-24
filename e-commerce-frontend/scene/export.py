"""Turns the renders into the files the store uses. Needs `pip install opencv-python-headless pillow`.

python export.py <folder of `render.py house`> <folder of `render.py products`>
"""
import glob, json, os, sys
import cv2
from PIL import Image

FROM, PRODUCTS, WEB = sys.argv[1], sys.argv[2], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
image = cv2.imread(os.path.join(FROM, 'map.png'))[:, :, 2]                         # each product's number is in the red channel
high, wide = image.shape
room = {}
for i, name in enumerate(open(os.path.join(FROM, 'map.txt')).read().split(), 1):
    mask = cv2.inRange(image, i * 5 - 1, i * 5 + 1)
    # Two pixels wider than the object, so its soft edge comes along.
    mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    contours, _ = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    path = ''
    for c in contours:
        if cv2.contourArea(c) < 12:
            continue
        points = cv2.approxPolyDP(c, 0.9, True)[:, 0]
        path += 'M' + 'L'.join(f'{x / wide:.4f} {y / high:.4f}'.replace('0.', '.') for x, y in points) + 'Z'
    x, y, w, h = cv2.boundingRect(mask)
    box = [round(v, 4) for v in (x / wide, y / high, (x + w) / wide, (y + h) / high)]
    if name in room:                                                               # the second speaker belongs to the first
        a = room[name]['box']
        room[name] = {'path': room[name]['path'] + path, 'box': [min(a[0], box[0]), min(a[1], box[1]), max(a[2], box[2]), max(a[3], box[3])]}
    else:
        room[name] = {'path': path, 'box': box}
objects = [{'picture': name, **room[name]} for name in sorted(room, key=lambda n: room[n]['box'][0])]
json.dump(objects, open(os.path.join(WEB, 'src/lib/room.json'), 'w'), separators=(',', ':'))
os.makedirs(os.path.join(WEB, 'public/room'), exist_ok=True)
for name, quality in (('own', 62), ('painted', 55)):
    Image.open(os.path.join(FROM, name + '.png')).convert('RGB').save(os.path.join(WEB, f'public/room/{name}.avif'), quality=quality, speed=2)
os.makedirs(os.path.join(WEB, 'public/models'), exist_ok=True)
for file in glob.glob(os.path.join(PRODUCTS, '*.png')):
    name = os.path.basename(file)[:-4]
    Image.open(file).resize((720, 720), Image.LANCZOS).save(os.path.join(WEB, f'public/models/{name}.avif'), quality=60, speed=3)
