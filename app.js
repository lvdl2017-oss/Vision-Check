'use strict';
const app=document.querySelector('#app'), KEY='vision-check-v1', BUILD='1.4-r2';
const systems={metric:'Snellen — 6/6',feet:'Snellen — 20/20',decimal:'Decimal',logmar:'LogMAR'};
const levels=[60,36,24,18,12,9,7.5,6,5,4];
const kinds=['near','astig','amsler','color'];
const labels={near:'حدة النظر القريبة',astig:'فحص الانحراف الاسترشادي',amsler:'الرؤية المركزية',color:'تمييز الألوان (نشاط تعليمي)'};
const warning='النتائج استرشادية وغير معايرة سريريًا، ولا تحدد وصفة النظارة. عند استمرار الضبابية راجع اختصاصي البصريات. عند فقدان مفاجئ للرؤية أو تشوه جديد اطلب تقييمًا طبيًا عاجلًا.';
let data={cal:null,records:[],system:'metric'}, session=null, full=null;
try{const old=JSON.parse(localStorage.getItem(KEY));if(old&&Array.isArray(old.records))data={...data,...old};}catch{}
if(!Object.hasOwn(systems,data.system))data.system='metric';
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch{return false}}
function persist(){if(!save())alert('تعذر حفظ البيانات محليًا.');}
function el(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
function num(text){const e=el('bdi',text);e.dir='ltr';return e;}
function btn(text,fn,cls=''){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;}
function screen(title,body){app.replaceChildren();const s=el('section');s.append(el('h2',title));if(body)s.append(el('p',body));app.append(s);window.scrollTo(0,0);return s;}
function back(s){s.append(btn('العودة للرئيسية',()=>{if(session&& !confirm('العودة للرئيسية؟ قد تفقد الفحص الجاري.'))return;home()},'secondary'));}
function viewport(){return {w:innerWidth,dpr:devicePixelRatio,scale:window.visualViewport?.scale||1};}
function valid(){const v=viewport(),c=data.cal;return !!c&&c.w===v.w&&c.dpr===v.dpr&&Math.abs(v.scale-1)<.01&&Number.isFinite(c.pxPerMm)&&c.pxPerMm>0;}
function calibrate(after=home){const s=screen('معايرة الشاشة','اضبط طول الشريط باستخدام مسطرة فعلية حتى يساوي 50 mm. لا تكبّر الصفحة.');const bar=el('div',null,'bar'),r=el('input');r.type='range';r.min=70;r.max=Math.min(300,innerWidth-78);r.step=1;r.value=valid()?data.cal.pxPerMm*50:189;r.setAttribute('aria-label','طول الشريط');const update=()=>bar.style.width=r.value+'px';r.oninput=update;update();s.append(bar,r,btn('تأكيد طول الشريط: 50 mm',()=>{if(Math.abs(viewport().scale-1)>=.01){alert('أعد التكبير إلى الحجم الطبيعي');return;}data.cal={pxPerMm:Number(r.value)/50,...viewport()};persist();after();}));back(s);}
function format(d,system=data.system){const round=(v,n=2)=>String(Number(v.toFixed(n)));if(!(d>0))return '—';switch(system){case 'feet':return '20/'+round(20*d/6,1);case 'decimal':return (6/d).toFixed(2);case 'logmar':return Math.log10(d/6).toFixed(2);default:return '6/'+round(d);}}
function settings(returnTo=home){const s=screen('نظام قياس حدة النظر','يغيّر النظام طريقة عرض النتيجة فقط، وليس القياس أو دقته.');for(const [k,v] of Object.entries(systems)){const l=el('label',null,'option'),r=el('input');r.type='radio';r.name='system';r.value=k;r.checked=data.system===k;r.onchange=()=>{data.system=k;persist();sample.textContent=format(9);};l.append(r,num(v));s.append(l);}const sample=num(format(9));const p=el('p','مثال توضيحي: ');p.append(sample);s.append(p,btn('تم',returnTo));}
function home(){session=null;full=null;const s=screen('ابدأ فحصك','اختبارات استرشادية للرؤية القريبة. لا تستخدم النتائج لتحديد قوة عدسات النظارة.');s.append(btn('فيديو إرشادي',guide,'secondary'),btn('ابدأ الفحص الشامل',()=>beginFull()),btn('معايرة الشاشة',()=>calibrate()),...kinds.map(k=>btn(labels[k],()=>{full=null;start(k)})),btn('سجل الفحوصات',history),btn('إعدادات نظام القياس',()=>settings(),'secondary'),btn('طريقة التثبيت',install,'secondary'));const n=el('section',warning,'notice');app.append(n);}
function beginFull(){full=[];start('near');}
function start(kind){if(kind==='near'&&!valid()){calibrate(()=>start(kind));return;}if(kind==='color'){colorStage();return;}session={kind,eye:0,level:0,attempt:0,correct:0,results:[],wear:'بدون نظارة'};const s=screen('الاستعداد','اجلس بإضاءة جيدة دون انعكاس. قِس المسافة بين العين والشاشة باستخدام مسطرة لتكون 40 cm تقريبًا.');s.append(btn('أستخدم نظارتي المعتادة',()=>{session.wear='بالنظارة';eyeIntro()}),btn('بدون نظارة',eyeIntro));back(s);}
function eyeName(){return session.eye===0?'اليمنى':'اليسرى';}
function eyeIntro(){const s=screen('العين '+eyeName(),'غطِّ العين '+(session.eye===0?'اليسرى':'اليمنى')+' ببطاقة غير شفافة دون الضغط عليها، وحافظ على مسافة 40 سم.');s.append(btn('ابدأ الفحص',()=>session.kind==='near'?near():pattern()));back(s);}
function height(d){return 800*Math.tan((5*d/6)*Math.PI/21600);}
function result(n,limited=false){return {den:n?levels[n-1]:null,limited,status:n?'passed':limited?'unmeasurable':'below_range'};}
function near(){if(!valid()){alert('تغير حجم العرض. أعد المعايرة والفحص من البداية.');session=null;full=null;calibrate();return;}const px=height(levels[session.level])*data.cal.pxPerMm;if(px*devicePixelRatio<10){finishEye(result(session.level,true));return;}const s=screen('العين '+eyeName(),'حدد اتجاه فتحات الرمز E. حافظ على المسافة نفسها.');const a=crypto.getRandomValues(new Uint32Array(1))[0]%4;const t=el('div',null,'target');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 5 5');svg.setAttribute('aria-label','رمز الاختبار');svg.style.cssText=`width:${px}px;height:${px}px;transform:rotate(${[270,0,90,180][a]}deg)`;const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d','M0 0H5V1H1V2H5V3H1V4H5V5H0Z');p.setAttribute('fill','black');svg.append(p);t.append(svg);s.append(t);const c=el('div',null,'choices');let used=false;const once=fn=>()=>{if(used)return;used=true;fn()};['أعلى','يمين','أسفل','يسار'].forEach((v,i)=>c.append(btn(v,once(()=>answer(i===a)))));s.append(c,btn('لا أستطيع تمييز الرمز',once(()=>finishEye(result(session.level))),'secondary'));back(s);}
function answer(ok){session.attempt++;if(ok)session.correct++;if(session.attempt===5){const passed=session.correct>=4;if(!passed||session.level===levels.length-1){finishEye(result(session.level+(passed?1:0)));return;}session.level++;session.attempt=0;session.correct=0;}near();}
function pattern(){const am=session.kind==='amsler';const s=screen(labels[session.kind]+' — '+eyeName(),am?'ركز على النقطة الوسطى ولا تحرك عينيك.':'انظر إلى المركز وقارن وضوح الخطوط.');let lines='';if(am){for(let i=0;i<=20;i++){const p=10+i*12;lines+=`<path d="M${p} 10V250M10 ${p}H250" stroke="black" stroke-width=".8"/>`;}}else{for(let a=0;a<180;a+=15)lines+=`<g transform="rotate(${a} 130 130)"><path d="M127 15V245M130 15V245M133 15V245" stroke="black" stroke-width="1"/></g>`;lines+='<circle cx="130" cy="130" r="12" fill="white"/>'; }const t=el('div',null,'target');t.innerHTML=`<svg viewBox="0 0 260 260" width="100%" style="max-width:300px"><rect width="260" height="260" fill="white"/>${lines}<circle cx="130" cy="130" r="3" fill="black"/></svg>`;s.append(t);let used=false;const opts=am?['الخطوط مستقيمة وواضحة','خطوط متعرجة','مربعات ضبابية','بقع أو أجزاء مفقودة']:['الخطوط متساوية','بعض الخطوط أغمق','بعض الخطوط ضبابية','غير واضحة'];opts.forEach(o=>s.append(btn(o,()=>{if(!used){used=true;finishEye(o)}})));back(s);}
function finishEye(v){session.results.push(v);if(session.eye===0){Object.assign(session,{eye:1,level:0,attempt:0,correct:0});eyeIntro();return;}const r={date:new Date().toISOString(),kind:session.kind,wear:session.wear,right:session.results[0],left:session.results[1],build:BUILD};session=null;store(r);stageResult(r);}
function store(r){data.records.unshift(r);if(full){const i=full.findIndex(x=>x.kind===r.kind);if(i<0)full.push(r);else full[i]=r;}persist();}
function colorStage(){const colors=[['#c62828','أحمر'],['#1565c0','أزرق'],['#2e7d32','أخضر'],['#f9a825','أصفر']];let i=0,correct=0;function step(){if(i===colors.length){const r={kind:'color',date:new Date().toISOString(),result:correct+' من '+colors.length,wear:'نشاط تعليمي',build:BUILD};store(r);if(full)report(full,true);else stageResult(r);return;}const s=screen(labels.color,'لا يكشف هذا النشاط عمى الألوان. اختر اسم اللون الظاهر.');const box=el('div');box.style.cssText='height:140px;border-radius:15px;background:'+colors[i][0];s.append(box);let used=false;colors.forEach(c=>s.append(btn(c[1],()=>{if(used)return;used=true;if(c[1]===colors[i][1])correct++;i++;step()})));back(s);}step();}
function stageResult(r){report([r],false);}
function normalize(v){if(v&&typeof v==='object')return v;const raw=String(v??'لم يُفحص'),m=raw.match(/^6\/(\d+(?:\.\d+)?)(?=\s|$)/);return {den:m?Number(m[1]):null,limited:raw.includes('حد دقة الشاشة'),raw,status:m?'passed':'legacy'};}
function eyeInfo(v){const a=normalize(v);return {score:format(a.den),detail:a.den?Object.keys(systems).map(k=>systems[k]+': '+format(a.den,k)):[],note:a.limited?'حد دقة الشاشة؛ لم تُختبر المستويات الأصغر.':a.den?'مكافئ استرشادي للرؤية القريبة':a.status==='below_range'?'لم يجتز أول مستوى تجريبي':a.status==='unmeasurable'?'تعذر القياس بدقة الشاشة':a.raw||'غير متاح'};}
function row(s,k,v,ltr=false){const r=el('div',null,'report-row');r.append(el('strong',k),ltr?num(v):el('span',v));s.append(r);}
function cardEye(title,v){const a=eyeInfo(v),c=el('div',null,'eye-card');c.append(el('h3',title));const b=num(a.score);b.className='score';c.append(b,el('p',a.note));a.detail.forEach(t=>c.append(num(t)));return c;}
function renderRecord(s,r){s.append(el('h3',labels[r.kind]||r.kind));if(r.kind==='near'){const grid=el('div',null,'eye-grid');grid.append(cardEye('العين اليمنى OD',r.right),cardEye('العين اليسرى OS',r.left));s.append(grid);row(s,'نظام العرض',systems[data.system],true);row(s,'الحدة المرجعية',format(6),true);row(s,'المسافة المطلوبة','40 cm',true);if(r.build!==BUILD)s.append(el('p','نتيجة قديمة قبل تحديث خوارزمية العرض والتحقق؛ يُنصح بإعادة الفحص.','notice'));}else if(r.kind==='color')row(s,'نتيجة النشاط التعليمي',String(r.result??'غير متاح'));else{row(s,'العين اليمنى',String(r.right??'لم يُفحص'));row(s,'العين اليسرى',String(r.left??'لم يُفحص'));}row(s,'حالة النظارة',r.wear||'غير محدد');row(s,'تاريخ الفحص',new Date(r.date).toLocaleString('en-GB',{hour12:false}),true);}
function report(records,all){const snapshot=records.slice();const complete=kinds.every(k=>snapshot.some(r=>r.kind===k));const s=screen(all?(complete?'التقرير الشامل لفحص النظر':'تقرير الفحوصات المنجزة'):'نتيجة الفحص');snapshot.forEach(r=>renderRecord(s,r));if(all&&!complete)kinds.filter(k=>!snapshot.some(r=>r.kind===k)).forEach(k=>row(s,labels[k],'لم يُستكمل'));s.append(el('p',warning),el('p','منشئ ومبرمج لهذا التطبيق/ Ibrahim hasan Soriy','credit'));const redraw=()=>report(snapshot,all);s.append(btn('تغيير نظام القياس',()=>settings(redraw),'secondary'),btn('حفظ التقرير PDF',()=>exportPDF(snapshot,all)),btn('مشاركة التقرير',()=>shareText(snapshot),'secondary'));if(!all&&snapshot.length===1&&snapshot[0].kind!=='color'){const k=kinds[kinds.indexOf(snapshot[0].kind)+1];s.append(btn('المرحلة التالية',()=>{if(!full)full=snapshot.slice();start(k)}),btn('معاينة التقرير الشامل',()=>{if(!full)full=snapshot.slice();report(full,true)},'secondary'));}else if(all&&!complete){s.append(btn('استكمال الفحوصات',()=>{full=snapshot.slice();start(kinds.find(k=>!snapshot.some(r=>r.kind===k)))}));}back(s);}
function history(){const s=screen('سجل الفحوصات','النتائج محفوظة محليًا وقد تُحذف عند مسح بيانات المتصفح.');if(!data.records.length)s.append(el('p','لا توجد نتائج محفوظة.'));data.records.forEach(r=>{renderRecord(s,r);s.append(btn('معاينة وحفظ PDF',()=>report([r],false),'secondary'));});if(data.records.length)s.append(btn('حفظ سجل الفحوصات PDF',()=>exportPDF(data.records,true)),btn('حذف جميع النتائج',()=>{if(confirm('هل تريد حذف جميع النتائج؟')){data.records=[];persist();history();}},'danger'));back(s);}
function guide(){const s=screen('فيديو إرشادي','طريقة الاستعداد قبل الفحص.');const v=el('video');v.src='./guide.mp4';v.controls=true;v.playsInline=true;v.preload='metadata';v.style.cssText='width:100%;border-radius:15px;background:#10364d';v.onerror=()=>s.append(el('p','تعذر تشغيل الفيديو. اجلس باستقامة، استخدم إضاءة جيدة، قس مسافة 40 سم وغطِّ عينًا دون الضغط عليها.'));s.append(v,btn('ابدأ الفحص الشامل',beginFull));back(s);}
function install(){const s=screen('طريقة التثبيت','افتح الموقع في Safari ثم مشاركة ← إضافة إلى الشاشة الرئيسية. على Android اختر تثبيت التطبيق من قائمة المتصفح. يحتاج أول فتح إلى اتصال.');back(s);}
function textLines(records){const out=[];for(const r of records){out.push({text:labels[r.kind]||r.kind,heading:true});if(r.kind==='near'){for(const [title,v] of [['العين اليمنى OD',r.right],['العين اليسرى OS',r.left]]){const a=eyeInfo(v);out.push({text:title,heading:true},{text:a.score,ltr:true,big:true},{text:a.note});a.detail.forEach(text=>out.push({text,ltr:true}));}out.push({text:'الحدة المرجعية: '+ '\u2066'+format(6)+'\u2069'},{text:'المسافة المطلوبة: 40 cm'});if(r.build!==BUILD)out.push({text:'نتيجة قديمة؛ يُنصح بإعادة الفحص.'});}else if(r.kind==='color')out.push({text:'نتيجة النشاط: '+String(r.result??'غير متاح')});else out.push({text:'العين اليمنى: '+String(r.right??'لم يُفحص')},{text:'العين اليسرى: '+String(r.left??'لم يُفحص')});out.push({text:'حالة النظارة: '+(r.wear||'غير محدد')},{text:new Date(r.date).toLocaleString('en-GB',{hour12:false}),ltr:true});}return out;}
async function shareText(records){const text=['VISION CHECK 1.4',...textLines(records).map(x=>x.text),warning].join('\n');try{if(navigator.share)await navigator.share({title:'Vision Check',text});else if(navigator.clipboard)await navigator.clipboard.writeText(text);else alert('المشاركة غير متاحة');}catch(e){if(e.name!=='AbortError')alert('تعذرت المشاركة');}}
// PDF مستقل: ترسم النصوص بالعربية بواسطة Canvas ثم تُضمّن الصفحات كصور JPEG داخل PDF.
function makePDF(images){const enc=new TextEncoder(),chunks=[],offsets=[0];let pos=0;function put(x){const b=typeof x==='string'?enc.encode(x):x;chunks.push(b);pos+=b.length;}function obj(n,parts){offsets[n]=pos;put(n+' 0 obj\n');parts.forEach(put);put('\nendobj\n');}put('%PDF-1.4\n');obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);obj(2,[`<< /Type /Pages /Count ${images.length} /Kids [${images.map((_,i)=>`${3+i*3} 0 R`).join(' ')}] >>`]);images.forEach((im,i)=>{const n=3+i*3,cmd='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';obj(n,[`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`]);obj(n+1,[`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`,im.bytes,'\nendstream']);obj(n+2,[`<< /Length ${enc.encode(cmd).length} >>\nstream\n`,cmd,'endstream']);});const xref=pos;put(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);offsets.slice(1).forEach(n=>put(String(n).padStart(10,'0')+' 00000 n \n'));put(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);return new Blob(chunks,{type:'application/pdf'});}
function pdfImages(records,all){const W=1240,H=1754,M=80,images=[];let c,ctx,y;function page(){c=document.createElement('canvas');c.width=W;c.height=H;ctx=c.getContext('2d');if(!ctx)throw Error('Canvas');ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.fillStyle='#10364d';ctx.fillRect(0,0,W,160);ctx.fillStyle='#fff';ctx.font='bold 44px Arial';ctx.textAlign='center';ctx.direction='rtl';ctx.fillText('فحص النظر',W/2,66);ctx.direction='ltr';ctx.font='30px Arial';ctx.fillText('VISION CHECK 1.4',W/2,120);y=220;}
function close(){ctx.direction='rtl';ctx.textAlign='center';ctx.font='24px Arial';ctx.fillStyle='#64748b';ctx.fillText('منشئ ومبرمج لهذا التطبيق',W/2,H-105);ctx.direction='ltr';ctx.fillText('Ibrahim hasan Soriy  •  '+(images.length+1),W/2,H-65);const bytes=Uint8Array.from(atob(c.toDataURL('image/jpeg',.94).split(',')[1]),x=>x.charCodeAt(0));images.push({w:W,h:H,bytes});}
function line(item){const size=item.big?50:item.heading?36:30,step=size+18;const font=(item.heading||item.big?'bold ':'')+size+'px Arial';ctx.font=font;const words=String(item.text).split(/\s+/);let text='';const lines=[];for(const word of words){const next=text?text+' '+word:word;if(text&&ctx.measureText(next).width>W-2*M){lines.push(text);text=word;}else text=next;}if(text)lines.push(text);if(item.heading&&y+step*3>H-160){close();page();}for(const l of lines){if(y+step>H-160){close();page();}ctx.font=font;ctx.direction=item.ltr?'ltr':'rtl';ctx.textAlign=item.ltr?'left':'right';ctx.fillStyle=item.big?'#166b68':'#10364d';ctx.fillText(l,item.ltr?M:W-M,y);y+=step;}if(item.heading)y+=8;}
page();line({text:all?'تقرير الفحوصات':'نتيجة الفحص',heading:true});textLines(records).forEach(line);if(all)kinds.filter(k=>!records.some(r=>r.kind===k)).forEach(k=>line({text:labels[k]+': لم يُستكمل'}));line({text:warning});close();return images;}
function exportPDF(records,all){try{const blob=makePDF(pdfImages(records,all));const file=new File([blob],'Vision-Check-Report.pdf',{type:'application/pdf'});if(navigator.canShare?.({files:[file]})){navigator.share({files:[file],title:'Vision Check'}).catch(e=>{if(e.name!=='AbortError')download(blob);});}else download(blob);}catch(e){alert('تعذر إنشاء PDF. جرّب من Safari.');}}
function download(blob){const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='Vision-Check-Report.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
document.querySelector('header small').textContent='VISION CHECK · 1.4';home();if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});

/* VISION CHECK 1.4 — Simplified Scale Update */

systems.simple = 'المبسّط من 6';

// اعتماد النظام المبسط عند التحديث لأول مرة
if (!data.displayPreferenceV2) {
    data.system = 'simple';
    data.displayPreferenceV2 = true;
}

// التحقق من نظام العرض
if (!Object.hasOwn(systems, data.system)) {
    data.system = 'simple';
}

// تحويل نتائج الفحص
format = function(d, system = data.system) {

    if (!Number.isFinite(d) || d <= 0) {
        return '—';
    }

    const round = (v, n = 2) =>
        String(Number(v.toFixed(n)));

    switch (system) {

        case 'simple':
            return round(36 / d, 1) + '/6';

        case 'feet':
            return '20/' + round(20 * d / 6, 1);

        case 'decimal':
            return (6 / d).toFixed(2);

        case 'logmar':
            return Math.log10(d / 6).toFixed(2);

        default:
            return '6/' + round(d);
    }
};

// إعدادات نظام القياس
settings = function(returnTo = home) {

    const s = screen(
        'نظام قياس حدة النظر',
        'اختر طريقة عرض النتائج. النظام المبسط عرض تقريبي غير قياسي طبيًا، ولا يغير دقة الفحص.'
    );

    const order = [
        'simple',
        'metric',
        'feet',
        'decimal',
        'logmar'
    ];

    const sample = num(format(9));

    for (const key of order) {

        const label = el('label', null, 'option');
        const radio = el('input');

        radio.type = 'radio';
        radio.name = 'system';
        radio.value = key;
        radio.checked = data.system === key;

        radio.onchange = () => {

            data.system = key;
            persist();

            sample.textContent = format(9);
        };

        label.append(
            radio,
            key === 'simple'
                ? el('span', systems[key])
                : num(systems[key])
        );

        s.append(label);
    }

    const p = el('p', 'مثال توضيحي: ');

    p.append(sample);

    s.append(
        p,
        btn('حفظ والعودة', returnTo)
    );
};

// تحديث عرض النتائج والتقارير
const originalEyeInfo = eyeInfo;

eyeInfo = function(v) {

    const info = originalEyeInfo(v);
    const a = normalize(v);

    info.score = format(a.den);

    info.detail = a.den
        ? ['metric', 'feet', 'decimal', 'logmar']
            .map(key =>
                systems[key] + ': ' +
                format(a.den, key)
            )
        : [];

    if (a.den && data.system === 'simple') {
        info.note +=
            ' — عرض مبسط تقريبي غير قياسي طبيًا';
    }

    return info;
};

// تحديث نظام العرض في التقرير والمشاركة
const originalTextLines = textLines;

textLines = function(records) {

    const lines = originalTextLines(records);

    return [
        {
            text: 'نظام عرض حدة النظر: ' +
                systems[data.system]
        },
        ...lines
    ];
};

// تحديث الصفحة الرئيسية
home = function() {

    session = null;
    full = null;

    const s = screen(
        'ابدأ فحصك',
        'اختبارات استرشادية للرؤية القريبة. لا تستخدم النتائج لتحديد قوة عدسات النظارة.'
    );

    const scale = el('div', null, 'eye-card');

    scale.append(
        el('h3', 'نظام القياس الحالي'),
        num(format(6)),
        el('p', systems[data.system]),
        btn(
            'تغيير نظام القياس',
            () => settings(home),
            'secondary'
        )
    );

    s.append(
        scale,

        btn('فيديو إرشادي', guide, 'secondary'),

        btn('ابدأ الفحص الشامل', beginFull),

        btn('معايرة الشاشة', () => calibrate()),

        ...kinds.map(k =>
            btn(labels[k], () => {
                full = null;
                start(k);
            })
        ),

        btn('سجل الفحوصات', history),

        btn('طريقة التثبيت', install, 'secondary')
    );

    app.append(
        el('section', warning, 'notice')
    );
};

// حفظ الإعدادات دون حذف النتائج السابقة
save();

// تشغيل الواجهة المحدثة
home();
