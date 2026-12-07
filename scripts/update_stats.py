#!/usr/bin/env python3
"""Publish a validated regular-season snapshot and immutable daily assignments."""
import argparse, csv, datetime as dt, hashlib, io, json, pathlib, re, sys, urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[1]
FILE=ROOT/'public/data/stats.json'
LIMITS={'QB':35,'RB':35,'WR':45}
METRICS={'QB':'passing_yards','RB':'rushing_yards','WR':'receiving_yards'}
TEAMS=set('ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LAC LAR LV MIA MIN NE NO NYG NYJ PHI PIT SEA SF TB TEN WSH'.split())
ALIASES={'LA':'LAR','JAC':'JAX','WAS':'WSH','OAK':'LV','SD':'LAC','STL':'LAR'}
SOURCE='nflverse regular-season player statistics (CC BY 4.0)'

def get_feed(season):
    url=f'https://github.com/nflverse/nflverse-data/releases/download/stats_player/stats_player_reg_{season}.csv'
    req=urllib.request.Request(url,headers={'User-Agent':'CKBSPORTS stats updater/1.0'})
    with urllib.request.urlopen(req,timeout=60) as r:
        raw=r.read(25_000_001)
    if len(raw)>25_000_000: raise ValueError('Unexpected feed size')
    return raw.decode('utf-8-sig')

def parse_feed(text,season):
    reader=csv.DictReader(io.StringIO(text)); fields=set(reader.fieldnames or [])
    required={'player_id','player_display_name','position','season',*METRICS.values()}
    if not required<=fields or not {'team','recent_team'}&fields: raise ValueError('Unexpected source schema')
    groups={p:[] for p in LIMITS}; seen=set()
    for r in reader:
        if int(r['season'])!=season: raise ValueError('Unexpected season')
        if r.get('season_type','REG')!='REG': raise ValueError('Unexpected season type')
        pos=r['position']; pos='RB' if pos in ('RB','FB','HB') else pos
        if pos not in LIMITS: continue
        ident=r['player_id'].strip(); name=r['player_display_name'].strip(); team=(r.get('recent_team') or r.get('team') or '').strip(); team=ALIASES.get(team,team)
        if not ident or ident in ('NA','None') or ident in seen: raise ValueError('Missing or duplicate player ID')
        seen.add(ident)
        raw=r[METRICS[pos]].strip()
        if raw in ('','NA','NaN','null'): continue
        if not re.fullmatch(r'-?\d+(?:\.0+)?',raw): raise ValueError('Noninteger yardage')
        yards=int(float(raw))
        if yards<=0: continue
        if yards>10000 or not name or len(name)>100 or team not in TEAMS: raise ValueError('Invalid eligible player')
        groups[pos].append({'name':name,'team':team,'yards':yards,'id':ident})
    pools={}
    for p,n in LIMITS.items():
        a=sorted(groups[p],key=lambda x:(-x['yards'],x['id']))[:n]
        if len(a)!=n or len({x['name'] for x in a})!=n: raise ValueError(f'Incomplete or ambiguous {p} pool')
        pools[p]=a
    return pools

def publish(bundle,today,feed=None,loader=get_feed):
    """Always freeze assignments using prior data for missed dates. Never mutate an existing day."""
    prior=bundle['latest']; snapshots=bundle['snapshots']; days=bundle['days']; tomorrow=today+dt.timedelta(days=1)
    # Preserve dates before today using the most recently assigned snapshot (not a newly fetched one).
    cursor=max(dt.date(2026,12,7), dt.date.fromisoformat(max(days))+dt.timedelta(days=1))
    while cursor<=today:
        days[cursor.isoformat()]=prior; cursor+=dt.timedelta(days=1)
    season=today.year if today.month>=9 else today.year-1
    error=None
    try:
        pools=parse_feed(feed if feed is not None else loader(season),season)
        old=snapshots[prior]
        if old['season']==season:
            for pos in LIMITS:
                before=sum(x['yards'] for x in old['pools'][pos]); after=sum(x['yards'] for x in pools[pos])
                if after<before*.75: raise ValueError(f'{pos} totals decreased by more than 25%; possible incomplete source')
        key=f'{season}-nflverse-'+hashlib.sha256(json.dumps(pools,sort_keys=True,ensure_ascii=False).encode()).hexdigest()[:20]
        if key not in snapshots:
            snapshots[key]={'season':season,'as_of':today.isoformat(),'source':SOURCE,'pools':pools}
        bundle['latest']=key; bundle['status']='ok'
    except Exception as exc:
        error=str(exc); bundle['status']='fallback'; print(f'Update rejected; using {prior}: {error}',file=sys.stderr)
    days.setdefault(tomorrow.isoformat(),bundle['latest'])
    bundle['checked_at']=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    return error

def main():
    p=argparse.ArgumentParser();p.add_argument('--file',type=pathlib.Path,default=FILE);p.add_argument('--fixture',type=pathlib.Path);p.add_argument('--date',type=dt.date.fromisoformat);p.add_argument('--dry-run',action='store_true');p.add_argument('--status-file',type=pathlib.Path);a=p.parse_args()
    bundle=json.loads(a.file.read_text()); assert bundle['schema']==1
    error=publish(bundle,a.date or dt.datetime.now(dt.timezone.utc).date(),a.fixture.read_text() if a.fixture else None)
    if not a.dry_run:
        temp=a.file.with_suffix('.tmp');temp.write_text(json.dumps(bundle,ensure_ascii=False,separators=(',',':'))+'\n');temp.replace(a.file)
    if a.status_file: a.status_file.write_text('failed' if error else 'ok')
    print(f'Latest: {bundle["latest"]}; dates published: {len(bundle["days"])}')
    # Workflow needs to commit and deploy fallback days even when source failed.
    return 0 if a.status_file else int(bool(error))
if __name__=='__main__': sys.exit(main())
