#!/usr/bin/env python3
"""Build separate NFL season datasets; never replace the existing stats.json."""
import argparse, csv, datetime as dt, hashlib, io, json, pathlib, urllib.request, math
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'public/data/expanded'
BASE='https://github.com/nflverse/nflverse-data/releases/download/stats_player/stats_player_reg_{}.csv'
FIELDS='passing_yards passing_tds attempts completions passing_interceptions sacks_suffered rushing_yards rushing_tds carries receiving_yards receptions targets receiving_tds rushing_fumbles receiving_fumbles receiving_yards_after_catch passing_first_downs rushing_first_downs receiving_first_downs fantasy_points_ppr'.split()
ALIASES={'LA':'LAR','JAC':'JAX','WAS':'WSH','OAK':'LV','SD':'LAC','STL':'LAR'}
TEAMS=set('ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LAC LAR LV MIA MIN NE NO NYG NYJ PHI PIT SEA SF TB TEN WSH'.split())
def parse(text,season):
    reader=csv.DictReader(io.StringIO(text)); fields=set(reader.fieldnames or [])
    required={'player_id','player_display_name','position','season',*FIELDS}
    if not required<=fields or not {'team','recent_team'}&fields: raise ValueError('Missing columns: '+str(required-fields))
    pools={p:[] for p in ('QB','RB','WR')}; seen=set()
    for row in reader:
        if int(row['season'])!=season or row.get('season_type','REG')!='REG': raise ValueError('Wrong season/type')
        pos=row['position']; pos='RB' if pos in ('FB','HB') else pos
        if pos not in pools: continue
        ident=row['player_id'].strip(); name=row['player_display_name'].strip(); team=(row.get('recent_team') or row.get('team') or '').strip(); team=ALIASES.get(team,team)
        if not ident or ident in seen or not name or team not in TEAMS: raise ValueError('Invalid player identity/team')
        seen.add(ident); stats={}
        for f in FIELDS:
            raw=row[f].strip()
            if raw in ('','NA','NaN','null'): continue
            v=float(raw)
            if not math.isfinite(v): raise ValueError('Nonfinite statistic')
            if f!='fantasy_points_ppr' and not v.is_integer(): raise ValueError('Noninteger statistic: '+f)
            stats[f]=round(v,2) if f=='fantasy_points_ppr' else int(v)
        for k,parts in {'fumbles':['rushing_fumbles','receiving_fumbles'],'scrimmage_yards':['rushing_yards','receiving_yards'],'total_tds':['rushing_tds','receiving_tds']}.items():
            if all(p in stats for p in parts): stats[k]=sum(stats[p] for p in parts)
        pools[pos].append({'id':ident,'name':name,'team':team,'stats':stats})
    for pos,n in {'QB':25,'RB':25,'WR':30}.items():
        metric={'QB':'passing_yards','RB':'rushing_yards','WR':'receiving_yards'}[pos]
        if sum(p['stats'].get(metric,0)>0 for p in pools[pos])<n: raise ValueError('Insufficient '+pos+' coverage')
        pools[pos].sort(key=lambda p:p['id'])
    return {'schema':1,'season':season,'season_type':'REG','source':BASE.format(season),'pools':pools}
def atomic(path,data):
    path.parent.mkdir(parents=True,exist_ok=True); tmp=path.with_suffix('.tmp'); tmp.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False),encoding='utf-8'); tmp.replace(path)
def main():
    p=argparse.ArgumentParser(); p.add_argument('--through',type=int,default=dt.date.today().year if dt.date.today().month>=9 else dt.date.today().year-1); p.add_argument('--csv-dir',type=pathlib.Path); a=p.parse_args()
    if a.through<2016 or a.through>dt.date.today().year: p.error('Invalid season range')
    entries={}; manifest=OUT/'manifest.json'
    if manifest.exists(): entries=json.loads(manifest.read_text())['seasons']
    for season in range(2016,a.through+1):
        if season<a.through and str(season) in entries and (OUT/entries[str(season)]['file']).exists(): continue
        if a.csv_dir: text=(a.csv_dir/f'stats_player_reg_{season}.csv').read_text(encoding='utf-8-sig')
        else:
            req=urllib.request.Request(BASE.format(season),headers={'User-Agent':'CKBSPORTS stats updater'})
            with urllib.request.urlopen(req,timeout=60) as r: text=r.read(25_000_001).decode('utf-8-sig')
            if len(text)>25_000_000: raise ValueError('Unexpected feed size')
        data=parse(text,season); digest=hashlib.sha256(json.dumps(data,sort_keys=True).encode()).hexdigest()[:16]; filename=f'{season}-{digest}.json'; atomic(OUT/filename,data)
        entries[str(season)]={'file':filename,'version':digest,'fetched_at':dt.datetime.now(dt.timezone.utc).isoformat()}; print('Validated',season,filename)
    atomic(manifest,{'schema':1,'seasons':entries})
if __name__=='__main__': main()
