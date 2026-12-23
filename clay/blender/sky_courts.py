"""Build the seven sky courts with Blender 4.3+. Run from clay/:
blender -b -t 4 --factory-startup --python-exit-code 1 -P blender/sky_courts.py
Units are metres. +Z in each court points to the incoming bridge.
"""
import bpy
import bmesh
import json
from math import sin, cos, pi, atan2
from pathlib import Path
from mathutils import Vector
from functools import lru_cache

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'models'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = 'The Astronomer’s Gardens'
bpy.context.preferences.filepaths.save_version = 0
W, I, G, B, P, T, M, L, R, D, A = (
    'dbd4c4','eee9de','b49568','60747a','ba9880','587371','839384',
    '9b9995','9e6651','454b50','d4c4b0')
themes = [(P,R),(M,T),(A,T),(T,B),(L,B),(P,T),(P,T)]
names = ['Wind Quay','Rain Orangery','Caravanserai','Moon Library',
         'Meridian','Tide Clock','Sun Court']
positions = [(0,27),(-24,14),(-24,-14),(0,-28),(24,-14),(24,14),(0,0)]
routes = []
tau = 2*pi
sides = (-1,1)

@lru_cache(None)
def rgba(c):
    return tuple(int(c[j:j+2],16)/255 for j in (0,2,4))+(1,)

# Each reusable part has a single vertex-painted material. Repeated parts
# share their mesh datablock in the .blend and accessor data in the GLB.
verts, faces, paint = [], [], []
def shape(col, points, polygons):
    offset = len(verts)
    verts.extend((x,-z,y) for x,y,z in points)
    faces.extend(tuple(offset+i for i in poly) for poly in polygons)
    paint.extend([col]*len(points))

def loft(c,rows,closed=True):
    n=len(rows[0])
    panels=[]
    for j in range(len(rows)-1):
        for i in range(n if closed else n-1):
            u,v=j*n+i,j*n+(i+1)%n
            panels.append((u,v,v+n,u+n))
    if closed:
        panels += [tuple(reversed(range(n))),tuple(range((len(rows)-1)*n,len(rows)*n))]
    shape(c,[v for row in rows for v in row],panels)

def box(c,x,y,z,w,h,d,angle=0):
    a,b=cos(angle),sin(angle)
    loft(c,[[(x+u*a+v*b,Y,z-u*b+v*a) for u,v in
             ((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2))]
            for Y in (y-h/2,y+h/2)])

def lathe(c,x,y,z,profile,n=12):
    loft(c,[[(x+r*sin(tau*j/n),y+h,z+r*cos(tau*j/n)) for j in range(n)]
            for h,r in profile])

def bead(c,x,y,z,r):
    lathe(c,x,y,z,[(-r,.025*r),(-.37*r,.91*r),(.37*r,.91*r),(r,.025*r)],7)

def arc(c,x,y,z,r,thick,d,half=False):
    n=18 if half else 36
    rows=[]
    for j in range(n+1):
        a=pi*j/18
        rows.append([(x+v*cos(a),y+v*sin(a),z+dz) for v,dz in
                     [(r,-d/2),(r,d/2),(r+thick,d/2),(r+thick,-d/2)]])
    loft(c,rows)

def arch(col,x,y,z,w,h,d,r):
    # True opening, including the curved soffit and raised archivolt.
    spring=y+h-r-.37
    for s in sides:
        xx=x+s*(w/2+r)/2
        box(col,xx,(spring+y)/2,z,w/2-r,spring-y,d)
        box(W,xx,spring,z,w/2-r+.12,.14,d+.17)
        box(G,xx,spring-.11,z,w/2-r+.07,.06,d+.1)
    rows=[]
    for j in range(21):
        a=pi*j/20
        rows.append([(x+r*cos(a),Y,z+dz) for Y,dz in
                    [(spring+r*sin(a),-d/2),(spring+r*sin(a),d/2),
                     (y+h,d/2),(y+h,-d/2)]])
    loft(col,rows)
    for s in sides:
        box(col,x+s*(w/2+r)/2,(y+h+spring)/2,z,w/2-r,y+h-spring,d)
        arc(W,x,spring,z+s*d/2,r,.13,.13,True)
        box(G,x,y+h-.21,z+s*d/2,.18,.38,.16)
    box(W,x,y+h,z,w+.1,.15,d+.18)

def window(x,y,z,w,h,c=D):
    box(c,x,y+h*.5,z,w,h,.055)
    arc(c,x,y+h,z,.004,w*.5,.055,True)
    box(G,x,y,z,w+.16,.09,.14)

def tree(x,y,z,h,col=T):
    lathe('97616b',x,y,z,[(0,.085),(.33*h,.065)],6)
    lathe(col,x,y,z,[(h*f,h*r) for f,r in [(.16,.04),(.27,.142),(.49,.14),(.85,.06),(1,.003)]],8)

def lantern(x,y,z):
    lathe(G,x,y,z,[(0,.17),(.16,.13),(.29,.095)],8)
    bead('ebd5a2',x,y+.43,z,.16)

def roof(x,y,z,r,c,style):
    lathe(W,x,y,z,[(-.23,r),(-.08,r*1.12),(0,r*1.12)],16)
    profile = [[(0,1.12),(.14,1.12),(.45,1.02),(.76,.81),(.97,.48),(1.11,.14)],
               [(0,1.15),(.17,1.15),(.34,.96),(1.95,.06)],
               [(0,1.04),(.55,1.12),(.93,.91),(1.36,.33),(1.7,.055)]][style]
    lathe(c,x,y,z,[(h*r,v*r) for h,v in profile],16)
    top=y+profile[-1][0]*r
    lathe(G,x,top,z,[(-.1,.16),(.06,.165),(.5,.035)])
    bead(G,x,top+.52,z,.145)

def prefab(builder):
    @lru_cache(None)
    def build(*args):
        assert not verts
        builder(*args)
        mesh=bpy.data.meshes.new(builder.__name__)
        mesh.from_pydata(verts,[],faces)
        mesh.update()
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        attr=mesh.color_attributes.new(name='Stone',type='BYTE_COLOR',domain='POINT')
        for item,c in zip(attr.data,paint):
            item.color_srgb=rgba(c)
        mesh.color_attributes.active_color=attr
        verts.clear()
        faces.clear()
        paint.clear()
        return mesh
    return build

def put(mesh,x,y,z,angle=0):
    obj=bpy.data.objects.new(mesh.name,mesh)
    collection.objects.link(obj)
    obj.parent=parent
    obj.location=(x,-z,y)
    obj.rotation_euler.z=angle
    return obj

def solid(x,z,w,d,top,kind='wall'):
    routes[-1].append([round(a,4) for a in (x,z,w,d,top)]+[kind])

@prefab
def stair(dy,run,n):
    for j in range(n):
        h=dy*(j+1)/n
        z=-(j+.5)*run/n
        box(A,0,h/2-.35,z,2.05,h+.7,run/n)
        box(I,0,h-.043,z,2.12,.086,run/n+.012)
        for s in sides:
            box(G,s*.91,h+.008,z,.064,.02,run/n)
    for s in sides:
        lantern(.955*s,dy/n,-.2)
        lantern(.955*s,dy,-run+.2)

def flight(x,z,y,dy,run,n,direction=-1):
    put(stair(dy,run,n),x,y,z,0 if direction==-1 else pi)
    for j in range(n):
        solid(x,z+direction*(j+.5)*run/n,2.05,run/n,y+dy*(j+1)/n,'stair')

@prefab
def terrace(w,d,c):
    box(c,0,-.56,0,w-.18,.81,d-.18)
    box(G,0,-.28,0,w+.06,.1,d+.06)
    box(W,0,-.115,0,w,.23,d)
    for s in sides:
        box(G,0,.009,s*(d/2-.18),w-.3,.018,.045)
        box(G,s*(w/2-.18),.009,0,.045,.018,d-.3)
    for i in range(8):
        a=pi*i/4
        box(G,.48*sin(a),.016,.48*cos(a),.144,.019,.144,a+pi/4)

def deck(x,z,y,w,d,c,kind='deck'):
    put(terrace(w,d,c),x,y,z)
    solid(x,z,w,d,y,kind)

@prefab
def foundation(c):
    box(c,0,-2.9,0,2.78,4,2.78)
    box(W,0,-4.82,0,2.93,.26,2.93)
    lathe(c,0,-4.95,0,[(-3,.14),(0,1.93)],4)
    for k in (-1,1):
        window(k*.46,-4.12,1.394,.24,1.96,B)

@prefab
def pavilion(c,cap,style):
    box(c,0,2.02,0,2.58,4.04,2.58)
    for s in sides:
        for k in (-1,0,1):
            window(k*.69,1.23,s*1.302,.35,1.46)
            box(G,k*.69,1.95,s*1.341,.045,1.44,.04)
        for k in sides:
            box(W,s*1.24,2.1,k*1.24,.19,4.1,.19)
            box(D,s*1.302,2,k*.51,.05,1.6,.29)
    for h in [.34,3.44,4]:
        box(W,0,h,0,2.91,.22,2.91)
        box(G,0,h+.13,0,2.77,.068,2.77)
    for k in range(8):
        a=k*pi/4
        lathe(I,1.12*sin(a),4,1.12*cos(a),[(0,.14),(1.66,.14)],8)
    bead('ebd5a2',0,4.84,0,.48)
    roof(0,5.88,0,1.54,cap,style)

def tower(x,z,y,c,cap,style):
    put(foundation(c),x,y,z)
    put(pavilion(c,cap,style),x,y,z)
    solid(x,z,2.62,2.62,y+6.6)

@prefab
def orchard():
    for x,z,h,col in [(-.53,.27,2.45,T),(.13,-.42,3.6,M),(.63,.48,1.69,T)]:
        tree(x,0,z,h,col)
    for j in range(10):
        a=tau*j/10
        bead(M if j%2 else '6c8274',.86*cos(a),.23,.91*sin(a),.36)
        bead(P if j%2 else W,.86*cos(a),.53,.91*sin(a),.128)

@prefab
def colonnade(c,w,h,r):
    arch(c,0,0,0,w,h,.85,r)

@prefab
def balustrade(length):
    n=round(length/.6)
    box(W,0,.52,0,length,.11,.17)
    box(G,0,.59,0,length,.042,.17)
    for j in range(n+1):
        x=(j/n-.5)*length
        box(I,x,.28,0,.11,.56,.11)
    for s in sides:
        box(W,s*length/2,.36,0,.24,.72,.24)


@prefab
def cascade():
    # Fluted turquoise weir with a hanging sheet of water.
    for j in range(7):
        depth=6.45+cos(j*4)*.46
        box(['84a49e','b4ccbe','869ea1'][j%3],(j-3)*.235,-depth/2,.04*cos(j),.236,depth,.23)
        box('c0d2ca',(j-3)*.235,-1.1-.52*cos(j),.155,.024,1+.66*cos(j),.019)
    for s in sides:
        box(W,s*.95,-.26,0,.23,.55,.46)
        lantern(s*.95,0,0)

@prefab
def dial():
    for r,c,w in [(1.34,G,.105),(1.14,I,.044),(.54,G,.043)]:
        arc(c,0,0,0,r,w,.14)
    for j in range(12):
        a=tau*j/12
        bead(G,1.22*cos(a),1.22*sin(a),0,.125 if j%3==0 else .064)
    bead('ebd5a2',0,0,0,.39)

@prefab
def spire(c):
    lathe(W,0,0,0,[(-3,.28),(0,.7),(3.85,.64),(4,.85),(4.2,.85)],8)
    for j in range(4):
        a=pi*j/2
        box(c,.63*sin(a),2,.63*cos(a),.32,2.6,.09,a)
    roof(0,4.34,0,.79,c,1)

@prefab
def spiral(c):
    # Cantilevered lantern stair; an architectural miniature, off the route.
    lathe(c,0,0,0,[(-4,.42),(0,.94),(6,.94)],16)
    for j in range(36):
        a=j*pi/14
        box(I,1.37*sin(a),.163*j,1.37*cos(a),.438,.178,1.13,a)
        if j%4==0:
            lantern(1.85*sin(a),.163*j+.09,1.85*cos(a))
    roof(0,6,0,1.05,c,2)

@prefab
def mosaic():
    for side in sides:
        lathe(A,side*4,.01,6,[(0,1.03),(.14,1.03),(.22,.94)],16)
        lathe(G,side*4,.01,6,[(.11,1.045),(.15,1.045)],16)
@prefab
def bridge_piers():
    for s in sides:
        arch(A,0,-4.8,s*1.07,9.8,4.12,.32,3.26)
        for x in sides:
            box(G,x*4.16,-2.92,s*1.07,.17,3.92,.42)
    for j in range(3):
        box(G,-2.9+j*2.9,-.022,0,.36,.045,.36,pi/4)

def sun_court():
    put(mosaic(),0,0,0)
    # The north bridge continues underneath the high crossing.
    for s in sides:
        flight(s*3.75,-6.05,0,4,5.85,18)
        deck(s*5.16,-13.4,4,5.92,3,P)
        put(foundation(P),s*3.85,4,-13.4)
        put(foundation(A),s*6.68,4,-13.4)
        put(balustrade(5.3),s*5.16,4,-14.68)
        flight(s*6.72,-11.9,4,2.4,3.18,10,1)
        deck(s*6.72,-7.62,6.4,2.48,2.2,T)
        put(balustrade(2),s*6.72,6.4,-6.71)
        for j in range(2):
            put(colonnade(A,3.3,6.5,1.16),s*6.72,-1,-8.2+j*3.3*-1,pi/2)
        tower(s*9.21,-11.45,3.35+s*1.3,A if s<0 else P,T if s<0 else B,1 if s<0 else 0)
        put(orchard(),s*8.81,3.35,-8.36)
        put(foundation(L),s*8.81,3.35,-8.36)
        put(cascade(),s*8.81,3.35,-6.96)
        # Leave the central sky open.
    # The two high belvederes used to be dead ends: both upper flights arrived
    # at separate side decks above the north bridge. A lightweight cross bridge
    # at the same height joins their inner ends into one looping sky walk, so
    # visitors can return to the ground on the opposite side instead of
    # retracing both stair flights. Keep the overpass kind so the original
    # north bridge and the lower Sun Court crossing remain walkable underneath.
    deck(0,-7.62,6.4,13.44,2.48,P,'overpass')
    for rail_z in (-8.68,-6.56):
        put(balustrade(11.2),0,6.4,rail_z)
    deck(0,-13.4,4,4.4,3,P,'overpass')
    put(colonnade(P,5.84,4.08,2.27),0,-.98,-12.83)
    put(colonnade(P,5.84,4.08,2.27),0,-.98,-14.1)
    put(colonnade(A,5.7,5,2.14),0,4,-14.43)
    for s in sides:
        solid(2.5*s,-14.43,.72,.85,9)
    put(dial(),0,7.35,-14.43)
    put(spiral(P),-10.28,3.1,-15.24)

@prefab
def summit_floor(c):
    # A square plinth erodes into a many-sided suspended pendant.
    box(W,0,-.16,0,5.72,.32,5.72)
    box(G,0,-.37,0,5.6,.12,5.6)
    box(c,0,-.82,0,5.46,.79,5.46)
    lathe(c,0,-1.2,0,[(-3.5,.14),(-2,.76),(-.55,2.4),(0,2.69)],8)
    lathe(G,0,-1.2,0,[(-2.24,.68),(-2.1,.79)],8)
    for j in range(32):
        a=tau*j/32
        box(G,2.28*sin(a),.01,2.28*cos(a),.39,.017,.066,a)
        if j%4==0:
            box(c,1.82*sin(a),.013,1.82*cos(a),.38,.025,.38,pi/4)
    lathe(c,0,0,0,[(0,1.38),(.052,1.38)],32)
    lathe(I,0,0,0,[(.05,1.23),(.07,1.23)],32)
    for j in range(8):
        a=tau*j/8
        box(G,.65*sin(a),.08,.65*cos(a),.17,.019,.66,a)

@prefab
def cupola(c):
    for k in sides:
        for j in sides:
            x,z=k*2.33,j*2.33
            lathe(I,x,0,z,[(0,.29),(.24,.29),(.32,.17),(3.65,.15),(3.74,.3),(4,.3)],10)
    box(W,0,4,0,5.44,.28,5.44)
    box(G,0,4.18,0,5.28,.11,5.28)
    roof(0,4.44,0,2.14,c,0)

def summit(i,c,cap):
    flight(0,-13.36,6,2.4,4.32,12)
    deck_z=-20.54
    put(summit_floor(c),0,8.4,deck_z)
    solid(0,deck_z,5.72,5.72,8.4,'summit')
    for k in sides:
        put(balustrade(4.28),2.73*k,8.4,deck_z,pi/2)
    if i in (0,2,5):
        put(cupola(cap),0,8.4,deck_z)
        for k in sides:
            for j in sides:
                solid(k*2.33,deck_z+j*2.33,.39,.39,12.18)
    else:
        for k in sides:
            put(orchard(),k*2.06,8.4,deck_z-1.84)
            solid(k*2.06,deck_z-1.84,1.45,1.45,10.52)
        put(colonnade(c,3.24,4.07,1.22),0,8.4,deck_z-2.45)
        for k in sides:
            solid(k*1.42,deck_z-2.45,.4,.85,12.5)
        put(dial(),0,10.48,deck_z-2.45)
    put(balustrade(4.1),0,8.4,deck_z-2.72)

def gallery(i):
    c,cap=themes[i]
    s=1 if i%2==0 else -1
    put(bridge_piers(),0,0,12.7,pi/2)
    for side in sides:
        x=6.72*side
        flight(x,3.24,0,3.6,6.54,18)
        deck(x,-4.8,3.6,3,3,c)
        put(foundation(c),x,3.6,-4.8)
        flight(x,-6.3,3.6,2.4,4.32,12)
        put(foundation(A),x,4.5,-8.06)
        deck(x,-12.12,6,3,3,c)
        put(foundation(c),x,6,-12.12)
        put(balustrade(2.45),x,6,-13.4)
        put(balustrade(2.45),x+side*1.29,6,-12.1,pi/2)
        put(balustrade(2.4),x+side*1.28,3.6,-4.8,pi/2)
        # Garden balconies below the viaduct.
        put(foundation(L),side*4,2.12,-9.51)
        put(orchard(),side*4,2.12,-9.51)
        if i in (1,5): put(cascade(),side*4,2.12,-8.08)
    deck(0,-12.12,6,10.44,2.48,c)
    for j in (-1,0,1):
        put(colonnade(c,3.48,7.04,1.31),j*3.48,-2,-11.89)
    for k in sides:
        put(balustrade(3.57),k*3.15,6,-13.21)
    summit(i,c,cap)
    put(balustrade(7.7),0,6,-11.03)
    # The central silhouette and the balance of the two wings vary by district.
    if i==0:
        tower(9.51,-7.5,4.1,P,B,1)
        put(spiral(T),-9.92,2.4,-6.48)
        for j in range(3):
            put(spire(R),-9.2+j*2,6-j*1.24,-14.62)
        put(cascade(),9.51,4.1,-6.07)
    elif i==1:
        for k in sides:
            for j in range(3):
                put(foundation(M),k*9.47,2+j*1.63,-4.3-j*2.91)
                put(orchard(),k*9.47,2+j*1.63,-4.3-j*2.91)
            put(cascade(),k*9.47,2,-2.88)
            put(cascade(),k*9.47,5.26,-8.68)
        tower(-6.48,-15.22,5.4,M,P,2)
        put(spiral(M),5.54,4,-15.77)
    elif i==2:
        for j in range(3):
            tower(9.61,-5.2-j*3.18,1+j*1.56,A if j%2 else P,T,j)
        tower(-9.55,-9.6,4,P,R,2)
        put(spiral(G),-9.72,1,-5.6)
    elif i==3:
        for k in sides:
            for j in range(4):
                put(spire(T if j%2 else L),k*(9.19+j*.42),1+j*1.71,-3.6-j*2.51)
            tower(k*5.15,-15.45,6,L,T,1)
        put(dial(),-4.92,9,-14)
    elif i==4:
        for k in sides:
            put(spiral(L),k*9.82,2.9,-6.7)
        tower(6.8,-15.46,6,L,B,0)
        put(dial(),6.8,10.47,-13.88)
        put(foundation(L),-9.2,3,-11.1)
        for j in range(2):
            put(colonnade(L,3.1,4,1.1),-9.2,3+j*4,-11.1)
        put(dial(),-9.2,12.12,-11.1)
    else:
        for k in sides:
            tower(k*9.63,-8.44,3.9+k*1.12,W,R,1)
            put(cascade(),k*9.63,3.9+k*1.12,-6.99)
            put(spire(T),k*9.63,1.21,-5.38)
        put(dial(),-9.63,4.98,-7.04)
    # Elevated belvedere above the rear walk, with a passable central arch.
    ax=s*(2.85 if i in (2,3,4) else 4.08)
    put(colonnade(W,3.6,3.94,1.29),ax,6,-13.025)
    for k in sides:
        solid(ax+k*1.55,-13.025,.51,.85,9.94)
        if i==1:
            put(orchard(),ax+k*1.32,9.98,-13.025)
    if i==4:
        put(dial(),ax,10.78,-13.025)

for i,(x,z) in enumerate(positions):
    collection=bpy.data.collections.new(names[i])
    scene.collection.children.link(collection)
    parent=bpy.data.objects.new('Court'+str(i),None)
    collection.objects.link(parent)
    parent.location=(x,-z,0)
    parent.rotation_euler.z=atan2(-x,-z) if i<6 else 0
    routes.append([])
    if i==6:
        sun_court()
    else:
        gallery(i)

# A reference camera for viewing the assembled kit separately in Blender.
cam=bpy.data.cameras.new('Axonometric')
obj=bpy.data.objects.new('Study',cam)
scene.collection.objects.link(obj)
obj.location=(49,-88,71)
obj.rotation_euler=(Vector((0,0,2))-obj.location).to_track_quat('-Z','Y').to_euler()
scene.camera=obj
cam.type='ORTHO'
cam.ortho_scale=108
scene.render.engine='BLENDER_WORKBENCH'
scene.display.shading.color_type='VERTEX'
scene.display.shading.show_cavity=True
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.region_3d.view_distance=87
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'SkyCourts.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'sky-courts.glb'),export_materials='NONE',
    export_vertex_color='ACTIVE',export_active_vertex_color_when_no_material=True,
    export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False)
(OUT/'courts.json').write_text(json.dumps(routes,separators=(',',':'))+'\n')
