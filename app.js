'use strict';
const app=document.querySelector('#app'); const key='vision-check-v1'; let data={cal:null,records:[]}; try{const d=JSON.parse(localStorage.getItem(key));if(d&&Array.isArray(d.records))data=d}catch{}; let session=null; const dirs=['أعلى','يمين','أسفل','يسار'];const sizes=[8,6,4.5,3.3,2.5,1.8,1.3,1]; const viewport=()=>({w:innerWidth,dpr:devicePixelRatio,scale:visualViewport?.scale||1});const valid=()=>data.cal&&data.cal.w===innerWidth&&data.cal.dpr===devicePixelRatio&&Math.abs((visualViewport?.scale||1)-1)<.01; function save(){try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}}function btn(t,f,cls=''){const b=document.createElement('button');b.textContent=t;b.className=cls;b.onclick=f;return b}function screen(title,body=''){app.innerHTML='';const s=document.createElement('section');const h=document.createElement('h2');h.textContent=title;s.append(h);if(body){const p=document.createElement('p');p.textContent=body;s.append(p)}app.append(s);return s}function back(s){s.append(btn('العودة للرئيسية',home,'secondary'))}function home(){session=null;const s=screen('ابدأ فحصك','اختبارات استرشادية للرؤية. لا تستخدم النتائج لتحديد وصفة نظارة أو تأجيل الرعاية الطبية.');s.append(btn('معايرة الشاشة',calibrate),btn('فحص حدة النظر القريبة',()=>start('near')),btn('فحص الانحراف',()=>start('astig')),btn('الرؤية المركزية',()=>start('amsler')),btn('تمييز الألوان (نشاط غير تشخيصي)',color),btn('سجل الفحوصات',history),btn('طريقة التثبيت',install,'secondary'));const n=document.createElement('section');n.className='notice';n.textContent='إذا حدث فقدان مفاجئ للرؤية أو تشوه جديد أو ألم شديد في العين، اطلب رعاية طبية عاجلة.';app.append(n)}
function calibrate(){const s=screen('معايرة الشاشة','استخدم مسطرة فعلية واضبط طول الشريط حتى يساوي 50 mm. لا تكبّر الصفحة. أعد المعايرة عند تغيير اتجاه الهاتف أو حجم العرض.');const bar=document.createElement('div');bar.className='bar';const r=document.createElement('input');r.type='range';r.min=70;r.max=Math.min(300,innerWidth-78);r.step=1;r.value=189;r.setAttribute('aria-label','طول الشريط');const update=()=>bar.style.width=r.value+'px';r.oninput=update;update();s.append(bar,r,btn('تأكيد أن الطول 50 mm',()=>{if(Math.abs((visualViewport?.scale||1)-1)>.01){alert('أعد التكبير إلى الحجم الطبيعي');return}data.cal={pxPerMm:Number(r.value)/50,...viewport()};const ok=save();home();if(!ok)alert('تعذر حفظ المعايرة بشكل دائم.')}));back(s)}
function start(kind){if(kind==='near'&&!valid()){calibrate();return}session={kind,eye:0,level:0,attempt:0,correct:0,results:[],wear:'بدون نظارة'};const s=screen('الاستعداد','اجلس في إضاءة جيدة. ضع الهاتف على بعد 40 cm تقريبًا. غطِّ العين الأخرى دون الضغط عليها.');s.append(btn('أستخدم نظارتي المعتادة',()=>{session.wear='بالنظارة';eyeIntro()}),btn('بدون نظارة',eyeIntro));back(s)}function eyeName(){return session.eye===0?'اليمنى':'اليسرى'}function eyeIntro(){const s=screen('العين '+eyeName(),'غطِّ العين '+(session.eye===0?'اليسرى':'اليمنى')+' دون الضغط عليها. حافظ على المسافة نفسها.');s.append(btn('ابدأ',()=>session.kind==='near'?near():pattern()));back(s)}
function near(){if(!valid()){alert('تغير حجم العرض. أعد المعايرة والفحص.');calibrate();return}const s=screen('العين '+eyeName(),'حدد اتجاه فتحات الرمز E. المستوى '+(session.level+1)+' من '+sizes.length);const a=crypto.getRandomValues(new Uint32Array(1))[0]%4;const px=sizes[session.level]*data.cal.pxPerMm;const t=document.createElement('div');t.className='target';t.innerHTML=`<svg aria-label="رمز الاختبار" viewBox="0 0 5 5" style="width:${px}px;height:${px}px;transform:rotate(${[270,0,90,180][a]}deg)"><path fill="black" d="M0 0H5V1H1V2H5V3H1V4H5V5H0Z"/></svg>`;s.append(t);const c=document.createElement('div');c.className='choices';dirs.forEach((d,i)=>c.append(btn(d,()=>answer(i===a))));s.append(c,btn('لا أستطيع تمييز الرمز',()=>answer(false),'secondary'));back(s)}function answer(ok){if(ok)session.correct++;session.attempt++;if(session.attempt===3){if(session.correct<2||session.level===sizes.length-1){const passed=session.correct>=2?session.level+1:session.level;finishEye('اجتاز '+passed+' من '+sizes.length+' مستويات تجريبية');return}session.level++;session.attempt=0;session.correct=0}near()}
function pattern(){const am=session.kind==='amsler';const s=screen((am?'الرؤية المركزية':'الانحراف')+' — '+eyeName(),am?'ركز على النقطة الوسطى دون تحريك عينيك.':'انظر إلى المركز وقارن وضوح الخطوط.');let lines='';if(am){for(let i=0;i<=20;i++){let p=10+i*12;lines+=`<path d="M${p} 10V250M10 ${p}H250" stroke="black" stroke-width=".8"/>`}}else{for(let a=0;a<180;a+=15)lines+=`<g transform="rotate(${a} 130 130)"><path d="M127 15V245M130 15V245M133 15V245" stroke="black" stroke-width="1"/></g>`;lines+='<circle cx="130" cy="130" r="12" fill="white"/>'}const t=document.createElement('div');t.className='target';t.innerHTML=`<svg viewBox="0 0 260 260" width="100%" style="max-width:300px"><rect width="260" height="260" fill="white"/>${lines}<circle cx="130" cy="130" r="3" fill="black"/></svg>`;s.append(t);const opts=am?['الخطوط مستقيمة وواضحة','خطوط متعرجة','مربعات ضبابية','بقع أو أجزاء مفقودة']:['الخطوط متساوية','بعض الخطوط أغمق','بعض الخطوط ضبابية','غير واضحة'];opts.forEach(o=>s.append(btn(o,()=>finishEye(o))));back(s)}function finishEye(v){session.results.push(v);if(session.eye===0){session.eye=1;session.level=0;session.attempt=0;session.correct=0;eyeIntro();return}const record={date:new Date().toISOString(),kind:session.kind,wear:session.wear,right:session.results[0],left:session.results[1]};data.records.unshift(record);const ok=save();const s=screen('نتيجة الفحص',label(record.kind)+' — '+record.wear);showRecord(s,record);const p=document.createElement('p');p.textContent='هذه نتيجة وصفية غير معايرة سريريًا. لا تمثل نسبة قوة النظر أو درجة الانحراف. عند اختلاف الرؤية أو استمرار الضبابية راجع اختصاصي البصريات.';s.append(p);if(record.kind==='amsler'&&[record.right,record.left].some(v=>v!=='الخطوط مستقيمة وواضحة')){const n=document.createElement('p');n.textContent='إذا كانت التغيرات جديدة أو مفاجئة اطلب تقييمًا طبيًا عاجلًا.';s.append(n)}if(!ok)s.append(document.createTextNode('تعذر الحفظ المحلي الدائم.'));s.append(btn('طباعة / حفظ PDF',()=>print(),'secondary'));back(s)}function label(k){return {near:'حدة النظر القريبة',astig:'الانحراف',amsler:'الرؤية المركزية'}[k]||k}function showRecord(s,r){const p=document.createElement('p');p.textContent='اليمنى: '+r.right+' | اليسرى: '+r.left+' | '+new Date(r.date).toLocaleString('ar-AE');s.append(p)}function history(){const s=screen('سجل الفحوصات','النتائج محفوظة على هذا الجهاز فقط وقد تُحذف عند مسح بيانات المتصفح.');data.records.forEach(r=>{const h=document.createElement('h3');h.textContent=label(r.kind)+' — '+r.wear;s.append(h);showRecord(s,r)});if(!data.records.length)s.append(document.createTextNode('لا توجد نتائج محفوظة.'));s.append(btn('طباعة / حفظ PDF',()=>print(),'secondary'),btn('حذف جميع النتائج',()=>{if(confirm('هل تريد حذف جميع النتائج؟')){data.records=[];save();history()}},'danger'));back(s)}function color(){const s=screen('تمييز الألوان','نشاط تعليمي فقط، لا يكشف عمى الألوان. تتأثر الألوان بإعدادات الشاشة.');const t=document.createElement('div');t.style.cssText='height:100px;background:#3478bc;border-radius:15px';s.append(t);['أحمر','أزرق','أخضر'].forEach(x=>s.append(btn(x,()=>{alert(x==='أزرق'?'الإجابة توافق اللون المعروض.':'اللون المعروض أزرق. لا تستنتج تشخيصًا من النشاط.');home()})));back(s)}function install(){const s=screen('تثبيت التطبيق','بعد نشر الملفات على HTTPS، افتح الرابط في Safari ثم مشاركة ← إضافة إلى الشاشة الرئيسية ← فتح كتطبيق ويب (إن ظهر الخيار). على Android استخدم قائمة المتصفح ← تثبيت التطبيق. يحتاج أول فتح إلى اتصال.');back(s)}home();if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});

// Vision Check 1.1
let fullExam = null;

const originalHome = home;
home = function () {
  fullExam = null;
  originalHome();
  const section = app.querySelector('section');
  section.insertBefore(
    btn('ابدأ الفحص الشامل', () => {
      if (!valid()) {
        calibrate();
        return;
      }
      fullExam = [];
      start('near');
    }),
    section.querySelector('button')
  );
};

const originalNear = near;
near = function () {
  originalNear();
  const buttons = app.querySelectorAll('button');
  buttons.forEach(b => {
    if (b.textContent === 'لا أستطيع تمييز الرمز') {
      b.onclick = () => {
        finishEye(
          'اجتاز ' + session.level +
          ' من ' + sizes.length +
          ' مستويات تجريبية'
        );
      };
    }
  });
};

const originalFinish = finishEye;
finishEye = function (value) {
  const lastEye = session.eye === 1;
  originalFinish(value);

  if (!lastEye) return;

  const record = data.records[0];

  if (!fullExam) fullExam = [];
  fullExam.push(record);

  const section = app.querySelector('section');

  section.append(btn('المرحلة التالية', () => {
    if (record.kind === 'near') {
      start('astig');
    } else if (record.kind === 'astig') {
      start('amsler');
    } else {
      colorStage();
    }
  }));

  section.append(
    btn('معاينة التقرير', showFullReport, 'secondary')
  );
};

function colorStage() {
  const colors = [
    ['#c62828', 'أحمر'],
    ['#1565c0', 'أزرق'],
    ['#2e7d32', 'أخضر'],
    ['#f9a825', 'أصفر']
  ];

  let count = 0;
  let correct = 0;

  function nextColor() {
    if (count >= colors.length) {
      if (!fullExam) fullExam = [];

      fullExam.push({
        kind: 'color',
        date: new Date().toISOString(),
        wear: 'نشاط تعليمي',
        result: correct + ' من ' + colors.length
      });

      showFullReport();
      return;
    }

    const s = screen(
      'تمييز الألوان',
      'نشاط تعليمي غير تشخيصي'
    );

    const item = colors[count];
    const box = document.createElement('div');

    box.style.cssText =
      'height:140px;border-radius:15px;background:' +
      item[0];

    s.append(box);

    colors.forEach(c => {
      s.append(btn(c[1], () => {
        if (c[1] === item[1]) correct++;
        count++;
        nextColor();
      }));
    });

    back(s);
  }

  nextColor();
}

function showFullReport() {
  const s = screen(
    'التقرير الشامل لفحص النظر',
    new Date().toLocaleString('ar-AE')
  );

  const results = fullExam || [];
  let reportText = 'Vision Check 1.1\n';

  results.forEach(r => {
    const h = document.createElement('h3');

    h.textContent = r.kind === 'color'
      ? 'تمييز الألوان'
      : label(r.kind);

    s.append(h);
    reportText += '\n' + h.textContent + '\n';

    if (r.kind === 'color') {
      const p = document.createElement('p');
      p.textContent =
        r.result + ' — نشاط غير تشخيصي';

      s.append(p);
      reportText += p.textContent + '\n';
    } else {
      showRecord(s, r);

      reportText +=
        r.wear + '\n' +
        'اليمنى: ' + r.right + '\n' +
        'اليسرى: ' + r.left + '\n';
    }
  });

  const note = document.createElement('p');

  note.textContent =
    'النتائج استرشادية وغير معتمدة طبيًا، ' +
    'ولا تحدد درجة النظر أو وصفة النظارة.';

  s.append(note);

  const credit = document.createElement('p');

  credit.textContent =
    'منشئ ومبرمج لهذا التطبيق/ Ibrahim hasan Soriy';

  credit.style.cssText =
    'font-size:11px;text-align:center;color:#64748b';

  s.append(credit);

  s.append(btn(
    'حفظ التقرير PDF / طباعة',
    () => window.print()
  ));

  s.append(btn(
    'مشاركة التقرير',
    async () => {
      const text = reportText +
        '\n' + note.textContent;

      try {
        if (navigator.share) {
          await navigator.share({
            title: 'Vision Check',
            text
          });
        } else {
          await navigator.clipboard.writeText(text);
          alert('تم نسخ التقرير');
        }
      } catch (e) {
        if (e.name !== 'AbortError') {
          alert('تعذرت المشاركة');
        }
      }
    },
    'secondary'
  ));

  back(s);
}

home();



// Vision Check - Video Guide

const previousHome = home;

home = function () {
  previousHome();

  const section = app.querySelector('section');

  section.insertBefore(
    btn('▶ فيديو إرشادي', showGuide, 'secondary'),
    section.querySelector('button')
  );
};

function showGuide() {
  const s = screen(
    'فيديو إرشادي',
    'شاهد طريقة الاستعداد الصحيحة قبل الفحص.'
  );

  const video = document.createElement('video');

  video.src = './guide.mp4';
  video.controls = true;
  video.playsInline = true;
  video.preload = 'metadata';

  video.style.cssText =
    'width:100%;border-radius:15px;background:#10364D';

  s.append(video);

  s.append(btn('ابدأ الفحص الشامل', () => {
    if (!valid()) {
      calibrate();
      return;
    }

    fullExam = [];
    start('near');
  }));

  back(s);
}

home();

// Vision Check 1.2 - Snellen Equivalent

const snellenLevels = [60,36,24,18,12,9,7.5,6];

const snellenHeight = d =>
  800 * Math.tan((5*d/6)*Math.PI/21600);

function snellenResult(n, limited = false) {
  return (
    n === 0
      ? 'لم يجتز مستوى 6/60'
      : '6/' + snellenLevels[n-1]
  ) +
  ' — مكافئ سنيلين استرشادي للرؤية القريبة عند 40 cm' +
  (limited
    ? '؛ حد دقة الشاشة، لم تُختبر المستويات الأصغر'
    : '');
}

near = function () {
  if (!valid() ||
      !Number.isFinite(data.cal.pxPerMm) ||
      data.cal.pxPerMm <= 0) {
    alert('أعد معايرة الشاشة أولًا.');
    calibrate();
    return;
  }

  const d = snellenLevels[session.level];
  const px = snellenHeight(d)*data.cal.pxPerMm;

  if (px * devicePixelRatio < 10) {
    finishEye(snellenResult(session.level,true));
    return;
  }

  const s = screen(
    'العين ' + eyeName(),
    'حافظ على مسافة 40 cm. حدد اتجاه فتحات الرمز E.'
  );

  const a =
    crypto.getRandomValues(new Uint32Array(1))[0]%4;

  const t = document.createElement('div');
  t.className = 'target';

  t.innerHTML = `
    <svg aria-label="رمز الاختبار"
      viewBox="0 0 5 5"
      style="width:${px}px;height:${px}px;
      transform:rotate(${[270,0,90,180][a]}deg)">
      <path fill="black"
      d="M0 0H5V1H1V2H5V3H1V4H5V5H0Z"/>
    </svg>`;

  s.append(t);

  const c = document.createElement('div');
  c.className = 'choices';

  dirs.forEach((v,i) =>
    c.append(btn(v,()=>answer(i===a)))
  );

  s.append(
    c,
    btn(
      'لا أستطيع تمييز الرمز',
      () => finishEye(
        snellenResult(session.level)
      ),
      'secondary'
    )
  );

  back(s);
};

answer = function(ok) {
  if (ok) session.correct++;

  session.attempt++;

  if (session.attempt === 5) {
    const passed = session.correct >= 4;

    if (!passed ||
        session.level === snellenLevels.length-1) {
      finishEye(
        snellenResult(
          session.level + (passed ? 1 : 0)
        )
      );
      return;
    }

    session.level++;
    session.attempt = 0;
    session.correct = 0;
  }

  near();
};

home();
