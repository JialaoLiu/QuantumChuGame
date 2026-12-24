import { ShaderChunk as C } from 'three';
// 灯够不着的、背对着灯的地方，亮度本来就是 0：连影子带高光一起跳过，画面一样
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('three 换版本了，灯光那段对不上'); return s.replace(a, b); };
let s = C.lights_fragment_begin; const RE = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', ON = 'if ( directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0 ) {';
for (const get of ['getPointLightInfo( pointLight, geometryPosition, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );']) { const i = s.indexOf(get); if (i < 0) throw new Error('three 换版本了，灯光那段对不上'); s = s.slice(0, i) + swap(swap(s.slice(i), get, get + '\n\t\t' + ON), RE, RE + '\n\t\t}'); }
C.lights_fragment_begin = s;
