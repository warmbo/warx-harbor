// Local cargo-quay fittings: the three existing boxes span x ±.165,
// y .04–.136 and are centered at z -.24, -.11 and .02. No new hulls.
export function moorings(B, D) {
  const steel = 0x48535a, rust = 0x88513a, rope = 0xb3a078;
  // Low-profile cleats on the west apron, clear of the crane feet and +x props.
  for (const z of [-.28, .02]) {
    B.slab(-.338, .0355, z, .052, .009, .042, steel, 0);
    B.slab(-.338, .0445, z, .016, .017, .014, steel, 0);
    B.beam([-.359,.064,z],[-.317,.064,z],.006,steel,0);
    // Short slack mooring rope remains on the apron, not across the berth.
    B.beam([-.337,.067,z],[-.355,.053,z+.026],.0035,rope,15);
    B.beam([-.355,.053,z+.026],[-.366,.043,z+.052],.0035,rope,15);
  }
  for (let j=0; j<3; j++) {
    const z = -.24 + .13*j;
    const color = [0xe08a68,0xead8a2,0x65a1a6][j];
    // Narrow raised corrugations on the exposed long sides, slightly proud.
    for (const side of [-1,1]) for (let i=0;i<12;i++) {
      const x = -.148 + i*.027;
      D.slab(x,.046,z+side*.0595,.0035,.084,.003,color,8);
    }
    // Door end is the -x face, kept entirely on the existing container.
    for (const dz of [-.041,.041])
      D.slab(-.1675,.046,z+dz,.004,.084,.004,steel,23);
    D.slab(-.1675,.046,z,.004,.084,.0025,steel,23);
    for (const dz of [-.027,.027]) {
      D.slab(-.171,.052,z+dz,.003,.072,.0025,steel,23);
      D.slab(-.173,.083,z+dz,.004,.004,.013,steel,0);
    }
    // Stripe and irregular repair patches float clear of corrugation surfaces.
    D.slab(-.102,.099,z-.062,.060,.006,.002,0xe1c98b,15);
    D.slab(.092,.055,z-.062,.023,.012,.002,rust,23);
    D.slab(.065,.115,z+.062,.031,.009,.002,rust,23);
  }
  // Hanging interlocked open links, alternate planes. Each is a real open
  // four-sided loop, not a solid strip, hanging beside the existing hoist.
  for (let i=0;i<10;i++) {
    const y=.392-i*.018, x=.039, z=.292;
    const horizontal=i%2 ? [0,0,.007] : [.007,0,0];
    const p=(s,dy)=>[x+horizontal[0]*s,y+dy,z+horizontal[2]*s];
    const corners=[p(-1,.010),p(1,.010),p(1,-.010),p(-1,-.010)];
    for(let n=0;n<4;n++) D.beam(corners[n],corners[(n+1)%4],.0015,rust,23);
  }
  // A small retaining plate and bolt heads at each cleat.
  for (const z of [-.28,.02]) for (const dz of [-.014,.014])
    D.tube(-.338,.045,z+dz,.0025,.003,steel,0,.0025,5);
}
