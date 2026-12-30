"""Zeichnet img/knopf-gold.svg (9-Slice für border-image) und img/schnee.svg."""
import os
O = os.path.join(os.path.dirname(__file__), "..", "img")
def svg(name, g, W, H):
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" shape-rendering="crispEdges">']
    for y in range(H):
        x = 0
        while x < W:
            c = g.get((x,y)); x0 = x
            while x < W and g.get((x,y)) == c: x += 1
            if c: out.append(f'<path fill="{c}" d="M{x0} {y}h{x-x0}v1h-{x-x0}z"/>')
    open(os.path.join(O, name), "w").write("".join(out)+"</svg>\n")
W, H = 50, 30
LIGHT, MID, BASE, DARK, K = "#ffe966", "#ffcf3a", "#ffb30b", "#aa7006", "#000"
bottom = lambda x: 13 if x < 8 else 18 if x < 15 else 23
face = {(x,y) for x in range(1, W-1) for y in range(1, bottom(x)+1)}
g = {}
for x, y in face:
    d = next(d for d in range(1, 30) if any((x+a,y+b) not in face for a in range(-d,d+1) for b in range(-d,d+1)))
    g[x,y] = LIGHT if d <= 2 else MID if d <= 4 else BASE
for x0, y0 in ((18,8),(30,8),(12,14),(24,14),(36,14)):          # Karo
    for x in range(x0, x0+6):
        for y in range(y0, y0+6):
            if g.get((x,y)) == BASE: g[x,y] = MID
for x, y in ((3,3),(4,3)): g[x,y] = MID                         # Glanz
for x, y in ((5,3),(6,3),(7,3),(8,3),(5,4),(6,4),(7,4),(8,4),(7,6),(8,6),(7,7),(8,7)): g[x,y] = LIGHT
for x, y in ((9,6),(6,6),(7,8),(8,8)): g[x,y] = MID
for x in range(1, W-1):
    for i, c in enumerate((BASE, DARK, DARK, K, K, K)):
        g.setdefault((x, bottom(x)+1+i), c)
for x, y in list(g):
    for q in ((x-1,y),(x+1,y),(x,y-1)):
        if 0 <= q[0] < W and 0 <= q[1] < H: g.setdefault(q, K)
g = {k:v for k,v in g.items() if k[1] < H}
svg("knopf-gold.svg", g, W, H)
hs = [5,6,6,7,8,8,6,5,5,4,4,5,7,7,9,9,8,6,6,5,4,4,3,4,5,5,7,8,7,7,5,4,4,5,6,6,8,7,5,5]
s = {}
for x, h in enumerate(hs):
    for y in range(h): s[x,y] = "#fff" if y < h-1 else "#b0d0f2"
svg("schnee.svg", s, len(hs), 10)
