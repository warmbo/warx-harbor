import { Batch } from './mesh.mjs';

const dirs = [[1,0],[0,1],[-1,0],[0,-1]];
const natural = new Set(['field','bush','orchard','pond','pine','meadow','woods','bloom','trail']);
const protectedModels = new Set(['port','bay','ingress','egress','router']);
const hash = (x,z,d) => (Math.imul(x+741,73856093) ^ Math.imul(z+917,19349663) ^ Math.imul(d+1,83492791)) >>> 0;

// Descriptors identify the land tile and outward unit normal, in board/world coordinates.
export function coast(board, theme='harbor') {
  const batch = new Batch(8831);
  batch.edges = [];
  const cells = new Map(board.tiles.map(t => [`${t.x},${t.y}`,t]));
  const protectedTiles = board.tiles.filter(t => protectedModels.has(t.model));
  const tiles = [...board.tiles].sort((a,b)=>a.x-b.x || a.y-b.y);
  for (const tile of tiles) {
    if (tile.model === 'water' || protectedModels.has(tile.model)) continue;
    const street=tile.model==='road'||tile.model==='trail';
    for (let d=0;d<4;d++) {
      const [dx,dz] = dirs[d], next = cells.get(`${tile.x+dx},${tile.y+dz}`);
      if (next && next.model !== 'water' || street && !next) continue;
      // Leave access and the water immediately around berths and bridge spans clear.
      if (protectedTiles.some(p => {
        const x=tile.x+dx-p.x,z=tile.y+dz-p.y;
        if(p.model==='port'||p.model==='bay'){
          const [u,v]=dirs[(1-(p.turn||0)+4)%4];return x===u && z===v;
        }
        return Math.abs(x)+Math.abs(z)<=1;
      })) continue;
      const kind = natural.has(tile.model) || (theme === 'meadow' && tile.model !== 'plaza' && tile.model !== 'road') ? 'rock' : 'wall';
      const e = {x:tile.x, y:tile.y, dx, dz, kind};
      batch.edges.push(e);
      const seed = hash(tile.x,tile.y,d);
      // Coordinates: along the edge, then outward from its .5 boundary.
      const point = (s,o,y) => [tile.x + dx*(.5+o) - dz*s,y,tile.y + dz*(.5+o) + dx*s];
      const face = (s0,s1,o0,o1,y0,y1,col,k,normal) => {
        const a=point(s0,o0,y0), b=point(s1,o0,y0), c=point(s1,o1,y1), d=point(s0,o1,y1);
        if (normal[1]) batch.face(b,a,d,c,normal,col,k,s1-s0,Math.hypot(o1-o0,y1-y0));
        else batch.face(a,b,c,d,normal,col,k,s1-s0,Math.hypot(o1-o0,y1-y0));
      };
      const n=[dx,0,dz], top=[0,1,0];
      if (kind === 'rock') {
        const rock=theme==='meadow'?0x777f70:0x59656a;
        // Four angular facets with a common crest and a varied, irregular toe.
        const offsets=[.045,.09+((seed>>>3)&7)*.006,.055+((seed>>>7)&7)*.008,.075+((seed>>>11)&7)*.006,.04];
        for(let i=0;i<4;i++) {
          const a=-.5+i*.25,b=a+.25, oa=offsets[i],ob=offsets[i+1];
          batch.face(point(b,-.006,-.009),point(a,-.006,-.009),point(a,oa,-.29),point(b,ob,-.29),[dx,.35,dz],rock,22,.25,.32);
          batch.face(point(b,ob,-.29),point(a,oa,-.29),point(a,oa*.8,-.44),point(b,ob*.8,-.44),n,0x505b57,22,.25,.15);
        }
        face(-.32,.26,.09,.14,-.425,-.425,0x8b8975,13,top);
        // Partially submerged split granite. Asymmetric shoulders sit at the waterline.
        for(let j=0;j<7;j++){
          const center=(j-3)*.134,rad=.062+batch.rand()*.038,reach=.056+batch.rand()*.029;
          const crown=-.011-batch.rand()*.086,skew=(batch.rand()-.5)*.033;
          const ring=(i,f,y)=>{const a=i*Math.PI/3;return point(center+Math.sin(a)*rad*f+skew*(1-f),reach+Math.cos(a)*.082*f,y)};
          for(let i=0;i<6;i++){
            const a=(i+.5)*Math.PI/3,cos=Math.cos(a),sin=Math.sin(a);
            const u=ring(i,1,-.158),v=ring(i+1,1,-.158),w=ring(i+1,.58,crown),q=ring(i,.58,crown);
            const normal=[dx*cos-dz*sin,.48,dz*cos+dx*sin];
            batch.face(u,v,w,q,normal,rock,22);
            const peak=point(center+skew,reach,crown+.004);
            batch.face(q,w,peak,peak,top,rock,22);
          }
        }
      } else {
        const wall=theme==='meadow'?0x888a79:0x66737a;
        face(-.5,.5,.006,.006,-.44,-.012,wall,8,n);
        face(-.5,.5,.008,.008,-.15,-.09,0x9d9c86,0,n); // salt line across water level
        face(-.5,.5,.006,.105,-.44,-.44,0x555e5c,0,top); // toe
        face(-.5,.5,.105,.105,-.44,-.36,0x555e5c,0,n);
        face(-.5,.5,-.005,.075,-.009,-.009,0x9b9c90,0,top); // capstone
        // Short coping blocks and fenders break up the exposed straight runs.
        for(let j=0;j<6;j++){
          const lo=j/6-.499,hi=(j+1)/6-.501;
          face(lo,hi,.016,.078,-.0065,-.0065,j%3?wall:0x858782,0,top);
          face(lo,hi,.078,.078,-.047,-.0065,j%2?0x777875:0x797d7a,0,n);
          if(j%3===0){const [x,y,z]=point(lo+.072,.067,-.242);batch.slab(x,y,z,dx?.047:.063,.214,dz?.047:.063,0x303639);}
        }
        // A recessed dark scupper reads clearly without extruding into the route.
        if(seed%3===0) face(-.055,.055,.009,.009,-.085,-.04,0x303c3c,0,n);
        if(seed%4===0) {
          const p=point(.34,.12,-.42);
          batch.slab(p[0],p[1],p[2],.035,.29,.035,0x594d40,0);
        }
      }
    }
  }
  return batch;
}
