"""Extract flat stock meshes from Kenney Food Kit and Furniture Kit 2.0 (CC0)."""
import struct, json, zipfile,sys,pathlib
stock={}
for pack,items in [('food',['soda-bottle','carton','loaf','soda-can']),('furniture',['plantSmall1'])]:
    z=zipfile.ZipFile(pathlib.Path(sys.argv[1])/(pack+'.zip'))
    for name in items:
        blob=z.read(next(f for f in z.namelist() if f.endswith('/'+name+'.glb')))
        end=20+struct.unpack_from('<I',blob,12)[0]
        doc=json.loads(blob[20:end])
        def attr(i):
            a=doc['accessors'][i]
            v=doc['bufferViews'][a['bufferView']]
            fmt='<'+{5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']]*{'VEC3':3,'SCALAR':1}[a['type']]
            base=end+8+v.get('byteOffset',0)+a.get('byteOffset',0)
            return [struct.unpack_from(fmt,blob,base+k*v.get('byteStride',struct.calcsize(fmt))) for k in range(a['count'])]
        tri=[]
        for primitive in doc['meshes'][0]['primitives']:
            pts=attr(primitive['attributes']['POSITION'])
            tri.extend(pts[i] for i, in attr(primitive['indices']))
        bounds=[(min(d),max(d)-min(d)) for d in zip(*tri)]
        print(name,bounds)
        stock[name]=[round((v-lo)/span-(0 if j==1 else .5),5) for p in tri for j,(v,(lo,span)) in enumerate(zip(p,bounds))]
open('stock.json','w').write(json.dumps(stock,separators=(',',':')))
