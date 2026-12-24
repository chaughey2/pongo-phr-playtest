#!/usr/bin/env python3
"""Offline, opt-in repository staging and rollback. Never commits or pushes."""
from pathlib import Path
import argparse,hashlib,json,zipfile,os,tempfile
R=Path(__file__).resolve().parent; S=R/'site'
H=lambda b:hashlib.sha256(b).hexdigest()
base=json.loads((R/'baseline-site-identities.json').read_text())
new=json.loads((R/'site-identities.json').read_text())
changes=sorted(k for k in new if new[k]!=base.get(k))
p=argparse.ArgumentParser();p.add_argument('--repo',required=True,type=Path)
g=p.add_mutually_exclusive_group();g.add_argument('--apply',action='store_true');g.add_argument('--restore',type=Path)
p.add_argument('--backup',type=Path);a=p.parse_args();repo=a.repo.resolve()
assert (repo/'.git').exists(),'Expected existing Git checkout'
assert set(base)==set(new),'Unexpected added or removed site files'
def target(k):
 t=repo/k
 assert t.resolve().is_relative_to(repo) and not any(x.is_symlink() for x in [t,*t.parents] if x!=repo.parent),'Symlink refused: '+k
 return t
def replace(k,b):
 t=target(k);mode=t.stat().st_mode
 with tempfile.NamedTemporaryFile(dir=t.parent,delete=False) as f:
  tmp=Path(f.name);f.write(b);f.flush();os.fsync(f.fileno())
 try:os.chmod(tmp,mode);os.replace(tmp,t)
 finally:tmp.unlink(missing_ok=True)
if a.restore:
 with zipfile.ZipFile(a.restore) as z:
  manifest=json.loads(z.read('backup-manifest.json'))
  assert manifest=={k:base[k] for k in changes},'Backup identity mismatch'
  assert all(H(z.read(k))==base[k] for k in changes),'Backup bytes mismatch'
  assert all(H(target(k).read_bytes())==new[k] for k in changes),'Installed files changed; restore refused'
  for k in changes:replace(k,z.read(k))
 print('Restored',len(changes),'files. Review git diff. No commit or push performed.')
else:
 wrong=[k for k,h in base.items() if not target(k).is_file() or H(target(k).read_bytes())!=h]
 if wrong:raise SystemExit('Baseline mismatch; no changes made: '+', '.join(wrong[:20]))
 print('Authenticated baseline. Changed files:',', '.join(changes))
 if not a.apply:
  print('Check only. Use --apply --backup /absolute/path/outside/repo.zip to stage.');raise SystemExit(0)
 assert a.backup and a.backup.is_absolute() and not a.backup.resolve().is_relative_to(repo),'Backup must be outside repository'
 assert not a.backup.exists(),'Backup already exists'
 for k in changes:assert H((S/k).read_bytes())==new[k]
 with zipfile.ZipFile(a.backup,'x',zipfile.ZIP_DEFLATED) as z:
  z.writestr('backup-manifest.json',json.dumps({k:base[k] for k in changes},indent=2))
  for k in changes:z.writestr(k,target(k).read_bytes())
 try:
  for k in changes:replace(k,(S/k).read_bytes())
 except Exception:
  with zipfile.ZipFile(a.backup) as z:
   for k in changes:replace(k,z.read(k))
  raise
 print('Staged',len(changes),'files. Backup SHA-256',H(a.backup.read_bytes()))
 print('Review git diff. No commit or push performed.')
