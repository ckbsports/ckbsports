import copy,csv,datetime as dt,io,json,unittest,pathlib
from update_stats import FILE,LIMITS,METRICS,parse_feed,publish

def fixture(bundle,change=0):
    o=io.StringIO(); fields=['season','season_type','player_id','player_display_name','position','team',*METRICS.values()];w=csv.DictWriter(o,fieldnames=fields);w.writeheader()
    for p,a in bundle['snapshots'][bundle['latest']]['pools'].items():
        for i,x in enumerate(a):
            w.writerow({'season':2026,'season_type':'REG','player_id':p+str(i),'player_display_name':x['name'],'position':p,'team':x['team'].split(' / ')[-1],METRICS[p]:x['yards']+change})
    return o.getvalue()
class UpdateTests(unittest.TestCase):
    def setUp(self): self.b=json.loads((pathlib.Path(__file__).parent/'fixtures'/'seed.json').read_text());self.initial=copy.deepcopy(self.b);self.d=dt.date(2026,12,7);self.feed=fixture(self.b,20)
    def test_success_and_immutable(self):
        self.assertIsNone(publish(self.b,self.d,self.feed));self.assertNotEqual(self.b['latest'],self.initial['latest']);self.assertEqual(self.b['days']['2026-12-07'],self.initial['latest']);self.assertEqual(self.b['days']['2026-12-08'],self.b['latest']);self.assertEqual(self.b['snapshots'][self.initial['latest']],self.initial['snapshots'][self.initial['latest']]);frozen=self.b['days']['2026-12-08'];self.assertIsNone(publish(self.b,self.d,fixture(self.initial,30)));self.assertEqual(self.b['days']['2026-12-08'],frozen)
    def test_repeat_no_extra_snapshot(self):
        publish(self.b,self.d,self.feed);n=len(self.b['snapshots']);publish(self.b,self.d,self.feed);self.assertEqual(len(self.b['snapshots']),n)
    def test_bad_feed_fallback(self):
        self.assertTrue(publish(self.b,self.d,'invalid'));self.assertEqual(self.b['latest'],self.initial['latest']);self.assertEqual(self.b['days']['2026-12-08'],self.initial['latest']);self.assertEqual(self.b['status'],'fallback')
    def test_missed_days(self):
        publish(self.b,dt.date(2026,12,10),self.feed);self.assertEqual(self.b['days']['2026-12-09'],self.initial['latest']);self.assertEqual(self.b['days']['2026-12-11'],self.b['latest'])
    def test_drop(self):
        self.assertTrue(publish(self.b,self.d,fixture(self.initial,-300)));self.assertEqual(self.b['latest'],self.initial['latest'])
    def test_pool_counts(self):
        p=parse_feed(self.feed,2026);self.assertEqual({k:len(v) for k,v in p.items()},LIMITS)
    def test_duplicate(self):
        self.assertRaises(ValueError,parse_feed,self.feed+self.feed.splitlines()[1]+'\n',2026)
if __name__=='__main__':unittest.main()
