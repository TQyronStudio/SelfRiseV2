"""Builds the hovering crystal demo into one self-contained page that opens in any browser.

  python3 scripts/crystal-float/build.py out.html [dark.png light.png]

dark.png / light.png: screenshots of Home (440 x 956 pt) shown around the card; without them the page has a plain background.
Needs numpy, and Pillow when screenshots are given.
"""
import base64, io, json, os, sys

sys.dont_write_bytecode = True  # no __pycache__ in the project
import shapes

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '..', '..', 'assets', 'fonts')
SHADERS = ('crystal.vert', 'crystal.frag', 'quad.vert', 'down.frag', 'up.frag', 'compose.frag')


def read(name):
    with open(os.path.join(HERE, name), encoding='utf8') as f:
        return f.read()


def data_url(raw, mime):
    return f'data:{mime};base64,' + base64.b64encode(raw).decode()


def font_css():
    css = ''
    for family, name in (('F5', 'Figtree-Medium'), ('F6', 'Figtree-SemiBold'), ('S6', 'Fraunces-SemiBold'), ('S6i', 'Fraunces-SemiBoldItalic')):
        with open(os.path.join(FONTS, name + '.ttf'), 'rb') as f:
            css += f"@font-face{{font-family:{family};src:url({data_url(f.read(), 'font/ttf')})}}"
    return css


def picture(path):
    from PIL import Image
    out = io.BytesIO()
    Image.open(path).convert('RGB').resize((880, 1912), Image.LANCZOS).save(out, 'JPEG', quality=88)
    return data_url(out.getvalue(), 'image/jpeg')


def main():
    if len(sys.argv) not in (2, 4):
        sys.exit(__doc__)
    pictures = {'dark': picture(sys.argv[2]), 'light': picture(sys.argv[3])} if len(sys.argv) == 4 else {'dark': '', 'light': ''}
    engine = read('engine.js').replace('/*STYLES*/', read('styles.js'))
    page = (read('page.html')
            .replace('/*FONTS*/', font_css())
            .replace('/*SRC*/', json.dumps({n.replace('.', '_'): read(n) for n in SHADERS}))
            .replace('/*GEO*/', json.dumps(shapes.build(), separators=(',', ':')))
            .replace('/*BG*/', json.dumps(pictures))
            .replace('/*ENGINE*/', engine))
    with open(sys.argv[1], 'w', encoding='utf8') as f:
        f.write(page)
    print(sys.argv[1], len(page) // 1024, 'KB')


if __name__ == '__main__':
    main()
