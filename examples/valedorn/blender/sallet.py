"""Open breathing louvres, inset lips and punched decoration on the visor."""
from forge import *
from bisect import bisect_right

def perforate(f,profile,visor,iron,brass):
    f.group('Pierced visor and ventilation')
    span=1.1*pi
    start=.45*pi
    bottom=profile[0][0]
    top=profile[-1][0]
    levels=[bottom,1.605,1.634,1.656,1.663,1.667,1.671,1.703,1.721,1.725,1.729,1.743,top]
    widths=[.041,.041,.041,.041,.036,.021,.041,.041,.041,.021,.041,.041,.041]
    holes=[pi+s*(.161+i*.162) for s in (-1,1) for i in range(6)]
    holes.sort()
    def where(a,y,offset=0.):
        k=min(len(profile)-2,max(0,bisect_right(profile,(y,1.))-1))
        y0,rx,rz,z=profile[k]
        y1,x1,z1,b=profile[k+1]
        t=clamp((y-y0)/(y1-y0))
        u=lerp(rx,x1,t)+offset
        v=lerp(rz,z1,t)+offset
        return visor(a,k,V((u*sin(a),y,lerp(z,b,t)+v*cos(a))))
    rows=[]
    for i,y in enumerate(levels):
        # Share the perimeter vertices with the dark inside of each slot.
        angles=arc(start,holes[0]-widths[i],9)
        left=[]
        for j,a in enumerate(holes):
            left.append(len(angles)-1)
            angles.extend([a,a+widths[i]])
            if j+1<len(holes):angles.extend([.5*(a+holes[j+1]),holes[j+1]-widths[i]])
        angles+=arc(holes[-1]+widths[i],start+span,9)[1:]
        rows.append([(f.v(where(a,y),'head'),((a-start)/span,(y-bottom)/(top-bottom)),a) for a in angles])
    for i in range(len(rows)-1):
        for k in range(len(rows[i])-1):
            if 5<=i<9 and (k in left or k-1 in left):continue
            q=[rows[i][k],rows[i][k+1],rows[i+1][k+1],rows[i+1][k]]
            f.face([a[0] for a in q],[a[1] for a in q],IRON,iron)
    for h,a in enumerate(holes):
        k=left[h]
        perimeter=[(i,k) for i in range(5,10)]+[(9,k+1)]+[(i,k+2) for i in range(9,4,-1)]+[(5,k+1)]
        edge=[rows[i][col] for i,col in perimeter]
        inward=[where(rows[i][col][2],levels[i],-.007) for i,col in perimeter]
        inner=[f.v(v,'head',.51) for v in inward]
        for i in range(len(edge)):
            m=(i+1)%len(edge)
            f.face([edge[i][0],edge[m][0],inner[m],inner[i]],[(0,0),(1,0),(1,1),(0,1)],BLACK,0x474038,False)
        f.tube([where(rows[i][col][2],levels[i],.00029) for i,col in perimeter],.00094,STEEL,0xa9a895,'head',4,closed=True)
    f.surface(lambda u,v,i,k:where(pi+(u-.5)*2.31,1.652+.082*v,-.014),
              32,3,MATTE,0x0a090a,'head',ao=.55)
    # A recessed ribbon of fine gold between two rolled lips follows the chin.
    for i,y in enumerate([1.589,1.611]):
        f.tube([where(a,y,.0014) for a in arc(.58*pi,1.42*pi,48)],.00126,GOLD,brass,'head',5)
    for s in [-1,1]:
        for i in range(9):
            a=pi+s*(.137+.134*i)
            pts=[where(a+r*s,1.6+b,.00175) for r,b in [(-.044,0.),(0.,.0079),(.044,.0),(0.,-.0079)]]
            f.tube(pts,.000941,GOLD,brass,'head',4,closed=True,ref=(0,0,1))
        for i in range(7):
            angle=pi+s*(.073+i*.166)
            f.ball(where(angle,1.739,.0012),(.0032,.0032,.0033),GOLD,brass,'head',8,5)
        for q in range(3):
            p=where(pi+s*(1.153+.066*q),1.665+.015*q,.001)
            f.ball(p,(.0051,.0051,.0051),BLACK,0x493726,'head',9,5)
            f.ball(p+V((.002*s,0,-.001)),(.0045,.0045,.0045),GOLD,brass,'head',8,5)
