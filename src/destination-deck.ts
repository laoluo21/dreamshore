/** Visit every entry once before reshuffling, including across the round boundary. */
export function destinationDeck<T>(items:readonly T[],random=Math.random){
  let bag:T[]=[],last:T|undefined;
  return ()=>{
    if(!bag.length){
      bag=[...items];
      for(let i=bag.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [bag[i],bag[j]]=[bag[j],bag[i]];
      }
      const end=bag.length-1;
      if(end>0 && bag[end]===last)[bag[0],bag[end]]=[bag[end],bag[0]];
    }
    last=bag.pop()!;
    return last;
  };
}
