#!/usr/bin/env python3
"""Check the exported record against this candidate. Does not attest hardware."""
import argparse,json,hashlib
from pathlib import Path
R=Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument('evidence',type=Path);a=p.parse_args()
x=json.loads(a.evidence.read_text());ids=json.loads((R/'site-identities.json').read_text())
errors=[]
def check(ok,msg):
 if not ok:errors.append(msg)
check(x.get('schema')=='HAI-MOB-01-OP/1.0','schema')
check(x.get('version')=='alpha96-HAI-MOB01-C1','version')
check(x.get('origin')=='https://chaughey2.github.io' and x.get('path')=='/pongo-phr-playtest/play.html','origin/path')
check(x.get('supported') is True,'controlled session not enabled')
check(x.get('controller')=='https://chaughey2.github.io/pongo-phr-playtest/sw.js?v=alpha96-hai-mob01-c1','controller')
for k in ['hai/host.mjs','hai/registration.mjs','hai/native-assisted-worker.js','hai/core/provider.mjs']:
 check(x.get('resources',{}).get(k)==ids[k], 'resource '+k)
check(x.get('mode') in ['Classic','Campaign','Blitz'],'mode')
d=(x.get('diagnostics') or {}).get('current') or {};c=d.get('counts') or {}
print(json.dumps({'fileSha256':hashlib.sha256(a.evidence.read_bytes()).hexdigest(),'checks':'PASS' if not errors else 'FAIL',
 'errors':errors,'standalone':x.get('standalone'),'mode':x.get('mode'),'profiles':x.get('profiles'),
 'observedCounters':c,'physicalPositiveWitness':'OBSERVED' if c.get('committedChange',0)>0 and c.get('joinedOutcomes',0)>0 else 'NOT_OBSERVED',
 'limitation':'Export and device identity require operator review; this is not physical attestation.'},indent=2))
raise SystemExit(bool(errors))
