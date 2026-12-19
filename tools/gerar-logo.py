# Gera os SVG do logo Evermon e o fundo: python tools/gerar-logo.py tools/fonts/Montserrat-ExtraBold.ttf app/lunar/assets
# Depois converta o ícone: rsvg-convert -w 1024 -h 1024 app/lunar/assets/evermon-mark.svg -o build/icon.png
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import sys
FONT=sys.argv[1]; OUT=sys.argv[2]
f=TTFont(FONT); gs=f.getGlyphSet(); cmap=f.getBestCmap(); upm=f['head'].unitsPerEm
def text_path(txt,size,x0,baseline,track=0):
    sc=size/upm; x=x0; d=''
    for ch in txt:
        g=cmap[ord(ch)]; pen=SVGPathPen(gs)
        tp=TransformPen(pen,(sc,0,0,-sc,x,baseline)); gs[g].draw(tp); d+=pen.getCommands()
        x+=gs[g].width*sc+track
    return d,x
# ---- emblem (crescent + 4-point star + orbit), drawn in a 512 box
def emblem(tx=0,ty=0,s=1.0,bg=True,idp='e'):
    star=lambda cx,cy,R,r:'M%g %g L%g %g L%g %g L%g %g L%g %g L%g %g L%g %g L%g %gZ'%(cx,cy-R,cx+r,cy-r,cx+R,cy,cx+r,cy+r,cx,cy+R,cx-r,cy+r,cx-R,cy,cx-r,cy-r)
    g=f'<g transform="translate({tx} {ty}) scale({s})">'
    if bg:
        g+=f'''<rect x="16" y="16" width="480" height="480" rx="116" fill="url(#{idp}bg)"/>
<rect x="17.5" y="17.5" width="477" height="477" rx="114.5" fill="none" stroke="#7fe3ff" stroke-opacity=".28" stroke-width="3"/>
<circle cx="256" cy="256" r="196" fill="url(#{idp}glow)"/>'''
    g+=f'''<ellipse cx="256" cy="262" rx="206" ry="62" fill="none" stroke="#5fd4ff" stroke-opacity=".55" stroke-width="10" transform="rotate(-24 256 262)"/>
<path fill-rule="evenodd" fill="url(#{idp}moon)" d="M256 92a164 164 0 1 0 0 328a164 164 0 1 0 0-328ZM300 70a150 150 0 1 1 0 300a150 150 0 1 1 0-300Z"/>
<path d="{star(302,214,74,15)}" fill="#ffffff"/>
<path d="{star(372,322,30,6)}" fill="#bff2ff"/>
<circle cx="214" cy="150" r="7" fill="#bff2ff"/></g>'''
    return g
def defs(idp):
    return f'''<linearGradient id="{idp}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14325f"/><stop offset="1" stop-color="#070f22"/></linearGradient>
<radialGradient id="{idp}glow" cx=".42" cy=".38" r=".6"><stop offset="0" stop-color="#3fb8ff" stop-opacity=".45"/><stop offset="1" stop-color="#3fb8ff" stop-opacity="0"/></radialGradient>
<linearGradient id="{idp}moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9fbff"/><stop offset=".55" stop-color="#7fe3ff"/><stop offset="1" stop-color="#2a8fe0"/></linearGradient>'''
mark=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>{defs("m")}</defs>{emblem(idp="m")}</svg>\n'
open(OUT+'/evermon-mark.svg','w').write(mark)
# ---- wordmark
d,xend=text_path('EVERMON',190,330,232,track=6)
W=int(xend+20)
word=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} 300"><defs>{defs("w")}
<linearGradient id="wtext" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".62" stop-color="#d6f5ff"/><stop offset="1" stop-color="#6fd6ff"/></linearGradient></defs>
{emblem(14,18,0.52,True,"w")}
<path d="{d}" fill="#04101f" fill-opacity=".55" transform="translate(0 7)"/>
<path d="{d}" fill="url(#wtext)"/>
<rect x="334" y="252" width="{xend-340:.0f}" height="6" rx="3" fill="#5fd4ff" fill-opacity=".75"/>
</svg>
'''
open(OUT+'/evermon-logo.svg','w').write(word)
# ---- fallback sky background
sky='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050b1a"/><stop offset=".6" stop-color="#0d2547"/><stop offset="1" stop-color="#14406e"/></linearGradient>
<radialGradient id="h" cx=".72" cy=".25" r=".5"><stop offset="0" stop-color="#3fb8ff" stop-opacity=".25"/><stop offset="1" stop-color="#3fb8ff" stop-opacity="0"/></radialGradient></defs>
<rect width="1600" height="900" fill="url(#s)"/><rect width="1600" height="900" fill="url(#h)"/>'''
import random; random.seed(7)
for _ in range(140):
    sky+='<circle cx="%d" cy="%d" r="%.1f" fill="#dff6ff" fill-opacity="%.2f"/>'%(random.randint(0,1600),random.randint(0,560),random.uniform(.6,2.1),random.uniform(.25,.9))
sky+='<path d="M0 760 L160 690 L300 735 L470 650 L640 720 L820 640 L1000 715 L1180 655 L1370 730 L1600 670 L1600 900 L0 900Z" fill="#081a33"/><path d="M0 820 L220 770 L420 805 L650 760 L900 815 L1150 770 L1400 810 L1600 780 L1600 900 L0 900Z" fill="#051124"/></svg>\n'
open(OUT+'/evermon-sky.svg','w').write(sky)
