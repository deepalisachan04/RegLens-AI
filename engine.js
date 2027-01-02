const source='https://rbi.org.in/notifications/reserve-bank-india-non-banking-financial-companies-credit-facilities-directions-2025-updated-july-15-2026-12957'
const version='NBFC • Chapter III • July 2026 / v0.8'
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
// LSA uses a compact training vocabulary. BM25 statistics are local to the submitted document.
const vectors=typeof require==='function'?require('./vectors.json'):embeddedVectors
function indexClauses(clauses){
 const df=new Map()
 let total=0
 for(const item of clauses){
  const words=item.quote.toLowerCase().match(/[a-z]{3,}/g)||[]
  const tf=new Map(),v=Array(18).fill(0)
  for(const w of words){
   if(!Object.hasOwn(vectors.words,w))continue
   if(!tf.has(w))df.set(w,(df.get(w)||0)+1)
   tf.set(w,(tf.get(w)||0)+1)
   vectors.words[w].forEach((x,i)=>v[i]+=x)
  }
  const norm=Math.hypot(...v)||1
  item.vec=v.map(x=>x/norm);item.tf=tf;item.len=words.length;total+=item.len
 }
 const mean=total/clauses.length||1
 return (item,id)=>{
  const [signature,terms]=vectors.queries[id]
  let lexical=0
  for(const w of terms){
   const f=item.tf.get(w)
   if(f)lexical+=Math.log(1+(clauses.length-df.get(w)+.5)/(df.get(w)+.5))*2.2*f/(f+1.2*(.25+.75*item.len/mean))
  }
  const latent=item.vec.reduce((s,x,i)=>s+x*signature[i],0)
  return {lexical,latent,rank:.35*lexical/(1+lexical)+.35*latent+.30*item.scores[id]}
 }
}
function signals(q){
 const data=/information|data\b|details|record|profile|identity|documents?|files?|personal|coordinates|location|identifiers?|income|salary|email|phone number|mobile number|addresses|\bpan\b|identification|photos|biometric/i.test(q)
 const permission=/permission|consent|approv|authori[sz]|go.ahead|agree|opt.in|assent|affirmative/i.test(q)
 const storage=/\bstor(?:e|ing|age)|\bke(?:ep|pt)|retain|retention|preserv|database|archiv|remain on|saved|reside|hosted|held|hold\b|persist/i.test(q)
 const categories=/salary|phone number|mobile number|address\b|email|bank|income|\bpan\b|occupation|employment|name\b|biometric|date of birth|identity|location|financial details|identity documents?|identifiers?|transaction history|credit score/i.test(q)
 const withdraw=/withdraw|revok|cancel (?:your )?(consent|permission)|rescind|take back|change your mind|retract|opt out|turn off|revers(?:e|ing)/i.test(q)&&permission
 const incident=/breach|security incident|data leak|hackers?|unauthori[sz]ed (?:access|disclosure)|compromis|cyber.attack|data loss/i.test(q)
 const duration=/period|\b(?:years?|days?|months?|weeks?|hours?)\b|until|duration|long|closure|expiry|indefinite|retention|as needed|as necessary/i.test(q)
 const purpose=/purpose|assess|verify|verif[yi]|eligib|provide|enable|deliver|evaluate|offer|determine|calculat|process|open|underwrit|repayment/i.test(q)
 const choices=/select|choose|opt out|individual|each |specific|certain|particular|separat|optional|categorie|fields|decline|deny|refuse/i.test(q)
 const rights=/exercise.*rights|correct|rectif|rights request|access.*personal data|data principal rights|inspect your/i.test(q)
 // A debt collection partner is a recipient, not an act of data collection.
 const acquisition=q.replace(/\b(?:debt\s+)?collection\s+(?:partners?|agents?|agencies|agency|teams?|vendors?)\b/gi,'')
 const handoff=/\bpass(?:es|ed|ing)?\b.{0,65}\b(?:to|on to)\b/i.test(q)&&data
 // A location can follow "held in" without a separate hosting keyword.
 const located=data&&storage&&!/\b(?:PDF|Excel|Word|January|February|March|April|May|June|July|August|September|October|November|December|English|Hindi|Spanish|French)\b/i.test(q)&&/\b(?:held|stored|hosted|kept|retained|located|resides?)\s+(?:only\s+)?(?:in|within|outside|across)\s+(?:the\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/.test(q)
 const recipient=/\b(?:collection|recovery)\s+(?:agents?|agenc(?:y|ies))\b/i.test(q)&&data&&!/\b(?:internal|in.house|our own)\b/i.test(q)
 const fieldList=/\b(?:fields?|details|information|data)\b.{0,36}\b(?:signup|sign.up|registration|onboarding|required|mandatory)\b|\b(?:registration|signup|mandatory|required|onboarding)\b.{0,30}\b(?:fields?|details|information|data)\b/i.test(q)
 const third=recipient||/third.part|external|partner|vendor|bureaus?|bureaux|outside (?:companies|providers)|other (?:companies|organisations|organizations)|affiliates?|lenders?|processors?/i.test(q)
 return {
 C01:/collect|gather|obtain|captur|acquir|requesting|recording/i.test(acquisition)&&(data||permission)&&!/overdue|instalments?|repayment/i.test(q),
 C02:/contact list|address book|call (?:logs?|history|records?)|telephony|media files|dial[le]|saved contacts|phone.s contacts|device files|handset photos|photo gallery|phonebook/i.test(q)&&!/add our|save our/i.test(q),
 C03:choices&&/consent|information|collection|data\b|categor|field|details|permission/i.test(q)&&!/deny access|decline.*loan application/i.test(q),
 C04:withdraw,
 C05:/delet|eras|forget|wip|remov|purge/i.test(q)&&(data||/account/i.test(q))&&/request|ask|tell us|you (?:can|may)|write|contact|right to|would like to|at your|on demand|want|wish/i.test(q),
 C06:(handoff||/shar|disclos|transfer|send|receive|pass on|\bprovid(?:e|es|ing|ed)\b(?!\s+by\b)(?:(?!\blinks?\s+to\b).){0,100}\bto\b|transmit|release/i.test(q))&&(third||data&&permission)&&!/referral code|interest rate/i.test(q),
 S01:storage&&categories,
 S02:duration&&(!/expiry/i.test(q)||storage||/\b(?:days?|weeks?|months?|years?|until|retention)\b/i.test(q))&&(storage||data||/retention|years? after (?:cessation|termination|closure|maturity)|tenure of (?:the )?relationship/i.test(q))&&!/interest rate|loan term|loan tenure/i.test(q),
 S03:/\buse[ds]?\b|usag|processing|employ|utili[sz]|exploit|purpose/i.test(q)&&(data||/solely|limited to|restricted to|exclusively/i.test(q))&&/only|solely|restrict|limited|exclusiv|never|not |marketing|purposes?|prohibit/i.test(q),
 S04:/destr|delet|eras|purge|wipe|shred|saniti[sz]|overwrit|anonymi[sz]|dispos/i.test(q)&&/secure|method|process|destr|wipe|shred|protocol|permanent|irreversib|overwrit|expir|anonym|saniti[sz]|backup|automati|dispos/i.test(q)&&!/request|ask us|your browser/i.test(q),
 S05:incident,
 S06:located||(storage||/servers?|data cent(?:re|er)s?|hosting/i.test(q))&&/host|server|india|domestic|foreign|overseas|abroad|jurisdiction|united kingdom|united states|germany|australia|canada|ireland|territor|facilities|cent(?:re|er)s?\b|mumbai|chennai|bengaluru|delhi|hyderabad|singapore|residency/i.test(q),
 D01:(fieldList||/(?:you|applicants?|customers?|borrowers?|users?|we|they)\s+(?:(?:must|may|can)\s+)?suppl(?:y|ies|ied)\b|supplied by|collect|process|gather|personal (?:data|information)|obtain|request|capture|provide|include/i.test(q))&&categories,
 D02:purpose&&/loan|account|credit|repayment|service|application|transaction|lending|payment|identity/i.test(q)&&/data|information|details|income|process|eligib|verify|salary|identity|purpose/i.test(q),
 D03:withdraw,D04:rights,D05:/board|regulator/i.test(q)&&/complain|grievance|escalat|appeal|report/i.test(q)
 }
}
const risky=/\b(no|not|never|cannot|without|unless|except|unable|prohibited|outside|mustn.t|can.t|don.t|won.t|neither|ignore|however|but|forbidden|denied|disallowed|impossible|after sharing|may be|irrevocable|overseas|abroad|indefinitely|irrevocably|refused|disabled|unavailable)\b/i
function audit(pages,scope='nbfc'){
 const clauses=segment(pages)
 if(!clauses.length)throw Error('Add readable policy text first.')
 const rank=indexClauses(clauses)
 for(const l of clauses)l.cues=signals(l.quote)
 return (scope==='notice'?notice:rules).map(([id,ref,title,topic,b,c,action])=>{
 const hits=[]
 for(const l of clauses){
   const {quote:q,page,paragraph,offset}=l
   const direct=l.cues[id],score=l.scores[id]
   const {lexical,latent,rank:weight}=rank(l,id)
   // A disposal trigger alone says nothing about how long the record was kept.
   const disposalOnly=id==='S02'&&l.cues.S04&&!/\b(?:retention|retain\w*|days?|months?|weeks?|years?|until|duration|indefinitely)\b/i.test(q)
   const inferred=!disposalOnly&&!direct&&score>.43&&latent>.64&&l.tf.size>=2&&
     !/cash|helpline|passcode|password|loan term|interest rate|referral|decline.*application|debit card|add our|save our|office hours/i.test(q)
   if(!direct&&!inferred)continue
   const uncertain=risky.test(q)||id==='C02'||q.length>750||inferred||!topic.test(q)
   const complete=direct&&topic.test(q)&&b.test(q)&&(!c||c.test(q))&&
     (id!=='C06'||/before|prior/i.test(q))&&
     (id!=='D05'||/complain|grievance/i.test(q))
   if(pages[page-1].slice(offset,offset+q.length)!==q)throw Error('Evidence mismatch')
   hits.push({quote:q,page,paragraph,offset,complete,uncertain,via:inferred?'Model lead':topic.test(q)?'Pattern':'Related wording',score:+score.toFixed(4),bm25:+lexical.toFixed(3),cosine:+latent.toFixed(3),rank:+weight.toFixed(4)})
 }
 hits.sort((a,b)=>Number(b.uncertain)-Number(a.uncertain)||Number(b.complete)-Number(a.complete)||b.rank-a.rank)
 const positive=hits.find(h=>h.complete&&!h.uncertain)
 const negative=hits.find(h=>risky.test(h.quote))
 const conflict=!!(positive&&negative)
 const status=!['notice','nbfc'].includes(scope)?'Out of scope':!hits.length?'Not found':hits.some(h=>h.uncertain)?'Review':positive?'Match':'Partial'
 const reason=conflict?'Possible conflict. Compare the first two excerpts and check whether they concern the same data and conditions.':{'Review':'Check for exceptions, sensitive wording or model-only evidence.','Match':'All selected wording cues occur in a single clause.','Partial':'Related wording found with incomplete cues.','Not found':'No candidate located in this text.','Out of scope':'Choose a supported review.'}[status]
 const evidence=conflict?[negative,positive,...hits.filter(h=>h!==positive&&h!==negative)]:hits
 return {id,ref,title,status,reason,conflict:status==='Review'&&conflict,action,source:scope==='notice'?dpdp:source,phase:scope==='notice'?readiness:'RBI July 2026 snapshot',evidence:status==='Out of scope'?[]:evidence.slice(0,5),candidates:status==='Out of scope'?0:hits.length}
 })
}
if(typeof module!=='undefined')module.exports={audit,rules,notice,classify}
