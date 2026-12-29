// Run locally against a campaign file. Never serve responses over HTTP.
const {DatabaseSync}=require('node:sqlite')
const file=process.argv[2]
if(!file)throw Error('Usage: node tools/pilot-report.cjs path/to/pilot-....sqlite')
const db=new DatabaseSync(file,{readOnly:true})
const rows=db.prepare('SELECT field,choice,total FROM pilot_counts ORDER BY field,total DESC,choice').all()
db.close()
const totals={}
for(const r of rows)totals[r.field]=(totals[r.field]||0)+r.total
if(rows.length&&(Object.keys(totals).length!==4||new Set(Object.values(totals)).size!==1))
  throw Error('Incomplete survey totals')
console.log('تعداد فرم‌های ثبت‌شده',totals.mode||0)
console.table(rows.map(r=>({...r,percent:(100*r.total/totals[r.field]).toFixed(1)})))
