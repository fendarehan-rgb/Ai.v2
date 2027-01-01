"""Bake the original Python geometry into compact local models for the browser."""
import gzip
import json
import os
from pathlib import Path
import struct

os.environ["SDL_VIDEODRIVER"] = os.environ["SDL_AUDIODRIVER"] = "dummy"
import numpy as np
import pygame

import lily_bouquet as lily
import love_heart as love

OUT = Path(__file__).resolve().parents[1] / "assets"


def write_model(name, metadata, planes=()):
    # Each plane is component-major to keep neighbouring coordinates compressible.
    header = json.dumps(metadata, separators=(",", ":"), allow_nan=False).encode()
    header += b" " * (-len(header) % 4)
    body = b"".join(plane.T.tobytes() for plane in planes)
    data = struct.pack("<I", len(header)) + header + body
    target = OUT / (name + ".bin")
    target.write_bytes(gzip.compress(data, compresslevel=6, mtime=0))
    print(target.name, target.stat().st_size)


def bouquet():
    # Preserve the original sampling pattern, at a density suited to a phone.
    density = lily.DENSITY
    try:
        lily.DENSITY = 1.35
        scene = lily.Scene(816, 960, 6, 10)
    finally:
        lily.DENSITY = density
    scene.pool.shutdown()
    petals = scene.lilies
    petal_ids = np.arange(petals.petals)
    stamen_ids = np.arange(scene.bouquet - scene.petal_end)
    poses, normals = [], []
    opened = petals.bloom.copy()
    for amount in (0, 0.5, 1):
        petals.bloom = opened * amount
        curves = petals.curves()
        poses.append(np.vstack((petals.petal_positions(petal_ids, curves, np.eye(3)),
                                petals.stamen_positions(stamen_ids, curves, np.eye(3)))))
        normals.append(np.vstack((petals.petal_normals(petal_ids, curves, np.eye(3)),
                                  petals.stamen_normals(stamen_ids, curves, np.eye(3)))))

    fly = scene.butterfly
    x, z = fly.wing.T
    right = np.column_stack((x, np.zeros_like(x), z))
    wings = np.vstack((right, right * [-1, 1, 1], fly.body))
    positions = np.vstack((scene.pos, poses[2], wings))
    directions = np.vstack((scene.nrm, normals[2], np.zeros_like(wings)))
    lily_index = np.concatenate((petals.lily, stamen_ids // len(petals.stamen_pos)))
    font = lily.load_font(10, lily.BOLD)
    glyphs = sorted(set("".join(word for row in lily.TOKENS for word in row)))
    painter = lily.Painter.__new__(lily.Painter)
    painter.cell_w = font.size("0")[0]
    painter.cell_h = round(10 * lily.LINE_HEIGHT)
    painter._build_atlas(font)
    ink = (painter.atlas.transpose(0, 2, 1) & 255).tolist()
    metadata = dict(count=len(positions), fixed=scene.fixed, fly=scene.bouquet,
                    wings=len(right)*2, tokens=lily.TOKENS, chars=glyphs, ink=ink,
                    tilt=lily.CAMERA_TILT, distance=lily.CAMERA_DISTANCE,
                    view=lily.VIEW_WIDTH, center=lily.CENTER_HEIGHT)
    write_model("bouquet", metadata, [
        np.rint(positions * 4096).astype("<i2"),
        *(np.rint(p * 4096).astype("<i2") for p in poses[:2]),
        np.clip(scene.color, 0, 255).astype("u1"), scene.material.astype("u1"),
        np.rint(directions * 127).clip(-127, 127).astype("i1"),
        *(np.rint(n * 127).clip(-127, 127).astype("i1") for n in normals[:2]),
        lily_index.astype("u1")
    ])


def heart():
    painter = love.Painter(love.WIDTH, love.HEIGHT)
    model = painter.heart
    # Rasterize the exact fonts and shaped scripts once. No device fonts needed.
    labels = [painter.sprites.font(group, 48).render(text, True, (255, 172, 225))
              for text, group in love.PHRASES]
    width = max(s.get_width() for s in labels) + 4
    height = max(s.get_height() for s in labels) + 4
    atlas = pygame.Surface((width*4, height*((len(labels)+3)//4)), pygame.SRCALPHA)
    rects = []
    for index, label in enumerate(labels):
        rects.append(list(atlas.blit(label, (index % 4 * width + 2, index // 4 * height + 2))))
    pygame.image.save(atlas, str(OUT / "phrases.png"))
    words = np.column_stack((model.anchor, model.normal, model.size, model.light,
                             model.soft, model.bias, model.phrase))
    write_model("heart", dict(words=words.round(5).tolist(), rects=rects,
                              stars=model.stars.points.round(5).tolist(),
                              distance=love.CAMERA_DISTANCE, width=love.WIDTH))


if __name__ == "__main__":
    pygame.init()
    try:
        pygame.display.set_mode((1, 1), pygame.HIDDEN)
        bouquet()
        heart()
    finally:
        pygame.quit()
