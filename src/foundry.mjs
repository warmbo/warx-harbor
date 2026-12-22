// Local port depot. The solid backing wall closes the shell; the front brick
// piers project 16.5 mm past the glazing to form actual window reveals.
// Y dimensions follow h; the supplied roof cap and entry are external.
export function foundry(B, D, h) {
  const brick = 0x4b403b, iron = 0x292c2b, frame = 0x373935;
  const glass = 0x587076, rust = 0x78503c, paint = 0xc1ae84;
  const front = .3145, back = .298;
  const slab = (batch, x, y, z, w, H, depth, color, k = 0) =>
    batch.slab(x, y, z, w, H, depth, color, k);
  // Main continuous masonry backing. The entry added by the caller sits in
  // front of this backing, as in the original depot recipe.
  slab(B, 0, 0, -.00825, .798, h, .6125, brick, 20);
  const skin = (x, y, w, H, color = brick, k = 20) =>
    slab(B, x, y, (front + back) / 2, w, H, front - back, color, k);
  // Four recessed bays, separated by full-depth masonry piers.
  const bays = [[-.345,-.218],[-.198,-.108],[.108,.198],[.218,.345]];
  const y0 = h * .29, y1 = h * .76;
  skin(0, 0, .798, y0);
  // Leave a shallow sign recess in the upper course.
  const signY = h*.83, signH = h*.09;
  skin(0, y1, .798, signY-y1);
  skin(0, signY+signH, .798, h-signY-signH);
  for (const x of [-.292, .292]) skin(x, signY, .214, signH);
  for (const [a,b] of [[-.399,-.345],[-.218,-.198],[-.108,.108],[.198,.218],[.345,.399]])
    skin((a+b)/2, y0, b-a, y1-y0);
  for (const [a,b] of bays) {
    const x = (a+b)/2, w = b-a;
    // Thin glass against the backing, behind the projecting wall surface.
    slab(B, x, y0, .299, w, y1-y0, .002, glass, 21);
    // Sill bridges the reveal and meets the masonry exactly.
    slab(B, x, y0-.008*h/.42, .30625, w, .008*h/.42, .0165, iron);
    // Multipane ironwork, held just in front of the glass.
    for (const f of [1/3,2/3])
      slab(D, a+w*f, y0, .301, .0035, y1-y0, .003, frame);
    for (const f of [1/3,2/3])
      slab(D, x, y0+(y1-y0)*f, .301, w, .003*h/.42, .003, frame);
    for (const side of [-1,1])
      slab(D, x+side*(w/2-.002), y0, .301, .004, y1-y0, .003, frame);
  }
  // A weathered sign panel, with geometric stencilled "PORT" letters.
  const sy = h*.83, sh = h*.09;
  slab(D, 0, sy, .311, .37, sh, .003, iron);
  const stroke = (x,y,w,H) => slab(D,x,y,.313,w,H,.002,paint);
  const t = .004, bh = sh*.62, y = sy+sh*.19, bw = .038;
  for (const [index, letter] of [...'PORT'].entries()) {
    const x = -.105 + index*.067;
    if (letter !== 'T') stroke(x-bw/2,y,t,bh);
    if (letter === 'O' || letter === 'R') stroke(x+bw/2,y+(letter==='R'?bh*.48:0),t,letter==='R'?bh*.52:bh);
    if (letter === 'T') stroke(x,y,t,bh);
    stroke(x,y+bh-t,bw,t);
    if (letter === 'O') stroke(x,y,bw,t);
    if (letter === 'P' || letter === 'R') { stroke(x+bw/2,y+bh*.48,t,bh*.52); stroke(x,y+bh*.48,bw,t); }
    if (letter === 'R') stroke(x+bw*.35,y,t,bh*.48);
  }
  // Drainpipes on the two end bays, with rusted bands and mounting feet.
  for (const x of [-.378,.378]) {
    D.tube(x, 0, .325, .006, h*.79, rust, 23, .006, 6);
    for (const f of [.15,.45,.72]) {
      slab(D,x,h*f,.318,.022,h*.018,.012,iron);
      D.tube(x,h*f,.325,.008,h*.018,rust,23,.008,6);
    }
  }
  // Brick-colored plinth and small metal corner plates add industrial weight.
  for (const s of [-1,1]) {
    slab(D,s*.387,0,.318,.022,h*.12,.012,iron);
    slab(D,s*.387,h*.67,.318,.018,h*.025,.012,rust,23);
  }
}
