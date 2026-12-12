import unittest,csv,io
from update_expanded_stats import parse,FIELDS
class Tests(unittest.TestCase):
 def fixture(self):
  out=io.StringIO(); w=csv.DictWriter(out,fieldnames=['player_id','player_display_name','position','season','season_type','team']+FIELDS); w.writeheader()
  for pos in ('QB','RB','WR'):
   for i in range(35): w.writerow(dict.fromkeys(FIELDS,5)|dict(player_id=f'{pos}{i}',player_display_name=f'Test {pos}{i}',position=pos,season=2024,season_type='REG',team='KC'))
  return out.getvalue()
 def test_parse(self):
  d=parse(self.fixture(),2024); self.assertEqual(len(d['pools']['QB']),35); self.assertEqual(d['pools']['RB'][0]['stats']['fumbles'],10)
 def test_wrong_season(self):
  with self.assertRaises(ValueError): parse(self.fixture(),2023)
 def test_missing_column(self):
  with self.assertRaises(ValueError): parse(self.fixture().replace('passing_yards','missing'),2024)
if __name__=='__main__': unittest.main()
