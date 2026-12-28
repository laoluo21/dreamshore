import {Mesher} from './nap-kit.ts';
import {LOTS} from './nap-plan.ts';
import {lotOf} from './nap-landmarks.ts';
import {shops} from './nap-shops.ts';
import {yards} from './nap-yards.ts';
import {props} from './nap-props.ts';
import {crossStreet,ground,lamps,trees,wires} from './nap-street.ts';

/** 午安镇 · one period of the town, assembled. Pure geometry: runs in Node for the tests and the light baker. */
export function buildTown(){
  const m=new Mesher();
  ground(m);crossStreet(m);
  for(const l of LOTS)lotOf(m,l);
  shops(m);yards(m);props(m);
  trees(m);wires(m);lamps(m);
  return m;
}
