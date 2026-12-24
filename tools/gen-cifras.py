"""Saca de Archivo los trazos de 0-9 y "+" para el numero gigante de /portfolio.

    pip install fonttools
    python tools/gen-cifras.py Archivo[wdth,wght].ttf      (Google Fonts, ofl/archivo)

Deja portfolio/cifras.js. Solo hay que correrlo si se quiere cambiar el trazo:
la cantidad de proyectos la compone portfolio/escenas.js sola.
"""
import sys, json, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen, RecordingPen

out = {}
for nombre, wdth, wght in (('ancha', 104, 720), ('alta', 62, 760)):
    f = instancer.instantiateVariableFont(TTFont(sys.argv[1]), {'wdth': wdth, 'wght': wght})
    gs, cm = f.getGlyphSet(), f.getBestCmap()
    b0 = BoundsPen(gs); gs[cm[ord('0')]].draw(b0); alto = b0.bounds[3]
    d = {}
    for ch in '0123456789+':
        g = gs[cm[ord(ch)]]
        b = BoundsPen(gs); g.draw(b); x0 = b.bounds[0]
        r = DecomposingRecordingPen(gs); g.draw(r)
        conts, cur = [], []
        for op in r.value:
            cur.append(op)
            if op[0] in ('closePath', 'endPath'): conts.append(cur); cur = []
        ps = []
        for c in conts:
            rp = RecordingPen(); rp.value = c; t = (1, 0, 0, -1, -x0, alto)
            sp = SVGPathPen(gs, lambda v: str(round(v, 1))); rp.replay(TransformPen(sp, t))
            bp = BoundsPen(None); rp.replay(TransformPen(bp, t)); ps.append((sp.getCommands(), bp.bounds))
        d[ch] = {'w': round(b.bounds[2] - x0), 'd': ' '.join(p[0] for p in ps)}
        if ch == '0':   # el agujero: por ahi se entra
            h = min(ps, key=lambda p: p[1][2] - p[1][0])
            d[ch]['hoyo'] = h[0]; d[ch]['caja'] = [round(v) for v in h[1]]
    out[nombre] = {'h': round(alto - b0.bounds[1]), 'g': d}
p = pathlib.Path(__file__).resolve().parent.parent / 'portfolio' / 'cifras.js'
p.write_text('/* Trazos de Archivo: lo genera tools/gen-cifras.py, no se edita a mano */\nconst CIFRAS = ' + json.dumps(out, separators=(',', ':')) + ';\n', encoding='utf-8')
print(p, p.stat().st_size)
