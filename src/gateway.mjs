import {refine} from './refinements.mjs';
import { tile, validate } from './map.mjs';

export const isRouter = t => !!t && !isBridge(t) && (t.model === 'router' || t.type?.trim().toLowerCase() === 'router');
export const isBridge = t => !!t && (t.model === 'ingress' || t.model === 'egress');
export function gatewayLinks(map) {
  const found = [];
  for (const edge of map.links) {
    const a = tile(map, edge.a), b = tile(map, edge.b);
    const bridge = isBridge(a) && isRouter(b) ? a : isBridge(b) && isRouter(a) ? b : null;
    if (bridge) found.push({bridge, router: bridge === a ? b : a, direction: bridge.model});
  }
  return found;
}
export function gatewayConnect(map, bridgeId, routerId) {
  validate(map);
  const bridge = tile(map, bridgeId), router = routerId ? tile(map, routerId) : null;
  if (!isBridge(bridge)) throw Error('Choose an ingress or egress bridge');
  if (routerId && (!isRouter(router) || router === bridge)) throw Error('Choose a router');
  const next = structuredClone(map);
  const obsolete = new Set(gatewayLinks(map).filter(x => x.bridge.id === bridgeId).map(x => x.router.id));
  next.links = next.links.filter(e => !(e.a === bridgeId && obsolete.has(e.b) || e.b === bridgeId && obsolete.has(e.a)));
  if (router) next.links.push(bridge.model === 'ingress'
    ? {a: bridgeId, b: routerId, kind: 'Gateway'}
    : {a: routerId, b: bridgeId, kind: 'Gateway'});
  return validate(next);
}

// Geometry is in tile-local coordinates; the suspended span runs along Z.
export function gatewayGeometry(B, model, theme = 'harbor') {
  const summer = theme === 'meadow';
  const metal = summer ? 0x617a79 : 0x526b78, dark = summer ? 0x354d50 : 0x202e3a;
  refine(B,model,theme);
  if(model==='router'){
    B.slab(0,-.15,0,.78,.15,.78,dark,8);
    B.slab(0,.596,0,.27,.006,.24,0x80d9e4,6);return .602;
  }
  // Suspension and cables retain the procedural span; the deck carries the direction.
  for (const side of [-1,1]) {
    B.slab(side*.34,.045,0,.025,.36,.035,metal);
    B.slab(side*.34,.39,0,.035,.035,.07,metal);
    B.beam([side*.34,.41,0],[side*.34,.06,-.46],.009,metal);
    B.beam([side*.34,.41,0],[side*.34,.06,.46],.009,metal);
    for (const z of [-.32,-.16,.16,.32]) B.beam([side*.34,.4,0],[side*.34,.06,z],.006,metal);
    B.beam([side*.34,.13,-.49],[side*.34,.13,.49],.009,metal);
  }
  return .43;
}
