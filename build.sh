set -e
F="--bundle --minify --supported:template-literal=false --legal-comments=none --charset=ascii --log-level=error --loader:.webp=dataurl"
npx esbuild worker.js --format=iife $F --outfile=out.worker.js
npx esbuild app.js --format=iife $F --outfile=out.app.js
python3 - <<'P'
import html,json
w=open('out.worker.js').read().strip(); a=open('out.app.js').read().strip(); p=open('page.html').read()
sc=lambda s:s.replace('</script','<\\/script').replace('<!--','<\\!--')
assert '\n' not in a
p=p.replace('@@SCRIPT@@','<script>window.__WORKER='+sc(json.dumps(w))+';</script>\n<script>'+sc(a)+'</script>')
open('Pimp Daddy Craps.html','w').write(p)
e=html.escape(p,quote=True).replace('\n','&#10;').encode('ascii','xmlcharrefreplace').decode()
open('Pimp Daddy Craps Odoo Embed Code.txt','w').write('<iframe title="Pimp Daddy Craps" style="width:100%;height:92vh;min-height:720px;border:0;display:block" allowfullscreen="allowfullscreen" srcdoc="'+e+'"></iframe>')
print(len(p),len(e))
P
