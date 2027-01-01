const source='https://rbi.org.in/notifications/reserve-bank-india-non-banking-financial-companies-credit-facilities-directions-2025-updated-july-15-2026-12957'
const version='NBFC • Chapter III • July 2026 / v0.1'
const rules=[
['C01','13(1)','Consent before collection',/collect/i,/explicit consent/i,/before|prior/i,'Check the consent screen, necessity and audit trail.'],
['C02','13(1)','Phone resource access',/contact list|address book|call logs?|telephony|media files/i,/access|read|collect/i,null,'Inspect actual permissions, including media and call history. Review denials in context.'],
['C03','13(2)','Choice over specific data',/refuse|deny|opt out|decline/i,/consent|collection|use of/i,/specific|each|individual/i,'Try declining one data category in the app.'],
['C04','13(2)','Consent withdrawal',/revok|withdraw|cancel consent/i,/consent/i,/can|may|able to|at any time/i,'Check that a borrower can revoke previously granted consent.'],
['C05','13(2)','Deletion requests',/delet|eras|forget/i,/request|ask us|you can/i,/information|data|records/i,'Test the borrower deletion process and any exceptions.'],
['C06','13(4)','Consent before sharing',/shar|disclos/i,/explicit consent/i,/third.part|external/i,'Check timing and review any disclosures required by law.'],
['S01','14(2)','Types of stored data',/stor|retain|keep/i,/address|phone|income|identity|pan number|bank account|email/i,null,'Compare named categories with the actual data inventory.'],
['S02','14(2)','Retention period',/retain|retention|keep|stor/i,/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(days?|months?|years?)\b/i,null,'Confirm duration and start point for each data category.'],
['S03','14(2)','Restrictions on use',/use\b|used\b|usage/i,/only|solely|limited to|exclusively/i,/data|information|records/i,'Check permitted purposes and limits on reuse.'],
['S04','14(2)','Destruction procedure',/destr|delet|eras|purge/i,/secur|overwrit|shred|irreversib|anonym/i,null,'Check deletion triggers, method and backup handling.'],
['S05','14(2)','Breach response',/breach|security incident/i,/investigat|notif|contain|escalat|report/i,null,'Inspect the incident response procedure and responsible team.'],
['S06','14(4)','Server location',/stor|server|hosted/i,/\bIndia\b/i,/only|solely|exclusively/i,'Verify hosting independently. Review overseas processing and the 24-hour return and deletion condition.']
]
function audit(pages,scope='nbfc'){
 const lines=pages.flatMap((page,i)=>Array.from(page.matchAll(/[^\n]+/g), (m,j)=>({page:i+1,paragraph:j+1,quote:m[0].trim(),offset:m.index+m[0].length-m[0].trimStart().length}))).filter(l=>l.quote)
 if(!lines.length)throw Error('Add readable policy text first.')
 return rules.map(([id,ref,title,topic,b,c,action])=>{
 const hits=lines.filter(l=>topic.test(l.quote)).map(l=>{
 const q=l.quote
 const uncertain=/\b(no|not|never|cannot|without|unless|except|unable|prohibited|outside|may not|mustn.t|can.t|don.t|won.t|neither|ignore|however|but)\b/i.test(q)||id==='C02'||q.length>750
 return {...l,complete:b.test(q)&&(!c||c.test(q)),uncertain}
 })
 for(const h of hits)if(pages[h.page-1].slice(h.offset,h.offset+h.quote.length)!==h.quote)throw Error('Evidence mismatch')
 const status=scope!=='nbfc'?'Out of scope':!hits.length?'Not found':hits.some(h=>h.uncertain)?'Review':hits.some(h=>h.complete)?'Match':'Partial'
 return {id,ref,title,status,action,evidence:scope==='nbfc'?hits:[]}
 })
}
if(typeof module!=='undefined')module.exports={audit,rules}
