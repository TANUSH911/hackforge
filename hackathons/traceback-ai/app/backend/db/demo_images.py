"""Draws the demo images with the standard library: a tiny canvas, a 5x7 font and a PNG writer.
Regenerate the committed phone with: python3 db/demo_images.py   (then reseed, because the cache key uses its bytes)
"""
import struct, zlib
from functools import lru_cache
from pathlib import Path

WHITE = (255, 255, 255)
SLATE = (71, 85, 105)

# Each letter is 7 rows of 5 pixels. Only the letters used by "demo image" and the category labels.
FONT = {
    " ": "..... ..... ..... ..... ..... ..... .....",
    "a": "..... ..... .###. ....# .#### #...# .####",
    "b": "#.... #.... #.##. ##..# #...# #...# ####.",
    "c": "..... ..... .###. #.... #.... #...# .###.",
    "d": "....# ....# .##.# #..## #...# #...# .####",
    "e": "..... ..... .###. #...# ##### #.... .###.",
    "g": "..... .#### #...# #...# .#### ....# .###.",
    "h": "#.... #.... #.##. ##..# #...# #...# #...#",
    "i": "..#.. ..... .##.. ..#.. ..#.. ..#.. .###.",
    "j": "...#. ..... ..##. ...#. ...#. #..#. .##..",
    "k": "#.... #.... #..#. #.#.. ##... #.#.. #..#.",
    "l": ".##.. ..#.. ..#.. ..#.. ..#.. ..#.. .###.",
    "m": "..... ..... ##.#. #.#.# #.#.# #...# #...#",
    "n": "..... ..... #.##. ##..# #...# #...# #...#",
    "o": "..... ..... .###. #...# #...# #...# .###.",
    "p": "..... ..... ####. #...# ####. #.... #....",
    "r": "..... ..... #.##. ##..# #.... #.... #....",
    "s": "..... ..... .###. #.... .###. ....# ####.",
    "t": ".#... .#... ###.. .#... .#... .#..# ..##.",
    "u": "..... ..... #...# #...# #...# #..## .##.#",
    "w": "..... ..... #...# #...# #.#.# #.#.# .#.#.",
    "y": "..... ..... #...# #...# .#### ....# .###.",
}

CATEGORY_COLOURS = {
    "phone": (30, 41, 59), "laptop": (71, 85, 105), "earphones": (109, 40, 217), "bottle": (2, 132, 199),
    "wallet": (146, 64, 14), "id_card": (15, 118, 110), "bag": (77, 124, 15), "keys": (161, 98, 7),
    "calculator": (55, 65, 81), "charger": (190, 18, 60), "umbrella": (29, 78, 216), "book": (194, 65, 12),
    "jewellery": (162, 28, 175), "other": (100, 116, 139),
}


class Canvas:
    def __init__(self, width, height, background):
        self.width, self.height = width, height
        self.pixels = bytearray(bytes(background) * (width * height))  # 3 bytes per pixel: red, green, blue

    def rect(self, x0, y0, x1, y1, colour):
        """Fill x0..x1-1, y0..y1-1, clipped to the canvas."""
        x0, x1 = max(x0, 0), min(x1, self.width)
        for y in range(max(y0, 0), min(y1, self.height)):
            start = (y * self.width + x0) * 3
            self.pixels[start:start + (x1 - x0) * 3] = bytes(colour) * (x1 - x0)

    def rounded_rect(self, x0, y0, x1, y1, radius, colour):
        for y in range(y0, y1):
            # How far this row is inside a corner circle; rows in the middle have no inset.
            dy = max(y0 + radius - y, y - (y1 - 1 - radius), 0)
            inset = radius - int((radius ** 2 - dy ** 2) ** 0.5) if dy else 0
            self.rect(x0 + inset, y, x1 - inset, y + 1, colour)

    def line(self, x0, y0, x1, y1, colour, thickness=2):
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(steps + 1):
            x, y = x0 + (x1 - x0) * i // steps, y0 + (y1 - y0) * i // steps
            self.rect(x, y, x + thickness, y + thickness, colour)

    def text(self, y, text, colour, scale):
        """Draw text centred across the canvas, each font pixel `scale` pixels wide."""
        x = (self.width - (len(text) * 6 - 1) * scale) // 2
        for letter in text:
            for row, pixels in enumerate(FONT[letter].split()):
                for column, pixel in enumerate(pixels):
                    if pixel == "#":
                        self.rect(x + column * scale, y + row * scale,
                                  x + (column + 1) * scale, y + (row + 1) * scale, colour)
            x += 6 * scale

    def png(self):
        def chunk(tag, data):
            return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

        row_size = self.width * 3
        # Every PNG row starts with a filter byte; 0 means "no filter".
        raw = b"".join(b"\0" + bytes(self.pixels[y * row_size:(y + 1) * row_size]) for y in range(self.height))
        header = struct.pack(">IIBBBBB", self.width, self.height, 8, 2, 0, 0, 0)  # 8 bits per channel, RGB
        return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


@lru_cache(maxsize=None)
def placeholder(category, label):
    """A category-coloured card. It stands in for a real photo on every seeded record."""
    canvas = Canvas(320, 240, CATEGORY_COLOURS[category])
    canvas.text(90, label.lower(), WHITE, 4)
    canvas.text(205, "demo image", WHITE, 2)
    return canvas.png()


@lru_cache(maxsize=None)
def phone_png(cracked=True):
    """A black phone seen from the front. cracked=True is the found phone; False is Ananya's Vault photo."""
    canvas = Canvas(600, 800, (232, 237, 243))
    canvas.rect(432, 200, 440, 280, (40, 40, 44))                   # power button
    canvas.rect(160, 180, 168, 230, (40, 40, 44))                   # volume up
    canvas.rect(160, 240, 168, 290, (40, 40, 44))                   # volume down
    canvas.rounded_rect(168, 50, 432, 710, 36, (17, 17, 20))        # body
    canvas.rounded_rect(182, 66, 418, 694, 22, (42, 52, 66))        # screen
    canvas.rounded_rect(290, 78, 310, 98, 10, (10, 10, 12))         # front camera
    canvas.rounded_rect(255, 672, 345, 678, 3, (120, 130, 145))     # home bar
    if cracked:
        for x, y in [(330, 690), (300, 610), (345, 560), (250, 505), (190, 470), (415, 650)]:
            mid_x, mid_y = (186 + x) // 2 + 12, (690 + y) // 2 + 10  # a bend makes each crack look less ruled
            canvas.line(186, 690, mid_x, mid_y, WHITE, 3)
            canvas.line(mid_x, mid_y, x, y, (205, 212, 222), 2)
    canvas.text(740, "demo image", SLATE, 4)
    return canvas.png()


if __name__ == "__main__":
    (Path(__file__).parent / "demo" / "phone.png").write_bytes(phone_png())
