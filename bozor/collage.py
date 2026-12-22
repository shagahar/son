"""Режет коллаж из канала на отдельные кадры по белым разделительным линиям."""
import numpy as np


def _cut(a, axis):
    """Самая ровная белая линия поперёк картинки: (начало, конец) или None."""
    size = a.shape[axis]
    white = ((a.min(axis=2) > 222).mean(axis=1 - axis)) > .93
    best, i = None, 0
    while i < size:
        if white[i]:
            j = i
            while j < size and white[j]:
                j += 1
            # линия тонкая и не у края: широкое белое поле это просто светлое фото
            if j - i <= max(14, size * .03) and i > size * .16 and j < size * .84 and (best is None or j - i > best[1] - best[0]):
                best = (i, j)
            i = j
        i += 1
    return best


def split(im, depth=0):
    """PIL-картинка -> список кадров в порядке чтения."""
    a = np.asarray(im.convert("RGB")).astype(int)
    if depth < 4 and min(a.shape[:2]) > 120:
        for axis in (0, 1):
            if c := _cut(a, axis):
                w, h = im.size
                boxes = [(0, 0, w, c[0]), (0, c[1], w, h)] if axis == 0 else [(0, 0, c[0], h), (c[1], 0, w, h)]
                return [p for b in boxes for p in split(im.crop(b), depth + 1)]
    return [im]
