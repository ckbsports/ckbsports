#!/usr/bin/env python3
"""Publish compact, immutable game snapshots. Daily version assignments are append-only."""
import argparse, datetime as dt, hashlib, json, pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
DIR=ROOT/'public/data/expanded'
OUT=ROOT/'public/data/game-stats.js'
PREFIX='globalThis.CKB_GAME_STATS='
FIELDS='passing_yards passing_tds attempts completions passing_interceptions sacks_suffered rushing_yards rushing_tds carries receiving_yards receptions targets receiving_tds receiving_yards_after_catch passing_first_downs rushing_first_downs receiving_first_downs fantasy_points_ppr fumbles scrimmage_yards total_tds'.split()
BASE={'QB':'passing_yards','RB':'rushing_yards','WR':'receiving_yards'}
COUNTS={'QB':35,'RB':45,'WR':55}

def build():
    manifest=json.loads((DIR/'manifest.json').read_text())['seasons']
    bundle=json.loads(OUT.read_text()[len(PREFIX):].strip().removesuffix(';')) if OUT.exists() else {'schema':1,'fields':FIELDS,'baseline':{},'latest':{},'snapshots':{},'days':{}}
    assert bundle['fields']==FIELDS
    for season,m in sorted(manifest.items()):
        if int(season)<2016:continue
        data=json.loads((DIR/m['file']).read_text())
        assert data['season']==int(season) and data['season_type']=='REG'
        digest=hashlib.sha256(json.dumps(data,sort_keys=True).encode()).hexdigest()[:16]
        assert digest==m['version'], f'Snapshot hash mismatch: {season}'
        key=season+'-'+digest
        if key not in bundle['snapshots']:
            pools={}
            for pos,players in data['pools'].items():
                ranked=sorted(players,key=lambda p:(-p['stats'].get(BASE[pos],0),p['id']))
                chosen=[p for p in ranked if p['stats'].get(BASE[pos],0)>0][:COUNTS[pos]]
                assert len(chosen)>=21 and len({p['name'] for p in chosen})==len(chosen)
                pools[pos]=[[p['name'],p['team'],*[p['stats'].get(f) for f in FIELDS]] for p in chosen]
            bundle['snapshots'][key]={'season':int(season),'asOf':m['fetched_at'][:10],'pools':pools}
        bundle['baseline'].setdefault(season,key)
        bundle['latest'][season]=key
    # A new snapshot can only be assigned to a FUTURE date. Existing and elapsed
    # challenge dates remain reproducible, even if an update fails or is delayed.
    tomorrow=(dt.datetime.now(dt.timezone.utc)-dt.timedelta(hours=5)+dt.timedelta(days=1)).date().isoformat()
    previous=max((d for d in bundle['days'] if d<=tomorrow),default=None)
    if previous is None or bundle['days'][previous]!=bundle['latest']:
        bundle['days'].setdefault(tomorrow,dict(bundle['latest']))
    OUT.parent.mkdir(parents=True,exist_ok=True)
    temp=OUT.with_suffix('.tmp');temp.write_text(PREFIX+json.dumps(bundle,separators=(',',':'),ensure_ascii=True)+';\n');temp.replace(OUT)
    print('Published',len(bundle['latest']),'seasons,',len(bundle['snapshots']),'immutable snapshots')
if __name__=='__main__':build()
