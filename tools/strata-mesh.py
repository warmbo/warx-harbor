"""Run from Harbor root via Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/strata-mesh.py"""
import bpy, json, struct, base64, hashlib, math
from pathlib import Path
from mathutils import Vector
out=Path('proof/strata').resolve(); raw=out/'raw'
inputs=json.loads(Path('tools/strata-sources.json').read_bytes())['inputs']
for name,spec in inputs.items():
    p=raw/name
    assert raw in p.resolve().parents and hashlib.sha256(p.read_bytes()).hexdigest()==spec['sha256']
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
models={}
def pack(data):return base64.b64encode(data).decode('ascii')
for j,(key,src,hi,low) in enumerate([('stone','boulder_01',5360,610),('stump','tree_stump_01',5050,700),('crate','wooden_crate_01',3800,690),('barrel','barrel_03',1460,240),('hydrant','fire_hydrant',5760,955)]):
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(raw/(src+'.gltf')),merge_vertices=True)
    objects=sorted((o for o in bpy.context.scene.objects if o not in before and o.type=='MESH'),key=lambda o:o.name)
    bpy.ops.object.select_all(action='DESELECT')
    selected=[]
    for o in objects:
        if key=='hydrant' and not o.name.endswith('_aged'):
            bpy.data.objects.remove(o,do_unlink=True);continue
        selected.append(o);o.select_set(True)
    assert selected
    bpy.context.view_layer.objects.active=selected[0]
    if len(selected)>1: bpy.ops.object.join()
    obj=selected[0];obj.name=src
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    data=obj.data;data.calc_loop_triangles();total=len(data.loop_triangles)
    if key=='stone':
        # Split normals in the exchange file leave thousands of disconnected islands.
        import bmesh
        bm=bmesh.new();bm.from_mesh(data)
        print('stone input',len(bm.verts),len(bm.faces))
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=0.00002)
        for face in bm.faces:face.smooth=True
        print('stone welded',len(bm.verts),len(bm.faces))
        bm.to_mesh(data);bm.free();data.update()
        if data.has_custom_normals:bpy.ops.mesh.customdata_custom_splitnormals_clear()
    lo=[min(p.co[k] for p in data.vertices) for k in range(3)]
    dims=[max(p.co[k] for p in data.vertices)-lo[k] for k in range(3)]
    pivot=Vector((lo[0]+dims[0]/2,lo[1]+dims[1]/2,lo[2]))
    for p in data.vertices:p.co-=pivot
    data.update();obj.location.x=(j-2)*2.25
    print('Bounds',src,dims,'triangles',total)
    # Z up → left-handed Y up by swapping axes. Preserve per-corner normals and UV seams.
    divisor=max(dims);obj['source']='https://polyhaven.com/a/'+src;obj['license']='CC0';obj['sourceTriangles']=total
    mod=obj.modifiers.new('Harbor · distance detail','DECIMATE');mod.use_collapse_triangulate=True
    models[key]=[]
    for target in [low,hi]:
        mod.ratio=min(target/total,1.0)
        graph=bpy.context.evaluated_depsgraph_get();graph.update()
        ev=obj.evaluated_get(graph);m=ev.to_mesh();m.calc_loop_triangles()
        uv=m.uv_layers.active.data; normals=m.corner_normals
        seen={};verts=bytearray();idx=bytearray();uvmin=10;uvmax=-10
        for tri in m.loop_triangles:
            ids=[]
            for li in tri.loops:
                p=m.vertices[m.loops[li].vertex_index].co/divisor
                n=normals[li].vector.normalized();u,v=uv[li].uv
                if n.length<.5:n=tri.normal.normalized()
                uvmin=min(uvmin,u,v);uvmax=max(uvmax,u,v)
                if n.length<.5:break
                blob=struct.pack('<6h2H',*[round(max(-1,min(1,val))*32767) for val in (p.x,p.z,p.y,n.x,n.z,n.y)],*[round(max(0,min(1,val))*65535)for val in (u,v)])
                if blob not in seen:seen[blob]=len(seen);verts.extend(blob)
                ids.append(seen[blob])
            if len(set(ids))==3:idx.extend(struct.pack('<3H',*ids))
        print('Export',key,len(seen),len(idx)//6,uvmin,uvmax)
        models[key].insert(0,dict(v=pack(verts),i=pack(idx),tris=len(idx)//6))
        ev.to_mesh_clear()
    obj['farRatio']=low/total
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.outliner.orphans_purge(do_recursive=True)
bpy.ops.file.pack_all()
assert all(i.packed_file for i in bpy.data.images if i.users and i.source=='FILE')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Harbor-Detail.blend'),compress=True)
(out/'mesh.json').write_text(json.dumps(models,separators=(',',':')))
