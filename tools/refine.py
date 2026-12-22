import bpy, json, math
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
PROOF = ROOT / 'proof' / 'glow' / 'blender'
PROOF.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

def box(key, name, center, size, color, bevel=.005, channel=0):
    # Input is Babylon X,Y(up),Z; Blender is X,Y,Z(up).
    x,y,z=center; w,h,l=size
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,z,y))
    obj=bpy.context.object; obj.name=key+'__'+name
    obj.scale=(w,l,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=obj.modifiers.new('Machined edge','BEVEL'); mod.width=bevel; mod.segments=1
        bpy.context.view_layer.objects.active=obj; bpy.ops.object.modifier_apply(modifier=mod.name)
    obj['key']=key; obj['color']=color; obj['channel']=channel
    return obj

# Reusable fittings. Each has an editable origin in the native file. Export a
# small indexed face stream, then instance it inside the existing lot batches.
def build():
    steel,ink,silver,wood=0x6b808a,0x213541,0xbcc8cc,0xb08556
    box('router','plinth',(0,.022,0),(.78,.044,.78),ink,.008)
    box('router','cast housing',(0,.303,0),(.70,.52,.68),0x465762,.024)
    box('router','coping',(0,.576,0),(.76,.047,.73),silver,.008)
    for side in (-1,1):
        box('router','front fascia',(0,.3,.342*side),(.61,.425,.018),ink,.006)
        for j in range(6):
            box('router','rack',(0,.15+j*.057,.357*side),(.55,.036,.016),steel,.003)
            for i in range(3):box('router','optical port',(-.23+i*.045,.15+j*.057,.367*side),(.022,.013,.008),[0x71deda,0xf1b567,0x81cf98][i],0,6)
        for j in range(7):box('router','heat sink',(.355*side,.3,(j-3)*.078),(.021,.41,.027),steel,0)
    for key in ('ingress','egress'):
        box(key,'deck',(0,.035,0),(.70,.05,1),0x556571,.006)
        for side in (-1,1):
            box(key,'guard rail',(side*.324,.118,0),(.022,.02,.98),silver,.003)
            box(key,'shoulder',(side*.289,.062,0),(.011,.003,.99),0xb2c4c3,0)
            for j in range(7):box(key,'stanchion',(side*.324,.086,(j-3)*.154),(.012,.062,.012),steel,0)
            for z in (-.38,.38):box(key,'abutment',(side*.26,-.05,z),(.105,.15,.093),0x495b62,.008)
        for z in (-.33,0,.33):
            sign=1 if key=='ingress' else -1
            for side in (-1,1):
                o=box(key,'chevron',(side*.054,.064,z),(.164,.006,.028),0x68e1ec if sign==1 else 0xffb56a,0,6)
                o.rotation_euler[2]=-side*sign*math.pi/4
    box('fan','curb',(0,.012,0),(.142,.024,.109),ink,.006)
    box('fan','housing',(0,.042,0),(.131,.046,.102),silver,.008)
    box('fan','grille',(0,.066,0),(.103,.004,.084),ink,.001)
    for j in range(6):box('fan','louver',((j-2.5)*.016,.070,0),(.006,.006,.078),steel,0)
    box('door','lintel',(0,.151,.021),(.178,.019,.063),steel,.004)
    for x in (-.077,.077):box('door','jamb',(x,.072,0),(.013,.144,.019),silver,0)
    box('door','step',(0,.009,.029),(.188,.018,.089),0x8e9997,.006)
    box('door','threshold',(0,.023,.017),(.16,.013,.054),0xb9c4c4,.002)
    box('drain','frame',(0,.002,0),(.116,.006,.057),steel,.002)
    for i in range(6):box('drain','slot',((i-2.5)*.017,.005,0),(.009,.002,.042),ink,0)
    for i in (-1,1):box('bench','leg',(i*.069,.025,0),(.013,.05,.05),ink,.002)
    for i in (-1,0,1):box('bench','slat',(0,.053,i*.019),(.20,.009,.016),wood,.002)
    box('bench','back',(0,.08,-.027),(.20,.057,.009),wood,.003)
    for i in range(3):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=((i-1)*.061,.023*(i%2),.026))
        o=bpy.context.object;o.name='weathered stone';o.scale=(.045,.033,.031+i*.006);o.rotation_euler.z=i*.87
        o['key']='stone';o['color']=[0x847f74,0x6b7872,0xa7a492][i];o['channel']=0
    for i in range(5):
        a=i*2.4;bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=(math.sin(a)*.039,math.cos(a)*.039,.042+.015*(i%2)))
        o=bpy.context.object;o.name='leaf cluster';o.scale=(.05,.047,.062);o['key']='hedge';o['color']=[0x476d45,0x738d42,0x385949][i%3];o['channel']=0
    for z in (-.034,.034):box('crate','band',(0,.055,z),(.126,.113,.011),ink,0)
    box('crate','timber',(0,.056,0),(.12,.106,.115),wood,.008)
    for x in (-.06,.06):box('crate','edge',(x,.054,0),(.01,.112,.115),0xd7b078,0)
    for j in (-1,1):box('cottage','trim',(j*.076,.094,.006),(.012,.18,.026),wood,.002)
    box('cottage','porch',(0,.18,.028),(.18,.025,.080),0x795643,.004)
    for i in range(2):box('cottage','step',(0,.009+i*.018,.045-i*.021),(.149,.018,.06),wood,.003)
    for j in (-1,1):box('cottage','shutter',(j*.244,.164,.007),(.028,.092,.017),0x3c615e,.003)
    box('lantern','base',(0,.012,0),(.053,.024,.053),ink,.004)
    box('lantern','frame',(0,.041,0),(.039,.035,.039),0xfdd396,.004,15)
    box('lantern','hood',(0,.065,0),(.057,.014,.057),steel,.003)
    box('car','front grille',(0,.034,.114),(.048,.019,.008),ink,.002)
    for i in (-1,0,1):box('car','slat',(0,.033+i*.005,.119),(.042,.002,.002),silver,0)
    for x in (-.032,.032):box('car','roof rail',(x,.089,-.023),(.004,.004,.071),silver,.001)
    box('car','rear valance',(0,.022,-.103),(.081,.014,.017),ink,.003)
    box('car','license plate',(0,.033,-.116),(.033,.009,.003),silver,0)
    box('drone','camera mount',(0,-.036,.034),(.036,.043,.043),ink,.006)
    box('drone','lens',(0,-.046,.058),(.025,.022,.013),0x5199ad,.005)
    for x in (-.077,.077):
        box('drone','skid',(x,-.052,0),(.009,.009,.15),silver,.002)
        for z in (-.047,.047):box('drone','strut',(x,-.025,z),(.008,.054,.009),ink,0)
    box('airship','keel',(0,.018,-.31),(.013,.235,.122),0x536976,.009)
    box('airship','rudder',(0,.133,-.297),(.013,.039,.081),0xca744c,.004)
    for x in (-.04,.04):box('airship','skid',(x,-.181,.018),(.011,.015,.15),steel,.003)
    for i in range(4):
        key='ship'+str(i);z=[-.326,.055,.063,-.045][i];y=[.265,.238,.378,.225][i]
        for side in (-1,1):
            box(key,'radome cabinet',(side*.046,y+.013,z-.035),(.042,.027,.037),silver,.005)
            box(key,'handrail',(side*.069,y+.022,z),(.004,.005,.095),steel,.001)
            for sign in (-1,1):box(key,'rail support',(side*.069,y+.01,z+sign*.04),(.004,.023,.004),steel,0)
        box(key,'radar aerial',(0,y+.05,z),(.103,.008,.011),silver,.002)
    for j in range(3):
        bpy.ops.mesh.primitive_cone_add(vertices=10,radius1=[.054,.046,.021][j],radius2=[.046,.021,.019][j],depth=[.069,.046,.046][j],location=(0,0,[-.105,-.047,-.001][j]))
        o=bpy.context.object;o.name='channel buoy';o['key']='buoy';o['color']=[0xcf532b,0xebdbaf,0xff6a2a][j];o['channel']=6 if j==2 else 0

def export():
    result={}
    for obj in sorted(bpy.context.scene.objects,key=lambda o:o.name):
        if obj.type!='MESH':continue
        key=obj['key'];out=result.setdefault(key,[])
        mesh=obj.data;mesh.calc_loop_triangles();m=obj.matrix_world;nmat=m.to_3x3().inverted().transposed()
        # Compact flat-shaded faces: 0.01 mm at a unit meter, no redundant UV/color arrays.
        verts=[[round((m@v.co)[i]*100000) for i in (0,2,1)] for v in mesh.vertices]
        tris=[]
        for tri in mesh.loop_triangles:
            normal=(nmat@tri.normal).normalized()
            tris.append([*tri.vertices,*(round(normal[i]*10000) for i in (0,2,1))])
        out.append([int(obj['color']),int(obj['channel']),verts,tris])
    (ROOT/'src'/'refined.json').write_text(json.dumps(result,separators=(',',':')),encoding='utf-8')
    # Arrange families on a contact sheet in Blender, without altering local-space exports.
    for obj in bpy.context.scene.objects:
        i=sorted(result).index(obj['key']);obj.location.x+=1.45*(i%5);obj.location.y+=1.45*(i//5)
        c=int(obj['color']);obj.color=tuple(((c>>s)&255)/255 for s in (16,8,0))+(1,)
    bpy.context.scene.display.shading.color_type='OBJECT'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(PROOF/'harbor-fittings.blend'))
    print('Blender fittings',len(result),'families',sum(len(t) for lst in result.values() for _,_,_,t in lst),'triangles')

build();bpy.context.view_layer.update();export()
