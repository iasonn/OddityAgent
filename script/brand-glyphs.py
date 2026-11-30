# Pixel glyphs on OpenCode's grid: 6-unit cells, 4 columns, rows 0 (ascender) .. 6 (descender); x-height rows 1-5.
U, PITCH = 6, 30
G = {
 "o": ("....|####|#..#|#..#|#..#|####|....", "....|....|....|.##.|.##.|....|...."),
 "d": ("...#|####|#..#|#..#|#..#|####|....", "....|....|....|.##.|.##.|....|...."),
 "i": ("..#.|....|.##.|..#.|..#.|####|....", ""),
 "t": (".#..|###.|.#..|.#..|.#..|.###|....", ""),
 "y": ("....|#..#|#..#|#..#|#..#|####|...#", "....|....|....|.##.|.##.|....|...."),
 "a": ("....|####|...#|####|#..#|####|....", "....|....|....|....|.##.|....|...."),
 "g": ("....|####|#..#|#..#|####|...#|####", "....|....|....|.##.|....|....|...."),
 "e": ("....|####|#..#|####|#...|####|....", "....|....|....|....|.###|....|...."),
 "n": ("....|###.|#..#|#..#|#..#|#..#|....", "....|....|....|.##.|.##.|.##.|...."),
}
def cells(spec):
    return {(c, r) for r, row in enumerate(spec.split("|")) for c, ch in enumerate(row) if ch == "#"} if spec else set()
def components(cs):
    left, out = set(cs), []
    while left:
        stack, comp = [left.pop()], set()
        while stack:
            c = stack.pop(); comp.add(c)
            for d in ((1,0),(-1,0),(0,1),(0,-1)):
                n = (c[0]+d[0], c[1]+d[1])
                if n in left: left.remove(n); stack.append(n)
        out.append(comp)
    return sorted(out, key=lambda comp: min(comp))
def path(cs, ox):
    return "".join(trace(comp, ox) for comp in components(cs))
def trace(cs, ox):
    edges = {}
    for (c, r) in cs:
        x, y = c * U + ox, r * U
        for a, b in [((x, y), (x + U, y)), ((x + U, y), (x + U, y + U)), ((x + U, y + U), (x, y + U)), ((x, y + U), (x, y))]:
            if (b, a) in edges: del edges[(b, a)]
            else: edges[(a, b)] = True
    nxt = {}
    for a, b in edges: nxt.setdefault(a, []).append(b)
    assert all(len(v) == 1 for v in nxt.values()), "diagonal touch"
    out, seen = [], set()
    for start in list(nxt):
        if start in seen: continue
        loop, p = [], start
        while p not in seen:
            seen.add(p); loop.append(p); p = nxt[p][0]
        pts = [q for i, q in enumerate(loop) if not ((loop[i-1][0] == q[0] == loop[(i+1) % len(loop)][0]) or (loop[i-1][1] == q[1] == loop[(i+1) % len(loop)][1]))]
        d = f"M{pts[0][0]} {pts[0][1]}"
        for a, b in zip(pts, pts[1:] + pts[:1]):
            d += f"H{b[0]}" if a[1] == b[1] else f"V{b[1]}"
        out.append(d[:d.rfind("H") if d.endswith(f"H{pts[0][0]}") else len(d)] + "Z" if False else d + "Z")
    return "".join(out)
word, strong_from = "oddityagent", 6
letters = []
for i, ch in enumerate(word):
    body, shadow = G[ch]
    ox = i * PITCH
    letters.append({"ch": ch, "cx": ox + 12, "stem": path(cells(body), ox), "weak": path(cells(shadow), ox) if shadow else "", "strong": i >= strong_from})
width = (len(word) - 1) * PITCH + 4 * U
import json; json.dump({"width": width, "letters": letters}, open("brand-glyphs.json", "w"), indent=1)
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 {width+12} 54" width="{(width+12)*3}" style="background:#1b1b1b">'
for l in letters:
    if l["weak"]: svg += f'<path d="{l["weak"]}" fill="#3a3a3a"/>'
    svg += f'<path d="{l["stem"]}" fill="{"#e8e8e8" if l["strong"] else "#9a9a9a"}" fill-rule="nonzero"/>'
open("brand-preview.svg", "w").write(svg + "</svg>")
print(width); print(letters[0]["stem"]); print(letters[1]["stem"])
