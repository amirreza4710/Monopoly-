from pathlib import Path
import subprocess
d=Path(__file__).resolve().parent
read=lambda f:f.read_text('utf-8-sig')
html=read(d/'shell.html').replace('</style>',read(d/'design.css')+'\n</style>',1)
html=html.replace('<div id="resumeRow"',read(d/'nav.html')+'\n<div id="resumeRow"',1)
js='\n'.join(read(f) for f in sorted(d.glob('*.js')))
subprocess.run(['node','--check'],input=js.encode(),check=True)
out=d.parent/'مونوپولی ۰.۵.۰.html'
out.write_text(html+'\n'+js+'\n</script></body></html>','utf8')
print(out.stat().st_size)
