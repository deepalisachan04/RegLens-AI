const source='https://rbi.org.in/notifications/reserve-bank-india-non-banking-financial-companies-credit-facilities-directions-2025-updated-july-15-2026-12957'
const version='NBFC • Chapter III • July 2026 / v0.2'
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
const dpdp='https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf#page=24'
const readiness='Readiness only · Jan 2027 snapshot · Rule 3 scheduled 18 months after Gazette publication'
const notice=[
['D01','3(b)(i)','Personal data inventory',/collect|process|gather|data includes/i,/email|name|salary|address|income|identity|phone|birth/i,null,'Check for an itemised list of the personal data processed.'],
['D02','3(b)(ii)','Purpose and service',/process|verify|assess|use |calculate|purpose/i,/loan|account|credit|repayment|service/i,/to |for /i,'Connect each purpose with a specific service, product or use.'],
['D03','3(c)(i)','Withdrawal route',/withdraw|revok|cancel consent/i,/consent|permission/i,/https?:[/][/]/i,'Test the link and compare the effort of giving and withdrawing consent.'],
['D04','3(c)(ii)','Rights request route',/exercise.*rights|correction|rectification|rights request|access.*personal data/i,/https?:[/][/]/i,null,'Check the specific website or app link and alternative channels for exercising rights.'],
['D05','3(c)(iii)','Board complaint route',/board|complain|grievance/i,/board/i,/https?:[/][/]/i,'Confirm that the link describes how to complain to the Data Protection Board.']
]
const model=typeof require==='function'?require('./model.json'):embeddedModel
function classify(text){
 const counts=new Map()
 for(const token of text.toLowerCase().match(/[a-z]{3,}/g)||[]){
   if(Object.hasOwn(model.weights,token))counts.set(token,(counts.get(token)||0)+1)
 }
 const logits=model.bias.slice()
 let norm=0
 for(const [token,n] of counts)norm+=(model.weights[token][0]*n)**2
 for(const [token,n] of counts){
   const weights=model.weights[token],value=weights[0]*n/Math.sqrt(norm)
   for(let i=0;i<logits.length;i++)logits[i]+=weights[i+1]*value
 }
 const scores=logits.map(x=>Math.exp(x)),total=scores.reduce((a,b)=>a+b)
 return Object.fromEntries(model.labels.map((label,i)=>[label,scores[i]/total]))
}
function segment(pages){
 const clauses=[]
 pages.forEach((page,i)=>{
   let paragraph=0
   for(const line of page.matchAll(/[^\n]+/g)){
     paragraph++
     for(const m of line[0].matchAll(/\S[\s\S]*?(?:[.!?](?=\s|$)|$)/g)){
       const quote=m[0].trimEnd()
       if(clauses.length>=3500)throw Error('Use a shorter document (maximum 3,500 clauses).')
       clauses.push({page:i+1,paragraph,quote,offset:line.index+m.index,scores:classify(quote)})
     }
   }
 })
 return clauses
}
// Require a second contextual cue for terms with common non-privacy meanings.
const context={
 C01:/consent|permission|information|data|personal|details|identity/i,
 C03:/consent|information|collection|data|categor|field/i,
 C04:/consent|permission|approval|authori[sz]ation/i,
 C05:/information|data|record|profile|account|details/i,
 C06:/information|details|consent|partner|vendor|third.part|external|data/i,
 S01:/income|identity|phone|address|data|details|record|information|name|email|bank|salary/i,
 S02:/period|years?|days?|months?|weeks?|until|duration|long|closure|expiry|indefinite|retention/i,
 S03:/information|data|record|purposes?|solely|exclusively|details/i,
 S04:/secure|purge|method|process|destr|wipe|shred|protocol|permanent|irreversib|overwrit|expiry|anonym/i,
 S06:/host|server|india|foreign|overseas|location|abroad|jurisdiction|territor/i
}
function audit(pages,scope='nbfc'){
 const clauses=segment(pages)
 if(!clauses.length)throw Error('Add readable policy text first.')
 return (scope==='notice'?notice:rules).map(([id,ref,title,topic,b,c,action])=>{
 const hits=[]
 for(const {scores,...l} of clauses){
   const q=l.quote,direct=topic.test(q)&&(!context[id]||context[id].test(q)),score=scores[id]
   if(!direct&&score<0.24)continue
   const uncertain=/\b(no|not|never|cannot|without|unless|except|unable|prohibited|outside|mustn.t|can.t|don.t|won.t|neither|ignore|however|but|forbidden|denied|disallowed|impossible|after sharing)\b/i.test(q)||id==='C02'||q.length>750||!direct
   const complete=direct&&b.test(q)&&(!c||c.test(q))&&
     (id!=='C06'||/before|prior/i.test(q))&&
     (id!=='D05'||/complain|grievance/i.test(q))
   if(pages[l.page-1].slice(l.offset,l.offset+q.length)!==q)throw Error('Evidence mismatch')
   hits.push({...l,complete,uncertain,via:direct?'Pattern':'Classifier',score:+score.toFixed(4)})
 }
 hits.sort((a,b)=>Number(b.uncertain)-Number(a.uncertain)||Number(b.complete)-Number(a.complete)||b.score-a.score)
 const status=!['notice','nbfc'].includes(scope)?'Out of scope':!hits.length?'Not found':hits.some(h=>h.uncertain)?'Review':hits.some(h=>h.complete)?'Match':'Partial'
 const reason={'Review':'Potential ambiguity, sensitive wording or a classifier-only lead. Read the source.','Match':'All selected wording cues occur in a single clause.','Partial':'Related wording found with incomplete cues.','Not found':'Neither retrieval method located a candidate.','Out of scope':'Choose a supported review.'}[status]
 return {id,ref,title,status,reason,action,source:scope==='notice'?dpdp:source,phase:scope==='notice'?readiness:'RBI July 2026 snapshot',evidence:status==='Out of scope'?[]:hits.slice(0,5),candidates:status==='Out of scope'?0:hits.length}
 })
}
if(typeof module!=='undefined')module.exports={audit,rules,notice,classify}
