import {baseBoard} from "../src/atlas.mjs";import {flightPlan,fly} from "../src/animation.mjs";
const plan=flightPlan(baseBoard('harbor',true),new Map(),0);
console.log('blimp plan points',plan.points.length,'total',plan.total.toFixed(1),'r',plan.r,'altitude',plan.altitude.toFixed(2));
let ys=[];for(let i=0;i<plan.total;i+=1){const o={position:{set(x,y,z){this.y=y}},rotation:{x:0,y:0,z:0}};fly({plan,obj:o},i);ys.push(o.position.y)}
console.log('y range',Math.min(...ys).toFixed(2),Math.max(...ys).toFixed(2));
