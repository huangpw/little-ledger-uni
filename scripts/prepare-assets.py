from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json,hashlib,urllib.request
root=Path(__file__).resolve().parent.parent
urls=set()
for source in (root/'docs/design/reference').glob('*.html'):
 import re
 urls.update(re.findall(r'<img[^>]*src=[\"\']([^\"\']+)',source.read_text()))
for p in (root/'scripts/design-data').glob('*.json'):
 def scan(n):
  src=n.get('attrs',{}).get('src','')
  if src.startswith('http'):urls.add(src)
  for c in n.get('children',[]):scan(c)
 scan(json.loads(p.read_text()))
def download(url):
 name='asset-'+hashlib.sha1(url.encode()).hexdigest()[:12]+'.jpg'
 target=root/'static/design'/name
 try:
  if not target.exists():
   response=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=25)
   if not response.headers.get('Content-Type','').startswith('image/'):
    return url,'/static/design/app-logo.png'
   data=response.read();target.write_bytes(data)
  return url,'/static/design/'+name
 except Exception as e:
  print('FAILED',url[:90],str(e));return url,url
with ThreadPoolExecutor(max_workers=6) as pool:items=list(pool.map(download,urls))
(root/'scripts/design-assets.json').write_text(json.dumps(dict(items),indent=2))
print('Assets:',len(items),'local:',sum(not v.startswith('http') for _,v in items))
