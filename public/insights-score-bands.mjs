// Percentage bins, lower-inclusive and upper-exclusive except a separate perfect-score bin.
// Scores remain in their original units for personal records and comparisons.
export const scoreMax=(game,day,hash,limits)=>{
 if(['stat-sniper','stat-replica','nba-stat-replica'].includes(game))return 100;
 if(game==='salary-cap')return 1000;
 if(game==='top-10'||game==='nba-top-10')return 10;
 if(game==='connections')return 4;
 if(game==='name-rush'){const entry=limits?.get(day);return entry?.hash===hash&&Number.isInteger(entry.max)&&entry.max>0?entry.max:null}
 return null;
};
export function scoreBands(scores,max){
 if(!Number.isFinite(max)||max<=0)return null;
 const bands=[{label:'0–<20%',lo:0,hi:20,n:0},{label:'20–<40%',lo:20,hi:40,n:0},{label:'40–<60%',lo:40,hi:60,n:0},{label:'60–<80%',lo:60,hi:80,n:0},{label:'80–<90%',lo:80,hi:90,n:0},{label:'90–<100%',lo:90,hi:100,n:0},{label:'100%',lo:100,hi:100,n:0}];
 let count=0,weighted=0;
 for(const x of scores){
  if(!Number.isFinite(x.score)||x.score<0||x.score>max||!Number.isSafeInteger(x.n)||x.n<1)continue;
  const pct=x.score/max*100;
  const b=x.score===max?bands.at(-1):bands.find(b=>x.score*100>=b.lo*max&&x.score*100<b.hi*max);
  if(!b)continue;b.n+=x.n;count+=x.n;weighted+=pct*x.n;
 }
 return {bands,count,average:count?weighted/count:null};
}
