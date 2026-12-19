import {makeRig} from './mechanism.js'
const github='https://github.com/Rana-Tigrina/',mail='munawwar9022@gmail.com'
const projects=[
 {name:'UrjaLens',section:'Energy',title:'UrjaLens',fig:'Tariff audit',bg:'#f6efe4',
  text:'UrjaLens recalculates charges on a Delhi electricity bill and links each difference to the tariff rule behind it.',
  tags:'Python · LangGraph · ChromaDB · FastAPI',repo:'UrjaLens-AI-Electricity-Bill-Auditor-for-Indian-MSMEs',
  details:[
   ['Read the bill','A user checks the extracted meter and demand values against the original page. The main workflow covers standard BRPL industrial kVAh bills in Delhi.'],
   ['Keep the arithmetic exact','Python recalculates supported charges and rounds each line to paise. The comparison covers energy, fixed demand, excess demand and summer time-of-day adjustments. Taxes and unsupported charges stay outside the comparison.'],
   ['Trace the difference','LangGraph coordinates the calculation and retrieves relevant rules from ChromaDB. The report links each finding to a source. A language model can explain a rule, but it never calculates the amount.']]},
 {name:'Claimline',title:'Claimline',section:'Healthcare',fig:'Payment review',bg:'#eef0ef',
  text:'Trace a healthcare payment back to the claim, the contract and the rate that applied on the day of care.',
  tags:'Python · Contract extraction · Reconciliation',repo:'AI-healthcare-claims-auditor',demo:'https://ai-healthcare-claims-auditor.vercel.app/#guide',
  details:[['Compare one service at a time','An agreement can change the price of one service while leaving a neighbouring line untouched. Claimline pairs each clause with a schedule row, date and service setting.'],
  ['Keep both discrepancies','In the synthetic demo, one service has a $7 excess and another has a $24.80 shortfall. A single net total would hide one of the questions the reviewer needs to ask.'],
  ['Keep the examiner involved','The workspace separates screening, rate approval and payment investigation. Reviewers can inspect the source document before using a rate. The public demo uses synthetic data.']]},
 {name:'Document Q&A',title:'Document<br>Q&amp;A',section:'Retrieval',fig:'Source extraction',bg:'#edf1f6',
  text:'Ask a question across scans, tables and web pages. Open the passage the answer came from.',
  tags:'Docling · RapidOCR · BM25 · ChromaDB',repo:'Multimodal-QnA-Rag',
  details:[['Read locally','I use Docling and RapidOCR to extract text and layout on the device. A document can be a scanned page, a table or an image.'],
  ['Search twice','A keyword search preserves exact names and numbers. A vector search catches related wording. Reciprocal rank fusion combines the two ranked lists before the model sees the evidence.'],
  ['Choose where inference runs','The same retrieval pipeline supports local inference through llama.cpp and cloud inference through Groq. Readers can open the source excerpt and check the answer.']]},
 {name:'Therapy Notes',title:'Therapy<br>Notes',section:'Speech',fig:'Speech analysis',bg:'#f6ece7',
  text:'Therapy Notes transcribes a recorded session and drafts notes for a clinician to check against the transcript.',
  tags:'Python · Flask · Speech recognition · Gemma',repo:'AI-Therpy-Notes-Maker',
  details:[['Start with speech','The tool accepts recorded sessions and microphone input. A local speech pipeline and a hosted recogniser support different deployment environments.'],
  ['Preserve the transcript','The transcription stage runs separately from note generation so a clinician can revisit what was actually said.'],
  ['Check the draft','A synthesis step organises the session into a structured note. A separate verification pass checks the draft before clinical review.']]},
 {name:'Civic RTI',title:'Civic RTI',section:'Public services',fig:'Request drafting',bg:'#f5f0e6',
  text:'Turn a civic complaint into a request for public records or a first appeal. Drafting runs locally.',
  tags:'Python · BM25 · SQLite · Rule engine',repo:'RTI-RAG',
  details:[['From complaint to record','A resident describes a broken streetlight or a water outage. The tool classifies the issue and chooses a template for the relevant records.'],
  ['Use predictable rules','I used explicit routing tables for supported cities and BM25 to find relevant references in a local SQLite collection. This path runs without an external language model.'],
  ['Leave gaps visible','When an officer or address is unknown, the draft contains an explicit placeholder. The applicant reviews it before filing.']]}
]
const sections=[
 {name:'Home',title:'Munawwar<br>Malook',section:'AI Engineer &nbsp; <em>/</em> &nbsp; Delhi, India',fig:'Optical assembly',bg:'#f3f2ee',text:'I build AI systems that turn documents and speech into answers people can verify.'},
 ...projects,
 {name:'Profile',title:'Experience',section:'Profile &nbsp; <em>/</em> &nbsp; IIT Madras',fig:'Focus stack',bg:'#ebeff1',text:'I work on Pulse at Uncia Technologies. Previously I built clinical language tools at Jan Elaaj and an agent editor at Qapp.ai.',tags:'Applied AI · Retrieval · Speech · Automation'},
 {name:'Contact',title:'Let’s work<br>together',section:'Contact &nbsp; <em>/</em> &nbsp; Delhi, India',fig:'Signature',bg:'#f5f1eb',text:'Have a project in mind? Send me the problem you’re working on.'}
]
const jobs=[
 ['Uncia Technologies','AI Developer','Nov 2026 – Present','I build Pulse, an internal AI system for automating workflows. I test requirements in daily demos with leadership and ship changes weekly.'],
 ['Jan Elaaj','AI Engineer','Dec 2024 – Jul 2025','I used BioClinicalBERT for symptom extraction and built a retrieval pipeline with Pinecone to bring context from previous sessions into conversations.'],
 ['Qapp.ai','AI Engineer Intern','Jun – Sep 2024','I built a visual editor for connecting language models and tools, alongside APIs for video interview analysis.']
]
const $=id=>document.getElementById(id),clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x))
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5H19V19"/></svg>'
const link=(url,title,cls='line')=>'<a class="'+cls+'" href="'+url+'" target="_blank" rel="noopener">'+title+' ↗</a>'
const button=(id,text,cls='cta')=>'<button class="'+cls+'" data-panel="'+id+'">'+text+(cls==='cta'?arrow:'')+'</button>'
const fmt=n=>String(n).padStart(2,'0')
const panel=$('side'),main=$('content')
let section=-1,rig,span=innerHeight,target=0,scroll=0,last=performance.now(),dirty=true,travel=null,scrollEnd=0
const motion=matchMedia('(prefers-reduced-motion: reduce)')
motion.addEventListener('change',()=>{dirty=true;aim.x=aim.y=mouse.x=mouse.y=0})
let touching=false, direction=0, shortcut=null
const nav=sections.map((s,i)=>{
 const b=document.createElement('button');b.title=s.name;b.dataset.go=i;b.setAttribute('aria-label',s.name)
 $('ruler').append(b);return b
})
function show(i){
 const s=sections[i]
 if(i===section)return
 section=i
 const cta=i===0?'<button class="cta" data-go="1">Explore work '+arrow+'</button>'+button('profile','About me','line'):
 i===6?button('profile','Full profile')+'<button class="line" data-go="7">Contact ↗</button>':
 i===7?'<a class="cta" href="mailto:'+mail+'">Email me '+arrow+'</a><button class="line" id="copy">Copy address</button>':
 button(i,'View project')+link(github+s.repo,'GitHub')
 const title=s.title+(i===5||i===6?'':'<span class="dot">.</span>')
 main.innerHTML='<div class="micro eyebrow">'+(s.repo?fmt(i)+' / 05 &nbsp;&nbsp; '+s.section:s.section)+'</div><h1 class="'+(i>0?'compact':'')+'">'+title+'</h1><p>'+s.text+'</p>'+(s.tags||i===7?'<div class="tags">'+(s.tags||mail)+'</div>':'')+'<div class="actions">'+cta+'</div>'
 $('specName').textContent='Fig. '+fmt(i+1)+'    /    '+s.fig
 $('at').textContent=fmt(i+1)
 $('hint').textContent=i===7?'Back to top':i===0?'Scroll to explore':'Next section'
 $('next').setAttribute('aria-label',$('hint').textContent)
 $('next').querySelector('svg').style.transform=i===7?'rotate(180deg)':''
 nav.forEach((b,j)=>b.setAttribute('aria-current',j===i))
}
function openPanel(key){
 clearTimeout(scrollEnd)
 if(ambience)ambience.gain.setTargetAtTime(0,audio.currentTime,.1)
 let content='',title=''
 if(key==='index'||key==='work'){
   title=key==='work'?'Selected projects':'Portfolio index'
   sections.forEach((s,i)=>{
    if(key==='work'&&!s.repo)return
    content+='<button class="row" data-go="'+i+'"><span class="micro">'+fmt(key==='work'?i:i+1)+'</span>'+s.name+'<span>↗</span></button>'
   })
   content+='<div class="actions">'+button('profile','Experience & skills','line')+link(github,'GitHub')+'<a href="mailto:'+mail+'">Email ↗</a></div>'
 }else if(key==='profile'){
   title='Profile'
   content='<h2>Mohammad<br>Munawwar Malook</h2><p>AI engineer based in Delhi, India. I graduated from IIT Madras in 2025 with a BS in Data Science and Applications.</p>'
   for(const [company,job,date,text] of jobs)content+='<h3>'+company+'</h3><p class="dates">'+job+' · '+date+'</p><p>'+text+'</p>'
   content+='<h3>Technical skills</h3><p>Python, SQL, R, PyTorch, scikit-learn, LangGraph, LangChain, Docling, RapidOCR, Pinecone, ChromaDB, FastAPI, Flask and Docker.</p><h3>Research</h3><p>Beyond Words — Multimodal Approach to Teletherapy Using Eye Gaze and Facial Expressions</p><p class="dates">Taylor & Francis · Published</p><p>The Impact of AI Educational Tools on Cognitive Processes — A Systematic Review</p><p class="dates">ICSCCC · Accepted</p><div class="actions">'+link(github,'GitHub')+link('https://www.linkedin.com/in/md-munawwar-malook-6a310a434','LinkedIn')+'<a class="line" href="mailto:'+mail+'">Email ↗</a></div>'
 }else{
   const s=sections[Number(key)]
   title='Project '+fmt(Number(key))+'   /   '+s.section
   content='<h2>'+s.name+'</h2><p>'+s.text+'</p><div class="tags">'+s.tags+'</div>'
   for(const [head,p] of s.details)content+='<h3>'+head+'</h3><p>'+p+'</p>'
   content+='<div class="actions">'+link(github+s.repo,'View code','cta')+(s.demo?link(s.demo,'Guided demo'):'')+button('work','All work','line')+'</div>'
 }
 $('label').textContent=title;$('inside').innerHTML=content;panel.scrollTop=0
 if(!panel.open)panel.showModal()
 $('close').focus()
}
$('work').onclick=()=>openPanel('work');$('menu').onclick=()=>openPanel('index')
$('close').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.go!==undefined)go(+b.dataset.go)
 if(b.dataset.panel)openPanel(b.dataset.panel)
 if(b.id==='copy'){
   try{await navigator.clipboard.writeText(mail);b.textContent='Copied ✓'}catch{b.textContent=mail;b.closest('.actions').style.flexWrap='wrap'}
 }
})
let audio,mix,ambience,filter,lastNote=0
function tick(p,v){
 if(!audio||!enabled||panel.open)return
 const n=audio.currentTime
 const speed=clamp(Math.abs(v)*.82)
 ambience.gain.setTargetAtTime(speed*.135,n,.075)
 filter.frequency.setTargetAtTime(180+speed*1380,n,.088)
 if(lastNote!==Math.round(p*12)){
   lastNote=Math.round(p*12)
   const snap=lastNote%12===0
   for(const h of snap?[1,1.5,2]:[1]){
    const osc=audio.createOscillator(),g=audio.createGain()
    osc.frequency.value=(snap?164.81:620+lastNote%5*54)*h
    osc.frequency.exponentialRampToValueAtTime(osc.frequency.value*(snap?.985:.37),n+.055)
    g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(snap?.095:.056,n+.004)
    g.gain.exponentialRampToValueAtTime(.0001,n+(snap?1:.048));osc.connect(g);g.connect(mix);osc.start(n);osc.stop(n+1.1)
   }
 }
}
let enabled=false
if(!window.AudioContext)$('audio').hidden=true
$('audio').onclick=()=>{
 if(!audio){
   audio=new AudioContext();mix=audio.createGain();mix.connect(audio.destination)
   const buf=audio.createBuffer(1,2*audio.sampleRate,audio.sampleRate),a=buf.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
   const src=audio.createBufferSource();src.buffer=buf;src.loop=true
   filter=audio.createBiquadFilter();filter.type='bandpass';filter.Q.value=.55
   ambience=audio.createGain();ambience.gain.value=0
   src.connect(filter);filter.connect(ambience);ambience.connect(mix);src.start()
 }
 audio.resume();enabled=!enabled;lastNote=-1
 mix.gain.setTargetAtTime(enabled?.5:0,audio.currentTime,.04)
 $('audioText').textContent=enabled?'Sound on':'Sound off';$('audio').setAttribute('aria-pressed',enabled)
 dirty=true
}
function go(n,settle=false){
 panel.close()
 clearTimeout(scrollEnd)
 const to=clamp(n,0,7), distance=Math.abs(scroll-to)
 travel=shortcut=null
 if(motion.matches||distance<.02){window.scrollTo(0,to*span);scroll=target=to;dirty=true;return}
 // Index links make a single transformation between the chosen endpoints.
 if(!settle&&distance>1.05&&section!==to)shortcut={from:section,to,f:0}
 travel={from:scroll,to,start:performance.now(),len:settle?160+Math.min(1870,1520*distance):1990}
}
$('next').onclick=()=>go((section+1)%8)
function cancel(){
 if(shortcut){
   scroll=target=shortcut.f<.5?shortcut.from:shortcut.to
   window.scrollTo(0,scroll*span)
 }
 travel=shortcut=null;clearTimeout(scrollEnd)
}
function settle(){
 clearTimeout(scrollEnd)
 if(touching||panel.open||travel||motion.matches)return
 const near=Math.round(target), gap=target-near
 const next=Math.abs(gap)>.115&&Math.sign(gap)===direction?near+direction:near
 if(Math.abs(gap)>.001)scrollEnd=setTimeout(()=>go(next,true),230)
}
addEventListener('wheel',()=>{if(travel)cancel()},{passive:true})
addEventListener('touchstart',()=>{touching=true;cancel()},{passive:true})
for(const name of ['touchend','touchcancel'])addEventListener(name,()=>{touching=false;settle()},{passive:true})
addEventListener('keydown',e=>{
 if(panel.open||e.metaKey||e.ctrlKey||e.altKey)return
 if(['ArrowDown','ArrowRight','PageDown','ArrowLeft','ArrowUp','PageUp','Home','End'].includes(e.key)){
   e.preventDefault()
   const dir=['ArrowDown','ArrowRight','PageDown'].includes(e.key)?1:-1
   if(e.shiftKey&&e.key.startsWith('Arrow')&&!motion.matches){
     cancel();scroll=target=clamp((Math.round(scroll*20)+dir)/20,0,7)
     window.scrollTo(0,target*span);dirty=true;return
   }
   if(!e.repeat)go(e.key==='Home'?0:e.key==='End'?7:section+dir)
 }
})
addEventListener('scroll',()=>{
 if(travel||panel.open)return
 const y=clamp(scrollY/span,0,7)
 if(Math.abs(y-target)<.51/span)return
 direction=Math.sign(y-target);target=y
 settle()
},{passive:true})
function size(){
 const n=span?target:0
 span=Math.max(240,Math.round(innerHeight*.84/20)*20)
 $('scroll').style.height=(span*7+innerHeight)+'px'
 window.scrollTo(0,n*span)
 rig?.resize();dirty=true
}
const aim={x:0,y:0},mouse={x:0,y:0}
addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||motion.matches)return
 aim.x=e.clientX/innerWidth-.64;aim.y=e.clientY/innerHeight-.42
})
addEventListener('resize',size)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&ambience)ambience.gain.setTargetAtTime(0,audio.currentTime,.1)
})
function paint(ms){
 requestAnimationFrame(paint)
 if(panel.open||document.hidden)return
 if(!dirty&&!travel&&scroll===target&&Math.abs(aim.x-mouse.x)+Math.abs(aim.y-mouse.y)<.005&&ms-last<31)return
 const dt=clamp((ms-last)/1000,0,.066);last=ms
 let old=scroll
 if(travel){
   const u=clamp((ms-travel.start)/travel.len)
   const curve=.32*u+.68*u*u*(3-2*u)+.075*Math.sin(Math.PI*2*u)
   scroll=target=travel.from+(travel.to-travel.from)*curve
   window.scrollTo(0,target*span)
   if(shortcut)shortcut.f=curve
   if(u>=1)travel=shortcut=null
 }else{const d=target-scroll,limit=dt*Math.max(.895,Math.abs(d)*1.5);scroll+=clamp(d*(1-Math.exp(-dt*6.9)),-limit,limit)}
 const velocity=(scroll-old)/Math.max(.005,dt)
 if(Math.abs(target-scroll)<.0001)scroll=target
 tick(shortcut?shortcut.f:scroll,velocity)
 if(!dirty&&motion.matches&&old===scroll)return
 dirty=false
 mouse.x+=(aim.x-mouse.x)*(1-Math.exp(-dt*4.8));mouse.y+=(aim.y-mouse.y)*(1-Math.exp(-dt*4.8))
 const val=motion.matches?Math.round(scroll):scroll
 const state=rig?.draw(val,ms*.001,mouse,velocity,motion.matches,shortcut)
 const p=state?.p??shortcut?.f??val,b=state?.burst??0
 const idx=shortcut?(p<.5?shortcut.from:shortcut.to):clamp(Math.round(p),0,7),dist=p-Math.round(p),opacity=clamp(1-Math.abs(dist)*4.6)
 show(idx)
 document.documentElement.style.setProperty('--bg',sections[idx].bg)
 document.documentElement.style.setProperty('--wash',b*.056)
 document.documentElement.style.setProperty('--chrome',clamp(1.86-b*3.55))
 document.documentElement.style.setProperty('--shade',clamp((b-.58)*2.38)**3)
 main.style.opacity=opacity;main.style.pointerEvents=opacity<.15?'none':'auto'
 main.inert=opacity<.15
 main.style.transform='translateY(calc(-50% - '+(dist*132)+'px))'
 $('calibration').style.opacity=.36*opacity
 $('spec').style.opacity=opacity
 $('floor').style.opacity=1-b
}
history.scrollRestoration='manual'
size();show(0)
makeRig($('lens')).then(result=>{rig=result}).catch(e=>{
 console.error(e);$('fallback').hidden=false;$('lens').hidden=true;$('spec').hidden=true
}).finally(()=>{$('loading').hidden=true;requestAnimationFrame(paint)})
