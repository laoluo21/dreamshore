/** What the owner of the studio writes under a photograph. Every character used here has to be in hand.woff2 (tools/nap-town/pack-hand.mjs). */
const EMPTY=['两点十七分。街上没有人。','这一张里没有人。他们在别处睡着。','只拍到了很好的太阳。'];
/** names: whoever can be made out, nearest first. somebody: others are in the frame, too far or half hidden. */
export function captionFor(names:readonly string[],somebody:boolean,nth=0):string{
  if(names.includes('你')){const kin=['外婆','外公','妈妈'].filter(k=>names.includes(k));return kin.length?`${kin.join('、')}，还有你。那年你还小。`:'睡着的是你。那年你还小。';}
  const [a,b,c]=names;if(!a)return somebody?'大家都在，只是睡着了。':EMPTY[nth%EMPTY.length];
  return !b?`${a}，两点十七分。`:!c?`${a}和${b}。`:`${a}、${b}，还有${c}。`;
}
