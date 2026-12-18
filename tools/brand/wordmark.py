# Outlines "zeekaboo" from Bricolage Grotesque (variable font, OFL) into SVG path data in a y-down coordinate system,
# plus the inner shapes (counters) of the last two o's, which become the logo's peeking eyes.
# Usage: python3 tools/brand/wordmark.py <BricolageGrotesque[opsz,wdth,wght].ttf>   → tools/brand/wordmark.json
import json, os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.boundsPen import BoundsPen
f = instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 780, 'wdth': 96, 'opsz': 96})
gs = f.getGlyphSet(); cmap = f.getBestCmap(); hmtx = f['hmtx']; asc = f['OS/2'].sTypoAscender
x, track, letters, counters = 0, -22, [], []
for i, ch in enumerate('zeekaboo'):
    g = gs[cmap[ord(ch)]]
    pen = SVGPathPen(None); g.draw(TransformPen(pen, (1, 0, 0, -1, x, asc))); letters.append(pen.getCommands())
    if i >= 6:  # the two o's: find the inner contour
        rec = RecordingPen(); g.draw(TransformPen(rec, (1, 0, 0, -1, x, asc)))
        contours, cur = [], []
        for op, args in rec.value:
            cur.append((op, args))
            if op in ('closePath', 'endPath'): contours.append(cur); cur = []
        def bounds(c):
            bp = BoundsPen(None)
            for op, args in c: getattr(bp, op)(*args)
            return bp.bounds
        inner = min(contours, key=lambda c: bounds(c)[2] - bounds(c)[0])
        sp = SVGPathPen(None)
        for op, args in inner: getattr(sp, op)(*args)
        counters.append({'d': sp.getCommands(), 'bounds': bounds(inner)})
    x += hmtx[cmap[ord(ch)]][0] + track
json.dump({'letters': ' '.join(letters), 'counters': counters, 'width': x - track, 'asc': asc}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wordmark.json'), 'w'))
print('wordmark.json written', x - track)
