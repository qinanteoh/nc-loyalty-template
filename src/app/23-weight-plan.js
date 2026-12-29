/* ---------- weight plan (from the NC coach app) ----------
   Evaluation (7 points), Magic Number & meal plan, commitment letter, progress and the customer care form.
   Kept in the member's health record: h.plan = {rounds:[...], commit:{...}}, h.care = {...}.
   Tables, texts and formulas below are copied from the coach app so the numbers match it.
   Everything sits inside WP so its names do not clash with the rest of the app. */
const WP=(()=>{
let lang='zh';
const L3=(zh,en,ms)=>lang==='en'?en:lang==='ms'?ms:zh;
const FAT_TABLE = {
  F: [[18.2,22.1,25.0,29.6],[18.9,22.0,25.4,29.8],[19.7,22.7,26.4,30.5],[21.1,24.0,27.7,31.5],[22.6,25.6,29.3,32.8],[24.3,27.3,30.9,34.1],[25.2,28.2,31.8,35.1],[26.6,29.7,33.1,36.2],[27.4,30.7,34.0,37.3]],
  M: [[10.8,14.9,19.0,23.3],[12.8,16.5,20.3,24.3],[14.5,18.0,21.5,25.2],[16.1,19.3,22.6,26.1],[17.5,20.5,23.6,26.9],[18.6,21.5,24.5,27.6],[19.2,22.1,25.1,28.2],[19.8,22.7,25.6,28.7],[20.2,23.3,26.2,29.3]]
};
const AGE_BANDS = ['20-24','25-29','30-34','35-39','40-44','45-49','50-54','55-59','60+'];
const ageIdx = a => Math.max(0, Math.min(8, Math.floor((a - 20) / 5)));
const HEIGHT_CHART = {140:[39.2,42.1,42.1,45.1],141:[39.8,42.7,42.7,45.7],142:[40.3,43.4,43.4,46.4],143:[40.9,44.0,44.0,47.0],144:[41.5,44.6,44.6,47.7],145:[42.1,45.2,45.2,48.4],146:[42.6,45.8,45.8,49.0],147:[43.2,46.5,46.5,49.7],148:[43.8,47.1,47.1,50.4],149:[44.4,47.7,47.7,51.1],150:[45.0,48.4,48.4,51.8],151:[45.6,49.0,49.0,52.4],152:[46.2,49.7,49.7,53.1],153:[46.8,50.3,50.3,53.8],154:[47.4,51.0,51.0,54.5],155:[48.1,51.7,51.7,55.3],156:[48.7,52.3,52.3,56.0],157:[49.3,53.0,53.0,56.7],158:[49.9,53.7,53.7,57.4],159:[50.6,54.4,54.4,58.1],160:[51.2,55.0,55.0,58.9],161:[51.8,55.7,55.7,59.6],162:[52.5,56.4,56.4,60.4],163:[53.1,57.1,57.1,61.1],164:[53.8,57.8,57.8,61.9],165:[54.5,58.5,58.5,62.6],166:[55.1,59.2,59.2,63.4],167:[55.8,60.0,60.0,64.1],168:[56.4,60.7,60.7,64.9],169:[57.1,61.4,61.4,65.7],170:[57.8,62.1,62.1,66.5],171:[58.5,62.9,62.9,67.3],172:[59.2,63.6,63.6,68.0],173:[59.9,64.3,64.3,68.8],174:[60.6,65.1,65.1,69.6],175:[61.3,65.8,65.8,70.4],176:[62.0,66.6,66.6,71.2],177:[62.7,67.4,67.4,72.1],178:[63.4,68.1,68.1,72.9],179:[64.1,68.9,68.9,73.7],180:[64.8,69.7,69.7,74.5],181:[65.5,70.4,70.4,75.4],182:[66.2,71.2,71.2,76.2],183:[67.0,72.0,72.0,77.0],184:[67.7,72.8,72.8,77.9],185:[68.5,73.6,73.6,78.7],186:[69.2,74.4,74.4,79.6],187:[69.9,75.2,75.2,80.4],188:[70.7,76.0,76.0,81.3],189:[71.4,76.8,76.8,82.2],190:[72.2,77.6,77.6,83.0]};
function idealRange(cm, g){
  const row = HEIGHT_CHART[Math.round(cm)];
  if (row) return g==='M' ? [row[2],row[3]] : [row[0],row[1]];
  const m = (cm/100)**2; // 表外身高：女 BMI 20–21.5，男 BMI 21.5–23
  return g==='M' ? [Math.round(21.5*m*10)/10, Math.round(23*m*10)/10] : [Math.round(20*m*10)/10, Math.round(21.5*m*10)/10];
}
const I = {SO:['奶昔加麦片及香蕉',150], SW:['奶昔加白开水',80], F1:['水果：1 香蕉/苹果',100], F2:['水果：2 香蕉/苹果',200],
  R1:['1 饭/蔬菜',200], RH:['1/2 饭/蔬菜',100], P1:['1 鱼/鸡',300], P2:['2 鱼/鸡',600], PS:['Protein snack：1 鱼/鸡',300]};
const MODES = {b:'早餐@NC', l:'午餐@NC', d:'晚餐@NC'};
function fruit(L, mode){
  // 9am 水果：早餐@NC 在 1500 以下只有 1400/1500 有水果
  const m = (mode==='b' && L<=1500) ? {1400:'F1',1500:'F2'} : {1200:'F1',1300:'F1',1400:'F1',1500:'F2',1700:'F1',1800:'F2',2000:'F1',2100:'F2'};
  return m[L] ? [I[m[L]]] : [];
}
function snack4pm(L){ // 午餐@NC / 晚餐@NC 在 1500 以下的 4pm 小食
  if (L===1000) return [I.PS]; if (L<=1200) return [I.P1]; if (L===1300) return [I.RH,I.P1]; return [I.R1,I.P1];
}
function mealPlan(L, mode){
  const lo = L<=1500; let p;
  if (mode==='b') p = lo
    ? {bf:[I.SO], am:fruit(L,mode), lu:L===1000?[I.RH,I.P1]:[I.R1,I.P1], pm:L<=1200?[I.SW]:[I.SO], di:L<=1100?[I.RH,I.P1]:[I.R1,I.P1]}
    : {bf:[I.SO], am:fruit(L,mode), lu:[I.R1,I.P2], pm:[I.SO], di:L<=1800?[I.R1,I.P1]:[I.R1,I.P2]};
  else if (mode==='l') p = lo
    ? {bf:[I.SO], am:fruit(L,mode), lu:[I.SO], pm:snack4pm(L), di:L===1000?[I.RH,I.P1]:[I.R1,I.P1]}
    : {bf:L<=1800?[I.SO]:[I.SO,I.P1], am:fruit(L,mode), lu:[I.SO,I.P1], pm:[I.R1,I.P1], di:[I.R1,I.P1]};
  else p = lo
    ? {bf:[I.SO], am:fruit(L,mode), lu:L===1000?[I.RH,I.P1]:[I.R1,I.P1], pm:snack4pm(L), di:[I.SO]}
    : {bf:[I.SO,I.P1], am:fruit(L,mode), lu:L<=1800?[I.R1,I.P1]:[I.R1,I.P2], pm:[I.R1,I.P1], di:[I.SO]};
  const rows = [['早餐',p.bf],['9am',p.am],['午餐',p.lu],['4pm 小食',p.pm],['晚餐',p.di]];
  const total = rows.reduce((s,[,it])=>s+it.reduce((a,x)=>a+x[1],0),0);
  return {rows,total};
}

const EX_RATE = {none:[0,'没有运动'], low:[150,'不激烈（瑜伽、拉伸）'], mid:[200,'中等（慢跑、有氧、快走）'], high:[300,'激烈（快跑、HIIT、游泳、球类、脚车）']};
function exerciseKcal(c){ return c.exInt && c.exInt!=='none' ? Math.round(EX_RATE[c.exInt][0]*(+c.exHrs||0)) : (+c.exercise||0); }
// 体脂肪指数（V3）：表里的数字是每一级的起点；低于「非常好」= 非常好以下
const FAT_DESC = {'非常好以下':'体脂肪不足，属于不健康的水平。身体需要特定的体脂肪来维持体温，以及吸收脂溶性维他命（A、D、E、K）。',
  '非常好':'你有健康／标准的体脂肪。', '良好':'体脂肪属于 OK。', '中等':'体脂肪稍微过量。', '不良':'体脂肪到了危险水平，身体有负荷及压力。'};
function fatLevel(f, fr){
  const lv = f<fr[0]?'非常好以下':f<fr[1]?'非常好':f<fr[2]?'良好':f<=fr[3]?'中等':'不良';
  const tone = {'非常好以下':'bad','非常好':'good','良好':'good','中等':'warn','不良':'bad'}[lv];
  const near = lv==='中等' && f>=fr[3]-1;  // 接近不良（例：Lisa 30.1% →「中等去不良」）
  return [near?'中等去不良':lv, tone, FAT_DESC[lv], lv];
}
// 内脏脂肪（V3）：1 非常好以下｜2–4 非常好｜5–8 良好｜9–11 中等｜12 以上 不良
function visLevel(v){
  if (v<=1) return ['非常好以下','bad','内脏脂肪过低，由于体质瘦弱，胃和小肠吸收不好造成。'];
  if (v<=4) return ['非常好','good','这是标准的。'];
  if (v<=8) return ['良好','good','还可以，属于健康水平。'];
  if (v<=11) return ['中等','warn','有点超出健康水平。'];
  return ['不良','bad','危险，你的内脏已经被脂肪包围；这会造成三高（高血压、高血糖、高胆固醇），以及心脏病、中风的危机。'];
}
const CM = {
  zh:{lang:'中文', title:'健康管理承诺计划书', tag:'体验期', q:'如果你要有好的效果，是配合教练给予专业的方法，还是你自己的方法？',
    i1:m=>`认真遵守你的神奇数字：<u>${m}</u> kcal<br>每日 2 次的奶昔，3–4L 白开水及饮食打卡 4 步曲。`,
    i1s:['拍下一切有热量的食物包括奶昔','马上 WhatsApp 教练照片','可以开始用餐','每晚计算及报告从早上到傍晚 7 点总共喝了多少水','教练第一到第五天会 Tell Show 示范如何计算热量和帮你总结一天的热量摄取，接下来第六天到十天你 Try Do 尝试计算卡路里和总结。'],
    i2:'出席至少一次的顾客日，帮助你更了解营养对你和你家人的帮助，更快达到你要的效果。', cd:['日期','时间','地点','场地费'],
    i3:'参加计划获得效果后，帮助两个人了解计划，以获得优惠的方案。',
    i4:(a,b)=>`体验期，第六天调整日（<u>${a}</u>）和第十天测量（<u>${b}</u>）。`,
    i5:'感恩配合拍照（第一天开始前与第十天），以便自我鼓励以及对比。备注：照片是被保护的。',
    i6:'饮食规律如超过 7 点，不吃水果，睡前 4 小时不进食不宵夜，避免高脂肪高糖的面包、面类、米粉、粥、红肉、汤。',
    i7:'参加计划想要得到的效果：', i8:'坚持到底，永不妥协的精神。',
    sc:'健康管理计划使用评分表', sci:[['不偷吃',20],['每天 3–4 公升水',20],['不吃宵夜',20],['照规定认真使用营养',40]],
    rs:'评分结果及成效', rsi:[['100%','3 个月减 10KG'],['80%','4 个月减 10KG'],['60%','5 个月减 10KG']],
    coach:'教练签名', cust:'承诺者签名', name:'姓名', date:'日期', clear:'清除', start:'第一天'},
  en:{lang:'English', title:'Health Management Commitment Proposal', tag:'Experience Period', q:'In order to achieve the best result, do you think you should use your own way, or follow the guidance from an experienced coach?',
    i1:m=>`Follow your Magic Number: <u>${m}</u> kcal<br>Two shakes daily, 3–4L water daily, and 4 procedures for food intake.`,
    i1s:['Snap all your food intake, including your F1 shakes','WhatsApp your photo to your coach','Enjoy your meal','Conclude your water consumption daily at 7PM every night','Coach will “Tell Show” how to calculate your calorie intake from Day 1 to Day 5. From Day 6 onwards you “Try Do” and compute it yourself.'],
    i2:'Attend Customer Day at least one time, so you can learn how nutrition can help you and your family achieve better results.', cd:['Date','Time','Venue','Ticket'],
    i3:'You can enjoy a better promotion plan by introducing two friends when you get results after completing the program.',
    i4:(a,b)=>`During the trial program, we take the alignment measurement on Day 6 (<u>${a}</u>) and the final measurement on Day 10 (<u>${b}</u>).`,
    i5:'We are grateful for your cooperation in taking “Before & After” photos (before Day 1 and on Day 10) for encouragement and comparison. Your photos will be protected.',
    i6:'Eating routine: no fruits after 7PM, no food or supper 4 hours before bedtime. Avoid bread with sugar and trans fat, noodles, meehun, porridge, red meat and soup.',
    i7:'During this program, the results that I want to achieve:', i8:'Stay until the end of the program and never compromise.',
    sc:'Health Management Program Scoring Scale', sci:[['No snacking',20],['3–4L water daily',20],['No supper',20],['Follow 100% with nutrition intake',40]],
    rs:'Score and Achievement', rsi:[['100%','Reduce 10KG in 3 months'],['80%','Reduce 10KG in 4 months'],['60%','Reduce 10KG in 5 months']],
    coach:'Coach Signature', cust:'Promisor Signature', name:'Name', date:'Date', clear:'Clear', start:'Day 1'},
  ms:{lang:'Bahasa Melayu', title:'Rancangan Komitmen Pengurusan Kesihatan', tag:'Tempoh Percubaan', q:'Jika ingin mencapai hasil yang baik, adakah lebih baik kita mengikut cara jurulatih yang berpengalaman, atau cara diri sendiri?',
    i1:m=>`Ikut Nombor Ajaib anda: <u>${m}</u> kcal<br>Shake dua kali sehari, 3–4L air sehari, dan 4 langkah semasa pengambilan makanan.`,
    i1s:['Ambil gambar semua makanan termasuk shake anda','WhatsApp gambar tersebut kepada jurulatih','Boleh mula makan','Kira dan laporkan berapa air yang diminum sepanjang hari pada 7PM','Jurulatih akan “Tell Show” cara mengira kalori dari Hari 1 hingga Hari 5. Mulai Hari 6 anda “Try Do” mengira kalori sendiri dan membuat ringkasan.'],
    i2:'Hadiri Hari Pelanggan sekurang-kurangnya sekali untuk belajar bagaimana nutrisi boleh membantu anda dan keluarga.', cd:['Tarikh','Masa','Tempat','Tiket'],
    i3:'Jika anda dapat kesan yang baik selepas program ini, kenalkan kepada dua kawan untuk memahami program kita dan dapatkan pelan diskaun.',
    i4:(a,b)=>`Semasa program percubaan, kita adjust program pada Hari Keenam (<u>${a}</u>) dan mengambil catatan pada Hari Kesepuluh (<u>${b}</u>).`,
    i5:'Terima kasih atas kerjasama mengambil gambar “Before & After” (sebelum Hari 1 dan Hari 10) sebagai dorongan. Gambar tidak akan didedahkan.',
    i6:'Pola pemakanan: tiada buah-buahan selepas 7PM, tiada makanan atau supper 4 jam sebelum tidur. Elakkan roti bergula dan berlemak, mee, mihun, bubur, daging merah, sup.',
    i7:'Hasil yang ingin dicapai semasa program:', i8:'Tetap sehingga akhir program dan tidak berkompromi.',
    sc:'Skala Penilaian Program Pengurusan Berat Badan', sci:[['Tidak curi makan',20],['3–4L air seharian',20],['Tiada supper',20],['Mengikut pengambilan nutrisi',40]],
    rs:'Skor dan Pencapaian', rsi:[['100%','Turun 10KG dalam 3 bulan'],['80%','Turun 10KG dalam 4 bulan'],['60%','Turun 10KG dalam 5 bulan']],
    coach:'Tandatangan Jurulatih', cust:'Tandatangan Penjanji', name:'Nama', date:'Tarikh', clear:'Padam', start:'Hari 1'}
};
const addDays = (d,n) => { const t=new Date(d); t.setDate(t.getDate()+n); return t.toISOString().slice(0,10); };
const TX = {
 zh:{
  female:'女', male:'男', age:n=>`${n} 岁`, coach:'教练', sponsor:'引荐人', evalDate:'评估日期', disclaimer:'效果不能一概而论，个人效果因人而异。',
  prog:{WLP:'减重计划',WGP:'增重计划',WMP:'维持体重计划'}, lose:'减', gain:'增', months:n=>`${n} 个月`, maintain:'维持体重',
  lv:{'非常好以下':'非常好以下','非常好':'非常好','良好':'良好','中等':'中等','不良':'不良','中等去不良':'中等去不良'},
  fatDesc:{'非常好以下':'体脂肪不足，属于不健康的水平。身体需要特定的体脂肪来维持体温，以及吸收脂溶性维他命（A、D、E、K）。','非常好':'你有健康／标准的体脂肪。','良好':'体脂肪属于 OK。','中等':'体脂肪稍微过量。','不良':'体脂肪到了危险水平，身体有负荷及压力。'},
  visDesc:{'非常好以下':'内脏脂肪过低，由于体质瘦弱，胃和小肠吸收不好造成。','非常好':'这是标准的。','良好':'还可以，属于健康水平。','中等':'有点超出健康水平。','不良':'危险，你的内脏已经被脂肪包围；这会造成三高（高血压、高血糖、高胆固醇），以及心脏病、中风的危机。'},
  adviceDown:'为了你的健康，我建议你减下来。', adviceFatUp:'为了你的健康，我建议你提升你的体脂肪。', adviceVisUp:'为了你的健康，我建议你提升你的内脏脂肪。',
  bags:n=>n>=1?(n>Math.floor(n)+0.6?`将近 ${Math.ceil(n)} 包米`:`约 ${n} 包米`):'不到 1 包米', sayIt:b=>`（${b}的重量－口头说）`,
  p:['目前体重','体脂肪','内脏脂肪','建议体重及目标','水分','新陈代谢年龄','建议计划'],
  p1:(who,w)=>`${who}，你目前的体重是 <b>${w} 公斤</b>。`,
  p2:(fat,kg,say,age,sex,fr0,lv,desc,adv)=>`你的体重内，有 <b>${fat}%</b> 是体脂肪，这代表你有 <b>${kg} 公斤</b> 的体脂肪。<span class="say">${say}</span><br>根据我们的体脂肪指数，你的年龄 ${age} 岁，${sex}，非常好是 <b>${fr0}%</b>，你的体脂肪是 <b>${fat}%</b>：在 <b>${lv}</b> 水平，${desc}${adv}`,
  p3:(vis,adv)=>`体内的脂肪会去两个地方：第一叫<b>皮下脂肪</b>，就是皮肤下面的脂肪，皮下脂肪只要做一些运动就可以减掉。第二会去到内脏，那个就叫做<b>内脏脂肪</b>，也就是油包心、油包肝，这个必须要改变饮食才能改善，因为光靠做运动是很难减下来的。${vis}标准内脏脂肪是 <b>2–4</b>。如果内脏脂肪飙高，你会有三高：高血压、高胆固醇、高血糖，而导致糖尿病、心脏病、中风以及癌症的风险。${adv}`,
  p3v:(v,lv,desc)=>`你的内脏脂肪指数是 <b>${v}</b>，属于 <b>${lv}</b>：${desc}`,
  p4:(name,verb,lo,hi,pc,diff,ms,mf)=>`${name}，你需要${verb}。让我们来看看你的理想体重是 <b>${lo} 公斤至 ${hi} 公斤</b>。`+(pc==='WMP'?'这代表你需要维持体重。':`这代表你需要${pc==='WLP'?'减':'增'} <b>${diff} 公斤</b>。我们一般的计划平均至少能在一个月${pc==='WLP'?'减':'增'} 2–3 公斤… 你至少需要 <b>${ms} 个月</b>。可是如果我们提升你的计划，这只需 <b>${mf} 个月</b>的时间而已。`),
  verb:{WLP:'减重',WGP:'增重',WMP:'维持体重'}, sexF:'女性', sexM:'男性', whoF:'小姐', whoM:'先生',
  p5:(sex,std,water,ok)=>`一个健康的体重管理计划，必须配合几个条件：你必须摄取足够的水分；你需要每一天至少三到四公升的水。${sex}的健康水分巴仙率是 <b>${std}%</b> 以上。`+(water?`这里的数据显示你是 <b>${water}%</b>${ok?'，达标。':'，还不够。'}`:''),
  p6:meta=>(meta?`根据你的新陈代谢率，你的身体运作就像 <b>${meta} 岁</b>的人。`:'')+'你必须确保每日都摄取身体所需营养素，因为只有这样你的肌肉量及新陈代谢率才不会下降，所以你需要适当的均衡营养。',
  p7:(pc,name)=>`如果你想提升身心健康快乐，我们有适合你的计划… <b>${pc}－${name}</b>`,
 },
 en:{
  female:'Female', male:'Male', age:n=>`${n} yrs`, coach:'Coach', sponsor:'Sponsor', evalDate:'Evaluation date', disclaimer:'Results vary from person to person.',
  prog:{WLP:'Weight Loss Program',WGP:'Weight Gain Program',WMP:'Weight Maintenance Program'}, lose:'Lose', gain:'Gain', months:n=>`${n} months`, maintain:'Maintain weight',
  lv:{'非常好以下':'Below Excellent','非常好':'Excellent','良好':'Good','中等':'Moderate','不良':'Poor','中等去不良':'Moderate to Poor'},
  fatDesc:{'非常好以下':'Body fat is too low, which is unhealthy. Your body needs enough fat to keep its temperature and absorb fat-soluble vitamins (A, D, E, K).','非常好':'You have healthy, ideal body fat.','良好':'Your body fat is OK.','中等':'Your body fat is slightly excessive.','不良':'Your body fat is at an alarming level and puts stress on your body.'},
  visDesc:{'非常好以下':'Too low, due to a weak body and poor absorption in the stomach and small intestine.','非常好':'This is ideal.','良好':'OK, still a healthy level.','中等':'Slightly above the healthy level.','不良':'Alarming: your organs are surrounded by fat. This leads to high blood pressure, high blood sugar and high cholesterol, and the risk of heart disease and stroke.'},
  adviceDown:' For your health, I recommend you bring it down.', adviceFatUp:' For your health, I recommend you increase your body fat.', adviceVisUp:' For your health, I recommend you increase your visceral fat.',
  bags:n=>n>=1?(n>Math.floor(n)+0.6?`nearly ${Math.ceil(n)} bags of rice`:`about ${n} bags of rice`):'less than 1 bag of rice', sayIt:b=>`(the weight of ${b}; say it out loud)`,
  p:['Current weight','Body fat','Visceral fat','Ideal weight & target','Water','Metabolic age','Recommended program'],
  p1:(who,w)=>`${who}, your current weight is <b>${w} kg</b>.`,
  p2:(fat,kg,say,age,sex,fr0,lv,desc,adv)=>`Of your body weight, <b>${fat}%</b> is body fat, which means you have <b>${kg} kg</b> of fat. <span class="say">${say}</span><br>Based on our body fat index, for your age (${age}) and gender (${sex}), “Excellent” is <b>${fr0}%</b>. Your body fat is <b>${fat}%</b>, at the <b>${lv}</b> level. ${desc}${adv}`,
  p3:(vis,adv)=>`The fat in your body goes to two places. First, <b>subcutaneous fat</b>, the fat under your skin; this can be reduced with some exercise. Second, it goes to your organs, which is called <b>visceral fat</b>: fat wrapped around your heart and liver. This can only be improved by changing your diet, because exercise alone can hardly reduce it. ${vis}The ideal visceral fat is <b>2–4</b>. When visceral fat goes up, it brings high blood pressure, high cholesterol and high blood sugar, and the risk of diabetes, heart disease, stroke and cancer.${adv}`,
  p3v:(v,lv,desc)=>`Your visceral fat index is <b>${v}</b>, at the <b>${lv}</b> level: ${desc} `,
  p4:(name,verb,lo,hi,pc,diff,ms,mf)=>`${name}, you need to ${verb}. Let’s look at your ideal weight: <b>${lo} kg to ${hi} kg</b>. `+(pc==='WMP'?'This means you need to maintain your weight.':`This means you need to ${pc==='WLP'?'lose':'gain'} <b>${diff} kg</b>. With our general program, the average is 2–3 kg a month, so you need at least <b>${ms} months</b>. If we upgrade your program, it takes only <b>${mf} months</b>.`),
  verb:{WLP:'lose weight',WGP:'gain weight',WMP:'maintain your weight'}, sexF:'female', sexM:'male', whoF:'Miss', whoM:'Sir',
  p5:(sex,std,water,ok)=>`A healthy weight management program has a few conditions. You must drink enough water: at least 3 to 4 litres every day. A healthy water percentage for a ${sex} is above <b>${std}%</b>. `+(water?`Your reading is <b>${water}%</b>${ok?', which is good.':', which is not enough.'}`:''),
  p6:meta=>(meta?`Based on your metabolic rate, your body works like a <b>${meta}-year-old</b>. `:'')+'You must get the nutrients your body needs every day, so that your muscle mass and metabolic rate do not drop. That is why you need balanced nutrition.',
  p7:(pc,name)=>`If you want to improve your health and happiness, we have a program that suits you: <b>${pc} – ${name}</b>`,
 },
 ms:{
  female:'Perempuan', male:'Lelaki', age:n=>`${n} tahun`, coach:'Jurulatih', sponsor:'Penaja', evalDate:'Tarikh penilaian', disclaimer:'Kesan adalah berbeza mengikut individu.',
  prog:{WLP:'Program Turun Berat',WGP:'Program Tambah Berat',WMP:'Program Kekal Berat'}, lose:'Turun', gain:'Tambah', months:n=>`${n} bulan`, maintain:'Kekal berat badan',
  lv:{'非常好以下':'Bawah Amat Bagus','非常好':'Amat Bagus','良好':'Bagus','中等':'Sederhana','不良':'Teruk','中等去不良':'Sederhana ke Teruk'},
  fatDesc:{'非常好以下':'Lemak badan terlalu kurang, tidak sihat. Badan perlu lemak yang cukup untuk mengekalkan suhu badan dan menyerap vitamin larut lemak (A, D, E, K).','非常好':'Lemak badan anda sihat dan ideal.','良好':'Lemak badan anda adalah okay.','中等':'Lemak badan anda sudah sedikit berlebihan.','不良':'Lemak badan anda sudah di tahap “alarming” dan menjadi tekanan/beban kepada badan.'},
  visDesc:{'非常好以下':'Terlalu rendah, kerana badan lemah dan penyerapan perut serta usus kecil kurang baik.','非常好':'Ini adalah ideal.','良好':'Okay, masih di tahap sihat.','中等':'Sudah sedikit berlebihan.','不良':'Alarm: organ dalaman anda diliputi lemak. Ini membawa risiko tekanan darah tinggi, gula darah tinggi, kolesterol tinggi, penyakit jantung dan strok.'},
  adviceDown:' Untuk kesihatan anda, saya cadangkan anda turunkan.', adviceFatUp:' Untuk kesihatan anda, saya cadangkan anda tingkatkan lemak badan.', adviceVisUp:' Untuk kesihatan anda, saya cadangkan anda tingkatkan lemak dalaman.',
  bags:n=>n>=1?(n>Math.floor(n)+0.6?`hampir ${Math.ceil(n)} kampit beras`:`kira-kira ${n} kampit beras`):'kurang daripada 1 kampit beras', sayIt:b=>`(seberat ${b}; sebut secara lisan)`,
  p:['Berat sekarang','Lemak badan','Lemak dalaman','Cadangan berat dan target','Air','Umur metabolik','Program yang dicadangkan'],
  p1:(who,w)=>`${who}, berat anda sekarang adalah <b>${w} kg</b>.`,
  p2:(fat,kg,say,age,sex,fr0,lv,desc,adv)=>`Dari berat badan anda, <b>${fat}%</b> adalah lemak badan, bersamaan dengan <b>${kg} kg</b> lemak. <span class="say">${say}</span><br>Berdasarkan indeks lemak badan, ikut umur anda ${age} tahun, ${sex}, Amat Bagus ialah <b>${fr0}%</b>. Lemak badan anda adalah <b>${fat}%</b>, di tahap <b>${lv}</b>. ${desc}${adv}`,
  p3:(vis,adv)=>`Lemak di dalam badan anda berkumpul di 2 bahagian. Pertama, <b>lemak bawah kulit</b>, iaitu lemak di bawah kulit; lemak ini boleh dikurangkan dengan sedikit senaman. Kedua, di bahagian organ iaitu <b>lemak dalaman</b>: lemak yang membalut jantung dan hati. Ini mesti diperbaiki dengan mengubah pemakanan, kerana senaman sahaja susah untuk menurunkannya. ${vis}Ideal lemak dalaman adalah <b>2–4</b>. Jika melambung, ia membawa 3 risiko: tekanan darah tinggi, kolesterol tinggi dan paras gula tinggi, serta risiko kencing manis, penyakit jantung, strok dan kanser.${adv}`,
  p3v:(v,lv,desc)=>`Indeks lemak dalaman anda adalah <b>${v}</b>, di tahap <b>${lv}</b>: ${desc} `,
  p4:(name,verb,lo,hi,pc,diff,ms,mf)=>`${name}, anda perlu ${verb}. Mari kita lihat berat badan ideal anda: antara <b>${lo} kg – ${hi} kg</b>. `+(pc==='WMP'?'Ini bermakna, target anda adalah untuk kekal berat badan.':`Ini bermakna, target anda adalah untuk ${pc==='WLP'?'turun':'tambah'} <b>${diff} kg</b>. Untuk program umum kami, purata ${pc==='WLP'?'turun':'tambah'} berat badan adalah 2–3 kg sebulan, jadi anda perlu sekurang-kurangnya <b>${ms} bulan</b>. Tetapi jika anda tingkatkan program anda, ia hanya mengambil <b>${mf} bulan</b> sahaja.`),
  verb:{WLP:'turun berat badan',WGP:'tambah berat badan',WMP:'kekal berat badan'}, sexF:'perempuan', sexM:'lelaki', whoF:'Puan', whoM:'Encik',
  p5:(sex,std,water,ok)=>`Bagi program berat badan yang sihat, ada beberapa syarat. Anda perlu minum air yang secukupnya: 3 hingga 4 liter setiap hari. Peratusan air ${sex} yang sihat adalah lebih daripada <b>${std}%</b>. `+(water?`Bacaan anda sekarang <b>${water}%</b>${ok?', sudah mencukupi.':', masih kurang.'}`:''),
  p6:meta=>(meta?`Mengikut kadar metabolisma anda, badan anda berfungsi seperti <b>${meta} tahun</b>. `:'')+'Anda perlu mengambil nutrisi seimbang setiap hari supaya jisim otot dan kadar metabolisma tidak menurun. Oleh sebab itu, anda perlu nutrisi seimbang.',
  p7:(pc,name)=>`Jikalau anda ingin meningkatkan kesihatan anda, kami mempunyai program yang sesuai untuk anda: <b>${pc} – ${name}</b>`,
 }
};
const tx = (key, ...a) => { const v = TX[lang][key] ?? TX.zh[key]; return typeof v==='function' ? v(...a) : v; };
const progName = pc => TX[lang].prog[pc];
const lvName = n => TX[lang].lv[n] || n;
// 7 个重点（② 评估讲解和 PDF 共用，跟着所选语言）
function evalPoints(c,k){
  const r=k.r0, pc=k.program, fl=k.fatLv, vl=k.visLv, T=TX[lang];
  const who = c.gender==='F'?T.whoF:T.whoM, sex = c.gender==='F'?T.sexF:T.sexM;
  const fatAdv = (fl[3]==='不良'||fl[3]==='中等') ? (pc==='WLP'?T.adviceDown:'') : fl[3]==='非常好以下' ? T.adviceFatUp : '';
  const visAdv = vl&&vl[0]==='非常好以下' ? T.adviceVisUp : vl&&(vl[0]==='中等'||vl[0]==='不良') ? T.adviceDown : '';
  const vis = vl ? T.p3v(r.visceral, lvName(vl[0]), T.visDesc[vl[0]]) : '';
  // 不良的数字改成红色 highlight（把 <b>数字 换成 <b class="hb">数字）
  const red = (s, ...vals) => vals.reduce((t,v)=>t.split('<b>'+v).join('<b class="hb">'+v), s);
  let p2 = T.p2(r.fat, k.fatKg, T.sayIt(T.bags(k.riceBags)), c.age, sex, k.fr[0], lvName(fl[0]), T.fatDesc[fl[3]], fatAdv);
  if (fl[1]==='bad') p2 = red(p2, r.fat+'%', k.fatKg+' ', lvName(fl[0])+'</b>');          // 体脂肪不良／不足
  const visTxt = vl && vl[1]==='bad' ? red(vis, r.visceral+'</b>', lvName(vl[0])+'</b>') : vis; // 内脏脂肪不良／过低
  let p5 = T.p5(sex, k.waterStd, r.water, r.water>=k.waterStd);
  if (r.water && r.water<k.waterStd) p5 = red(p5, r.water+'%');                               // 水分不足
  let p6 = T.p6(r.metaAge);
  if (r.metaAge && r.metaAge>c.age) p6 = red(p6, String(r.metaAge));                          // 代谢年龄比实际老
  return [
    [T.p[0], T.p1(who, r.weight)],
    [T.p[1], p2],
    [T.p[2], T.p3(visTxt, visAdv)],
    [T.p[3], T.p4(esc(c.name), T.verb[pc], k.idealLo, k.idealHi, pc, k.diff, k.mSlow, k.mFast)],
    [T.p[4], p5],
    [T.p[5], p6],
    [T.p[6], T.p7(pc, progName(pc))]
  ];
}
const CARE_SELF = [['good','😊','我很健康','Healthy','Saya Sihat'],['mid','😐','我不是很健康','Not Very Healthy','Kurang Sihat'],['bad','😟','我很不健康','Unhealthy','Tidak Sihat']];
const CARE_GROUPS = [
  [['精神与睡眠','Energy & Sleep','Tenaga & Tidur'], [['tired','😫','体力不足／疲劳','Lack Energy / Tired','Kurang Tenaga / Letih'],['insomnia','🌙','失眠','Insomnia','Susah Tidur'],['headache','🤕','头昏头痛／偏头痛','Headaches / Migraine','Sakit Kepala / Migrain'],['immune','🛡️','免疫系统不佳','Weak Antibody','Imuniti Lemah'],['anemia','🩸','贫血','Anemia','Kurang Darah']]],
  [['消化系统','Digestion','Pencernaan'], [['constipation','🚽','便秘','Constipation','Sembelit'],['diarrhea','💧','腹泻','Diarrhea','Cirit-birit'],['gastric','🔥','胃酸／胃痛','Gastric / Acidic','Gastrik / Asid'],['hemorrhoids','🪑','痔疮','Hemorrhoids','Buasir'],['liver','🫀','肝问题','Liver Problem','Masalah Hati'],['kidney','🫘','肾问题','Kidney Problem','Masalah Buah Pinggang']]],
  [['骨骼与关节','Bones & Joints','Tulang & Sendi'], [['back','🧍','腰酸背痛','Backaches','Sakit Belakang'],['knee','🦵','膝盖／关节／脚跟疼痛','Knee / Joint / Heel Pain','Sakit Lutut / Sendi / Tumit'],['arthritis','🦴','关节炎','Arthritis','Artritis'],['rheumatoid','🤲','风湿','Rheumatoid','Reumatoid'],['gout','🦶','尿酸／痛风','Uric Acid / Gout','Asid Urik / Gout'],['osteo','🦴','骨骼疏松','Osteoporosis','Osteoporosis'],['spur','📍','骨刺','Spur','Taji Tulang']]],
  [['皮肤与头发','Skin & Hair','Kulit & Rambut'], [['skin','🌿','皮肤过敏','Skin Disease / Allergy','Alahan Kulit'],['acne','🔴','痘痘问题','Acne Problems','Masalah Jerawat'],['hair','💇','掉发','Hair Loss','Rambut Gugur']]],
  [['呼吸与过敏','Breathing & Allergy','Pernafasan & Alahan'], [['sinus','🤧','鼻子过敏','Sinus','Resdung'],['asthma','😮‍💨','气喘／哮喘','Asthma','Asma / Lelah'],['bronchitis','🫁','支气管炎','Bronchitis','Bronkitis']]],
  [['心血管与三高','Heart & Blood','Jantung & Darah'], [['bp','🩺','血压高／低','H / L Blood Pressure','Darah Tinggi / Rendah'],['chol','🧈','胆固醇','Cholesterol','Kolesterol'],['diabetes','🍬','糖尿病','Diabetes','Kencing Manis'],['heart','❤️','心脏病','Heart Disease','Penyakit Jantung'],['vascular','🩻','血管疾病','Vascular Disease','Penyakit Salur Darah'],['varicose','🦵','静脉曲张','Varicose Veins','Urat Varikos'],['cold','🧊','手脚冰冷','Hand & Feet Cold','Tangan & Kaki Sejuk'],['water','💦','水肿','Water Retention','Bengkak Air']]],
  [['内分泌与其他','Hormones & Others','Hormon & Lain-lain'], [['endocrine','⚖️','内分泌失调','Endocrine Disorders','Gangguan Endokrin'],['period','🌸','经痛','Period Pain','Senggugut'],['thyroid','🦋','甲状腺疾病','Thyroid Disease','Penyakit Tiroid'],['cancer','🎗️','癌症','Cancer','Kanser']]],
];
const CARE_SYM = Object.fromEntries(CARE_GROUPS.flatMap(([,items])=>items.map(it=>[it[0],it])));
const CARE_CAUSE = [['nomeal','⏰','三餐不定时','No Fixed Meals','Waktu Makan Tidak Tetap'],['overeat','🍔','暴饮暴食','Over / Under Eating','Makan Berlebihan'],['oily','🍟','重口味／油炸食物','Too Much Oily Food','Makanan Berminyak'],['mood','😔','情绪困扰','Depression','Tekanan Emosi'],['sugar','🥤','含糖、酒精饮料','Sugar / Alcoholic Drinks','Minuman Bergula / Alkohol'],['appetite','🍽️','食欲不振','Unbalanced Food','Hilang Selera']];
const CARE_TRIED = [['none','🚫','没有','No','Tiada'],['diet','🥗','节食／断食','On Diet','Diet / Puasa'],['salon','🏢','减重中心','Slimming Salon','Pusat Pelangsingan'],['exercise','🏃','运动','Exercise','Senaman'],['medicine','💊','药物','Medication','Ubat'],['other','➕','其他','Others','Lain-lain']];
const CARE_FAIL = [['gaveup','✋','中途中断','Gave Up','Berhenti Separuh Jalan'],['notfollow','🙅','自己不配合','Not Following','Tidak Ikut'],['money','💸','经济因素','Not Affordable','Faktor Kewangan'],['noguide','🧭','没人指导','No Proper Guidance','Tiada Bimbingan'],['family','👨‍👩‍👧','家人反对','Family’s Objection','Ditentang Keluarga'],['noresult','📉','效果不好','No Result','Tiada Kesan']];
const CARE_MOTIVE = [['health','💚','保健','Health Care','Kesihatan'],['gain','💪','增重','Weight Gain','Tambah Berat'],['loss','🎯','减重','Weight Loss','Turun Berat']];
const CARE_MEALS = [['bf','🌅','早餐','Breakfast','Sarapan'],['am','🍪','上午点心','Morning Tea','Minum Pagi'],['lu','🍱','午餐','Lunch','Tengah Hari'],['pm','☕','午后点心','Afternoon Tea','Minum Petang'],['di','🍲','晚餐','Dinner','Makan Malam'],['su','🌃','宵夜','Supper','Supper']];
const CARE_FOOD = { bf:['没有','三文治／面包','Roti Canai','椰浆饭','面类','粥','麦片','水果','饼干／糕点','饮料'], lu:['经济饭','面类','快餐','自家煮'], di:['经济饭','面类','快餐','自家煮'], am:['没有','有'], pm:['没有','有'], su:['没有','有'] };
const FOOD_TR = {'没有':['None','Tiada'],'有':['Yes','Ada'],'三文治／面包':['Sandwich / Bread','Sandwic / Roti'],'Roti Canai':['Roti Canai','Roti Canai'],'椰浆饭':['Nasi Lemak','Nasi Lemak'],'面类':['Noodles','Mee'],'粥':['Porridge','Bubur'],'麦片':['Oats','Oat'],'水果':['Fruit','Buah'],'饼干／糕点':['Biscuits / Pastry','Biskut / Kuih'],'饮料':['Drinks','Minuman'],'经济饭':['Economy Rice','Nasi Campur'],'快餐':['Fast Food','Makanan Segera'],'自家煮':['Home-cooked','Masak Sendiri']};
const foodName = f => lang==='zh' ? f : (FOOD_TR[f]||[f,f])[lang==='en'?0:1];
const cl = it => lang==='zh' ? it[2] : lang==='en' ? it[3] : it[4];      // 主要文字
const cs = it => lang==='zh' ? it[3] : '';                               // 小字（中文模式显示英文）
const careOf = c => c.care || {};
const tileBtn = (attr,val,on,it) => `<button type="button" class="ctile" ${attr}="${val}" aria-pressed="${on}"><span class="ci">${it[1]}</span><span class="cz">${cl(it)}</span>${cs(it)?`<span class="ce">${cs(it)}</span>`:''}</button>`;
const chipBtn = (attr,val,on,label) => `<button type="button" class="cchip" ${attr}="${val}" aria-pressed="${on}">${label}</button>`;
const faceBtn = (attr,on,it) => `<button type="button" class="face" ${attr}="${it[0]}" aria-pressed="${on}"><span>${it[1]}</span><b>${cl(it)}</b>${cs(it)?`<i>${cs(it)}</i>`:''}</button>`;
const NO = () => L3('没有','No','Tiada'), YES = () => L3('有','Yes','Ada');

const r1=x=>Math.round(x*10)/10;
const num=v=>v!==''&&v!=null&&isFinite(+v);
const MT={'奶昔加麦片及香蕉':['Shake with oats & banana','Shake dengan oat & pisang'],'奶昔加白开水':['Shake with plain water','Shake dengan air kosong'],
  '水果：1 香蕉/苹果':['Fruit: 1 banana / apple','Buah: 1 pisang / epal'],'水果：2 香蕉/苹果':['Fruit: 2 bananas / apples','Buah: 2 pisang / epal'],
  '1 饭/蔬菜':['1 rice / vegetables','1 nasi / sayur'],'1/2 饭/蔬菜':['1/2 rice / vegetables','1/2 nasi / sayur'],'1 鱼/鸡':['1 fish / chicken','1 ikan / ayam'],
  '2 鱼/鸡':['2 fish / chicken','2 ikan / ayam'],'Protein snack：1 鱼/鸡':['Protein snack: 1 fish / chicken','Snek protein: 1 ikan / ayam'],
  '早餐':['Breakfast','Sarapan'],'午餐':['Lunch','Tengah Hari'],'晚餐':['Dinner','Makan Malam'],'4pm 小食':['4pm Snack','Snek 4pm'],'9am':['9am','9am'],
  '早餐@NC':['Breakfast@NC','Sarapan@NC'],'午餐@NC':['Lunch@NC','Tengah Hari@NC'],'晚餐@NC':['Dinner@NC','Makan Malam@NC']};
const mt=s=>lang==='zh'?s:(MT[s]||[s,s])[lang==='en'?0:1];
const EXN={none:['没有运动','No exercise','Tiada senaman'],low:['不激烈（瑜伽、拉伸）','Light (yoga, stretching)','Ringan (yoga, regangan)'],mid:['中等（慢跑、有氧、快走）','Moderate (jogging, aerobics, brisk walk)','Sederhana (jogging, aerobik, jalan laju)'],high:['激烈（快跑、HIIT、游泳、球类、脚车）','Intense (running, HIIT, swimming, ball games, cycling)','Lasak (lari, HIIT, renang, sukan bola, berbasikal)']};

// The member as the coach app sees them: name, gender, age, height (from the health "个人资料").
const person=(m,h)=>{ const p=h.profile||{}; return {name:(m&&m.name)||'', gender:p.gender==='M'?'M':'F', age:+p.age||0, height:+p.height||0, target:p.target}; };
// A scan can be used for a plan when it has weight, body fat and BMR.
const usable=s=>s&&num(s.weight)&&num(s.fat)&&num(s.bmr);
const latestUsable=h=>[...(h.scans||[])].reverse().find(usable)||null;
const scanOn=(h,date)=>[...(h.scans||[])].reverse().find(s=>s.date===date&&usable(s))||null;
function missing(m,h){
  const p=h.profile||{}, out=[];
  if(!p.gender) out.push(L3('性别','gender','jantina')); if(!num(p.age)) out.push(L3('年龄','age','umur')); if(!num(p.height)) out.push(L3('身高','height','tinggi'));
  if(!latestUsable(h)) out.push(L3('一笔有体重、体脂率和基础代谢（BMR）的量身记录','a scan with weight, body fat % and BMR','satu rekod dengan berat, lemak % dan BMR'));
  return out;
}
// Same formula as the coach app's calc(): ideal weight from the height chart, BMR + AMR + exercise, then −500 / −300 (WLP), +300 / +500 (WGP).
function calc(c,s,o={}){
  const w=+s.weight, [idealLo,idealHi]=idealRange(c.height,c.gender);
  const program=w>idealHi?'WLP':w<idealLo?'WGP':'WMP';
  const diff=program==='WLP'?r1(w-idealHi):program==='WGP'?r1(idealLo-w):0;
  const mSlow=diff?Math.max(1,Math.round(diff/2)):0, mFast=diff?Math.max(1,Math.round(mSlow/2)):0;
  const fatKg=r1(w*s.fat/100), riceBags=r1(fatKg/5);
  const amrPct=+o.amrPct||(c.gender==='M'?30:25);
  const exercise=o.exInt&&o.exInt!=='none'&&EX_RATE[o.exInt]?Math.round(EX_RATE[o.exInt][0]*(+o.exHrs||0)):0;
  const bmr=+s.bmr, amr=Math.round(bmr*amrPct/100), tmr=bmr+amr+exercise;
  const adj=program==='WLP'?(c.age>=40?-300:-500):program==='WGP'?(+o.gainAdj||500):0;
  const magicRaw=tmr+adj, magic=Math.max(1000,magicRaw), level=Math.min(2100,Math.max(1000,Math.floor(magic/100)*100));
  const fr=FAT_TABLE[c.gender][ageIdx(c.age)];
  const r0={date:s.date,weight:w,fat:+s.fat,visceral:num(s.visceral)?+s.visceral:'',water:num(s.water)?+s.water:'',metaAge:num(s.age)?+s.age:'',bmr};
  const fatLv=fatLevel(r0.fat,fr), visLv=r0.visceral===''?null:visLevel(r0.visceral);
  return {r0,idealLo,idealHi,program,diff,mSlow,mFast,fatKg,riceBags,bmr,amr,amrPct,exercise,tmr,adj,magicRaw,magic,level,fr,fatLv,visLv,waterStd:c.gender==='F'?50:60,w};
}
const roundCalc=(c,h,rd)=>{ const s=scanOn(h,rd.scanDate)||latestUsable(h); return s?calc(c,s,rd):null; };

let tab='eval';
const TABS=()=>[['eval',L3('评估讲解','Evaluation','Penilaian')],['meal',L3('神奇数字餐单','Magic Number','Nombor Ajaib')],['commit',L3('承诺书','Commitment','Komitmen')],['prog',L3('进度','Progress','Kemajuan')],['care',L3('关怀表','Care form','Borang')]];

function evalView(c,k){
  const r=k.r0, pc=k.program, fl=k.fatLv, vl=k.visLv, T=TX[lang]||TX.zh, P=evalPoints(c,k);
  const wOk=r.water>=k.waterStd, mOld=r.metaAge>c.age;
  const stat=(lab,v,sub,tone)=>`<div class="wpstat"><span class="sub">${lab}</span><b class="num">${v}</b>${sub?`<span class="sub lv-${tone||''}">${sub}</span>`:''}</div>`;
  return `<div class="wphero"><span class="wpprog p-${pc}">${pc}</span><div><b>${esc(c.name)}：${progName(pc)}</b>
      <div class="sub">${k.diff?`${pc==='WLP'?T.lose:T.gain} <span class="num">${k.diff} kg</span> · <span class="num">${T.months(k.mSlow)} — ${T.months(k.mFast)}</span> · `:''}${L3('标准体重','Ideal weight','Berat ideal')} <span class="num">${k.idealLo}–${k.idealHi} kg</span></div>
      <div class="sub">${L3('评估日期','Evaluation date','Tarikh penilaian')} ${esc(r.date)}</div></div></div>
    <div class="wpstats">${stat(L3('① 目前体重','① Weight','① Berat'),r.weight+' kg')}${stat(L3('② 体脂肪','② Body fat','② Lemak badan')+' · '+k.fatKg+' kg',r.fat+'%',lvName(fl[0]),fl[1])}
      ${vl?stat(L3('③ 内脏脂肪（标准 2–4）','③ Visceral fat (ideal 2–4)','③ Lemak dalaman (ideal 2–4)'),r.visceral,lvName(vl[0]),vl[1]):''}
      ${stat(L3('④ 标准体重','④ Ideal weight','④ Berat ideal'),k.idealLo+'–'+k.idealHi,k.diff?`${pc==='WLP'?T.lose:T.gain} ${k.diff} kg`:T.maintain)}
      ${r.water!==''?stat(L3(`⑤ 水分（标准 ${k.waterStd}%+）`,`⑤ Water (ideal ${k.waterStd}%+)`,`⑤ Air (ideal ${k.waterStd}%+)`),r.water+'%',wOk?L3('达标','Good','Cukup'):L3('不足','Low','Kurang'),wOk?'good':'bad'):''}
      ${r.metaAge!==''?stat(L3('⑥ 新陈代谢年龄','⑥ Metabolic age','⑥ Umur metabolik'),r.metaAge,mOld?L3(`比实际年龄老 ${r.metaAge-c.age} 岁`,`${r.metaAge-c.age} yrs older than real age`,`${r.metaAge-c.age} tahun lebih tua`):L3('年轻／相同','Younger / same','Lebih muda / sama'),mOld?'bad':'good'):''}</div>
    <ol class="wpseven">${P.map(([t,s])=>`<li><b>${t}</b><p>${s}</p></li>`).join('')}</ol>
    <p class="sub">${T.disclaimer}</p>`;
}
function mealView(c,k,rd,h,admin,rounds){
  const mode=rd.mode||'b', mp=mealPlan(k.level,mode);
  const adjLab=k.program==='WLP'?L3(`− 减重（${c.age>=40?'≥40 岁':'<40 岁'}）`,`− Weight loss (${c.age>=40?'40+':'under 40'})`,`− Turun berat (${c.age>=40?'40+':'bawah 40'})`):k.program==='WGP'?L3('+ 增重','+ Weight gain','+ Tambah berat'):L3('± 维持','± Maintain','± Kekal');
  const line=(a,b,bold)=>`<div class="wpcl${bold?' b':''}"><span>${a}</span><span class="num">${b}</span></div>`;
  return `<div class="wpmagic"><span class="sub">${L3('Magic Number 神奇数字','Magic Number','Nombor Ajaib')}</span><b class="num">${k.magic.toLocaleString()}</b><span class="sub">kcal / ${L3('天','day','hari')}</span></div>
    <div class="wpcalc">${line(L3('BMR 基础代谢率','BMR','BMR'),k.bmr)}${line(`+ AMR ${L3('活跃代谢','active metabolism','metabolisme aktif')}（${c.gender==='M'?L3('男','male','lelaki'):L3('女','female','perempuan')} ${k.amrPct}%）`,k.amr)}
      ${line('+ '+L3('运动','Exercise','Senaman'),k.exercise||'--')}${line(L3('TMR 总代谢率','TMR total','Jumlah TMR'),k.tmr,1)}${line(adjLab,k.adj?Math.abs(k.adj):0)}
      ${k.magicRaw<1000?line(L3('算出来（低于 1,000）','Calculated (below 1,000)','Dikira (bawah 1,000)'),k.magicRaw)+line(L3('最少用','Minimum','Minimum'),1000):''}${line('Magic Number',k.magic,1)}</div>
    <h4 class="wph">${L3('个人膳食计划','Personal meal plan','Pelan pemakanan peribadi')} · <span class="num">${k.level.toLocaleString()}</span> kcal · ${mt(MODES[mode])}</h4>
    <div class="wpmeal">${mp.rows.filter(([,it])=>it.length).map(([slot,it])=>`<div class="wpmr"><b>${mt(slot)}</b><span>${it.map(x=>mt(x[0])).join('<br>')}</span><span class="num">${it.map(x=>x[1]).join('<br>')}</span></div>`).join('')}
      <div class="wpmr tot"><b>${L3('总共','Total','Jumlah')}</b><span></span><span class="num">${mp.total}</span></div></div>
    ${k.magic>2100?`<p class="wpban">${L3(`Magic Number 超过 2,100：在小食时间加高热量的健康食物（坚果、牛油果、鸡蛋或水果），补到 ${k.magic} kcal。`,`Magic Number above 2,100: add healthy high-calorie food at snack time (nuts, avocado, eggs or fruit) up to ${k.magic} kcal.`,`Nombor Ajaib melebihi 2,100: tambah makanan sihat berkalori tinggi semasa snek (kacang, avokado, telur atau buah) sehingga ${k.magic} kcal.`)}</p>`:''}
    <p class="sub">${L3('温馨提醒：① 避免红肉（猪、牛、羊）② 认真遵守膳食计划 ③ 每日饮用 3–4 公升白开水。','Reminders: ① Avoid red meat (pork, beef, lamb) ② Follow the meal plan seriously ③ Drink 3–4 litres of plain water daily.','Peringatan: ① Elakkan daging merah (khinzir, lembu, kambing) ② Ikut meal plan secara serius ③ Minum 3–4 liter air kosong sehari.')}</p>
    <p class="sub">${c.gender==='M'?L3('蛋白质：男 25g+（3 匙 F1 + 3 匙 F3）','Protein: men 25g+ (3 scoops F1 + 3 scoops F3)','Protein: lelaki 25g+ (3 sudu F1 + 3 sudu F3)'):L3('蛋白质：女 20g+（3 匙 F1 + 2 匙 F3）','Protein: women 20g+ (3 scoops F1 + 2 scoops F3)','Protein: wanita 20g+ (3 sudu F1 + 2 sudu F3)')}</p>
    ${rounds.length>1?`<h4 class="wph">${L3('之前的神奇数字','Earlier Magic Numbers','Nombor Ajaib sebelum ini')}</h4><div class="wphist">${rounds.slice(0,-1).reverse().map((x,i)=>`<div><span>${L3('第','Round ','Pusingan ')}${rounds.length-1-i}${L3(' 次','','')} · ${esc(x.date)}</span><b class="num">${(+x.magic||0).toLocaleString()} kcal</b></div>`).join('')}</div>`:''}`;
}
function commitView(c,k,h,admin,first){
  const m=(h.plan&&h.plan.commit)||{}, L=CM[lang]||CM.zh, start=m.start||first.date, ed=admin&&VIEW.own, colon=L===CM.zh?'：':': ';
  const field=(key,type)=>ed?`<input class="inp wpcm" data-cm="${key}" type="${type||'text'}" value="${esc(m[key]||'')}">`:`<b>${esc(m[key]||'—')}</b>`;
  return `<div class="wppaper"><div class="wpptop"><span class="sub">V2.1 DEC 2024</span><span class="wptag">${L.tag}</span><h3>${L.title}</h3></div>
    <div class="wpq">${L.q}</div>
    <ol class="wpplist"><li>${L.i1(k.magic.toLocaleString())}<ul>${L.i1s.map(s=>`<li>${s}</li>`).join('')}</ul></li>
      <li>${L.i2}<div class="wpcd">${L.cd.map((t,i)=>`<label>${t}${colon}${field(['cdDate','cdTime','cdVenue','cdFee'][i],i===0?'date':'text')}</label>`).join('')}</div></li>
      <li>${L.i3}</li><li>${L.i4(addDays(start,5),addDays(start,9))}</li><li>${L.i5}</li><li>${L.i6}</li>
      <li>${L.i7}<br>${m.agreed&&!ed?`<b>${esc(m.goal||'—')}</b>`:`<input class="inp wpcm" data-cm="goal" value="${esc(m.goal||'')}" placeholder="${L3('例：减 10 公斤','e.g. lose 10 kg','cth. turun 10 kg')}">`}</li><li><b>${L.i8}</b></li></ol>
    <div class="wpfoot"><div><b>${L.sc}</b>${L.sci.map(([t,p])=>`<div class="wpcl"><span>${t}</span><span>${p}%</span></div>`).join('')}</div>
      <div><b>${L.rs}</b>${L.rsi.map(([p,t])=>`<div class="wpcl"><span>${p}</span><span>${t}</span></div>`).join('')}</div></div>
    ${ed?`<div class="field" style="margin-top:10px"><label>${L3('体验期第一天','Day 1 of the trial','Hari 1 percubaan')}</label><input class="inp wpcm" data-cm="start" type="date" value="${esc(start)}"></div>`:''}
    <div class="wpagree">${m.agreed?`<span class="badge approved">✓ ${L3('已同意','Agreed','Bersetuju')} · ${esc(m.at||'')}</span>`:admin?`<span class="badge pending">${L3('顾客还没按「我同意」','Not agreed yet','Belum bersetuju')}</span>`:`<button class="btn block" data-act="wpAgree">${L3('我同意，我会坚持到底','I agree and will see it through','Saya setuju dan akan teruskan hingga akhir')}</button>`}</div></div>`;
}
function progView(c,h,k0,rounds){
  const sc=(h.scans||[]).filter(s=>num(s.weight)&&s.date>=k0.r0.date), now=sc[sc.length-1], start=k0.r0.weight;
  const target=num(c.target)?+c.target:k0.program==='WLP'?k0.idealHi:k0.program==='WGP'?k0.idealLo:start;
  const cur=now?+now.weight:start, done=r1(start-cur), total=r1(start-target), left=r1(cur-target);
  const pct=total>0?Math.max(0,Math.min(100,Math.round(done/total*100))):0;
  return `<div class="wpprogtop"><div><span class="sub">${L3('开始','Start','Mula')}</span><b class="num">${start} kg</b><span class="sub">${esc(k0.r0.date)}</span></div>
      <div><span class="sub">${L3('现在','Now','Sekarang')}</span><b class="num">${cur} kg</b><span class="sub">${esc(now?now.date:k0.r0.date)}</span></div>
      <div><span class="sub">${L3('目标','Target','Sasaran')}</span><b class="num">${target} kg</b></div></div>
    ${k0.program==='WLP'?`<div class="wpbar"><i style="width:${pct}%"></i></div>
    <p class="wpsay">${done>0?L3(`已经减了 <b class="num">${done} kg</b>`,`Lost <b class="num">${done} kg</b> so far`,`Sudah turun <b class="num">${done} kg</b>`):L3('还没开始减，加油！','Not down yet, keep going!','Belum turun, teruskan!')}${left>0?L3(`，离目标还差 <b class="num">${left} kg</b>。`,`, <b class="num">${left} kg</b> to go.`,`, lagi <b class="num">${left} kg</b>.`):L3('，已经达到目标，恭喜！',' – target reached. Well done!',' – sasaran tercapai. Tahniah!')}</p>`:''}
    <div class="wptbl">${sc.slice().reverse().map((s,i,a)=>{ const prev=a[i+1]; const d=prev?r1(s.weight-prev.weight):null; return `<div><span>${esc(s.date)}</span><b class="num">${s.weight} kg</b><span class="num ${d==null?'':d<=0?'d-plus':'d-minus'}">${d==null?'':(d>0?'+':'')+d}</span></div>`; }).join('')}</div>
    ${typeof wfCharts==='function'?wfCharts({...h,scans:h.scans.filter(s=>s.date>=k0.r0.date),profile:{...(h.profile||{}),target}}):''}
    <p class="sub">${L3('每次量身后在「健康检测表」新增记录，这里就会更新。','Add each new scan in the health form and this page updates.','Tambah setiap rekod baharu dalam borang kesihatan dan halaman ini dikemas kini.')}</p>`;
}
function careView(c,d,mag){
  const sym=d.symptoms||[], meals=d.meals||{}, has=(arr,v)=>(arr||[]).includes(v);
  return `<div class="wpcare"><p class="sub">${L3('点一下就选，再点一下取消，会自动保存。','Tap to choose, tap again to undo. Saved automatically.','Tekan untuk pilih, tekan lagi untuk batal. Disimpan secara automatik.')}</p>
    <div class="cq"><h4><span class="cn">1</span>${L3('你觉得自己健康吗？','How healthy do you feel?','Adakah anda rasa sihat?')}</h4><div class="faces">${CARE_SELF.map(it=>faceBtn('data-care-self',d.self===it[0],it)).join('')}</div></div>
    <div class="cq"><h4><span class="cn">2</span>${L3('你有哪些身体状况？','Which of these do you have?','Apakah masalah kesihatan anda?')} <small>${L3(`（可选多个，已选 ${sym.length} 个）`,`(choose any, ${sym.length} chosen)`,`(boleh pilih banyak, ${sym.length} dipilih)`)}</small></h4>
      ${CARE_GROUPS.map(([g,items])=>`<div class="cg">${L3(...g)}</div><div class="ctiles">${items.map(it=>tileBtn('data-care-sym',it[0],has(sym,it[0]),it)).join('')}</div>`).join('')}</div>
    <div class="cq"><h4><span class="cn">3</span>${L3('药物与运动','Medication & exercise','Ubat & senaman')}</h4>
      <div class="cline"><span>💊 ${L3('目前有使用药物吗？','Are you on medication?','Adakah anda mengambil ubat?')}</span>${chipBtn('data-care-med','no',d.med==='no',NO())}${chipBtn('data-care-med','yes',d.med==='yes',YES())}
        ${d.med==='yes'?`<input class="inp ctext" data-care-text="medText" placeholder="${L3('什么药物？','Which medicine?','Ubat apa?')}" value="${esc(d.medText||'')}">`:''}</div>
      <div class="cline"><span>🏃 ${L3('运动习惯','Exercise habit','Tabiat senaman')}</span>${chipBtn('data-care-ex','no',d.ex==='no',NO())}${chipBtn('data-care-ex','sometimes',d.ex==='sometimes',L3('偶尔','Sometimes','Kadang-kadang'))}${chipBtn('data-care-ex','daily',d.ex==='daily',L3('每天','Every day','Setiap hari'))}${chipBtn('data-care-ex','weekly',d.ex==='weekly',L3('每周','Weekly','Setiap minggu'))}
        ${d.ex==='weekly'?`<input class="inp ctext short" data-care-text="exN" type="number" min="1" max="7" value="${esc(d.exN||'')}"> ${L3('次','times','kali')}`:''}</div></div>
    <div class="cq"><h4><span class="cn">4</span>${L3('为什么会导致胖／瘦？','Why are you over / under weight?','Kenapa berat badan berlebihan / kurang?')}</h4><div class="ctiles">${CARE_CAUSE.map(it=>tileBtn('data-care-cause',it[0],has(d.causes,it[0]),it)).join('')}</div></div>
    <div class="cq"><h4><span class="cn">5</span>${L3('以前试过什么方法减重／增重？','Have you tried to lose / gain weight before?','Pernah cuba turun / tambah berat sebelum ini?')}</h4><div class="ctiles">${CARE_TRIED.map(it=>tileBtn('data-care-tried',it[0],has(d.tried,it[0]),it)).join('')}</div>
      ${has(d.tried,'other')?`<input class="inp ctext" data-care-text="triedOther" placeholder="${L3('其他方法','Other method','Cara lain')}" value="${esc(d.triedOther||'')}">`:''}
      ${(d.tried||[]).some(x=>x!=='none')?`<h4 style="margin-top:12px">${L3('为什么没有效？','Why did it not work?','Kenapa tidak berkesan?')}</h4><div class="ctiles">${CARE_FAIL.map(it=>tileBtn('data-care-fail',it[0],has(d.fail,it[0]),it)).join('')}</div>`:''}</div>
    <div class="cq"><h4><span class="cn">6</span>${L3('你最主要的动机是？','What is your main motive?','Apakah motif utama anda?')}</h4><div class="faces">${CARE_MOTIVE.map(it=>faceBtn('data-care-motive',d.motive===it[0],it)).join('')}</div></div>
    <div class="cq"><h4><span class="cn">7</span>${L3('你的一天：进食时间','Your day: meal times','Hari anda: waktu makan')}</h4>
      <div class="cline"><span>☀️ ${L3('起床','Wake up','Bangun')}</span><input class="inp ctext short" type="time" data-care-text="wake" value="${esc(d.wake||'')}"><span>🌙 ${L3('就寝','Sleep','Tidur')}</span><input class="inp ctext short" type="time" data-care-text="sleep" value="${esc(d.sleep||'')}"></div>
      ${CARE_MEALS.map(it=>{ const key=it[0], mm=meals[key]||{}; return `<div class="cmeal"><div class="cmh"><span>${it[1]}</span><b>${cl(it)}</b><input class="inp ctext short" type="time" data-care-meal="${key}" data-f="time" value="${esc(mm.time||'')}"></div>
        <div class="cchips">${CARE_FOOD[key].map(f=>chipBtn('data-care-food',key+'|'+f,has(mm.items,f),foodName(f))).join('')}</div>
        <input class="inp ctext" data-care-meal="${key}" data-f="note" placeholder="${L3('其他（例：饭／菜／肉／蛋）','Others (e.g. rice / veg / meat / egg)','Lain-lain (cth. nasi / sayur / daging / telur)')}" value="${esc(mm.note||'')}"></div>`; }).join('')}
      <div class="cline"><span>😋 ${L3('最饿的时间','Hungriest time','Waktu paling lapar')}</span><input class="inp ctext short" type="time" data-care-text="hungry" value="${esc(d.hungry||'')}"><span>🥱 ${L3('最疲劳的时间','Most tired time','Waktu paling letih')}</span><input class="inp ctext short" type="time" data-care-text="tiredAt" value="${esc(d.tiredAt||'')}"></div></div>
    <div class="cq"><h4><span class="cn">8</span>${L3('喝水与习惯','Water & habits','Air & tabiat')}</h4>
      <div class="cline"><span>🥛 ${L3('每天喝水','Daily water','Air sehari')}</span><input class="inp ctext short" type="number" step="0.5" min="0" max="6" data-care-text="water" value="${esc(d.water||'')}"> ${L3('公升','litres','liter')}</div>
      <div class="cline"><span>☕ ${L3('喝咖啡／茶／酒','Coffee / tea / alcohol','Kopi / teh / alkohol')}</span>${chipBtn('data-care-coffee','no',d.coffee==='no',NO())}${chipBtn('data-care-coffee','yes',d.coffee==='yes',YES())}
        <span>🚬 ${L3('抽烟','Smoking','Merokok')}</span>${chipBtn('data-care-smoke','no',d.smoke==='no',NO())}${chipBtn('data-care-smoke','yes',d.smoke==='yes',YES())}</div>
      ${mag?`<div class="cline"><span>✨ ${L3('神奇数字','Magic Number','Nombor Ajaib')}</span><b class="num">${mag.toLocaleString()} kcal</b></div>`:''}</div></div>`;
}

/* ---- whole plan for one member (admin = coach in the staff app) ---- */
function body(phone,admin){
  lang=LANG;
  const m=S.members.find(x=>x.phone===phone)||{name:''}, h=hOf(phone), c=person(m,h), pl=h.plan||{}, rounds=pl.rounds||[];
  const tabs=`<div class="chips wpTabs">${TABS().map(([k,l])=>`<button class="chip ${tab===k?'on':''}" data-act="wpTab" data-v="${k}">${l}</button>`).join('')}</div>`;
  let inner='';
  if(tab==='care') inner=careView(c,h.care||{},rounds.length?+rounds[rounds.length-1].magic:0);
  else if(!rounds.length) inner=`<div class="empty">${admin?L3('还没有开减重计划。按上面「开计划」。','No plan yet. Tap "Start plan" above.','Belum ada pelan.'):L3('教练还没有帮你开减重计划。你可以先填「关怀表」。','Your coach has not started your plan yet. You can fill in the care form first.','Jurulatih belum memulakan pelan anda. Anda boleh isi borang penjagaan dahulu.')}</div>`;
  else {
    const k0=roundCalc(c,h,rounds[0]), rd=rounds[rounds.length-1], k=roundCalc(c,h,rd)||k0;
    if(!k0) inner=`<div class="empty">${L3('找不到计划用的量身记录。','The scan for this plan is missing.','Rekod untuk pelan ini tiada.')}</div>`;
    else if(tab==='eval') inner=evalView(c,k0);
    else if(tab==='meal') inner=mealView(c,k,rd,h,admin,rounds);
    else if(tab==='commit') inner=commitView(c,k,h,admin,rounds[0]);
    else inner=progView(c,h,k0,rounds);
  }
  return `<div class="wp" translate="no">${tabs}${inner}</div>`;
}
// Coach controls above the plan: start, start again (new Magic Number and meal plan), meal mode and exercise.
function adminBar(phone){
  const m=S.members.find(x=>x.phone===phone)||{}, h=hOf(phone), rounds=(h.plan&&h.plan.rounds)||[], miss=missing(m,h), rd=rounds[rounds.length-1]||{};
  if(!VIEW.own) return '';
  if(miss.length) return `<div class="wpbox"><b>开计划之前，还需要：</b><p class="sub" style="margin:4px 0 10px">${miss.join('、')}</p>
    <div class="btnrow" style="justify-content:flex-start"><button class="btn sm" data-act="wpProfile" data-ph="${esc(phone)}">填个人资料（性别、年龄、身高）</button><button class="btn sm ghost" data-act="wpScan" data-ph="${esc(phone)}">新增量身记录</button></div></div>`;
  const s=latestUsable(h);
  const opts=`<div class="row2"><div class="field"><label for="wp_mode">在 NC 吃哪一餐</label><select class="inp" id="wp_mode">${Object.entries(MODES).map(([k2,t])=>`<option value="${k2}" ${(rd.mode||'b')===k2?'selected':''}>${t}</option>`).join('')}</select></div>
    <div class="field"><label for="wp_ex">运动强度</label><select class="inp" id="wp_ex">${Object.keys(EX_RATE).map(k2=>`<option value="${k2}" ${(rd.exInt||'none')===k2?'selected':''}>${EXN[k2][0]}${EX_RATE[k2][0]?' · '+EX_RATE[k2][0]+' kcal/小时':''}</option>`).join('')}</select></div></div>
    <div class="field"><label for="wp_hrs">每天运动几小时</label><input class="inp num" id="wp_hrs" type="number" step="0.5" min="0" value="${esc(rd.exHrs||'')}"></div>`;
  if(!rounds.length) return `<div class="wpbox"><b>开减重计划</b><p class="sub" style="margin:4px 0 10px">用 ${esc(s.date)} 的量身记录（${s.weight} kg · 体脂 ${s.fat}% · BMR ${s.bmr}）算神奇数字和餐单。</p>${opts}<button class="btn block" data-act="wpStart" data-ph="${esc(phone)}">开计划</button></div>`;
  return `<div class="wpbox"><b>第 ${rounds.length} 次计划 · ${esc(rd.date)} · ${(+rd.magic).toLocaleString()} kcal</b>
    <details style="margin-top:8px"><summary class="sub" style="cursor:pointer">改这一次的餐别或运动</summary>${opts}<button class="btn sm" data-act="wpEdit" data-ph="${esc(phone)}">保存</button></details>
    <button class="btn ghost block" style="margin-top:10px" data-act="wpRenew" data-ph="${esc(phone)}">重新减重：用最新的量身记录（${esc(s.date)} · ${s.weight} kg）重新算神奇数字和餐单</button>
    <p class="sub" style="margin:6px 0 0">评估讲解和承诺书沿用第一次的；只有神奇数字和餐单会更新。</p></div>`;
}
let back=null; // phone whose plan sheet to reopen after the profile / scan form
function sheet(phone){
  const m=S.members.find(x=>x.phone===phone); if(!m) return;
  openSheet(`<h3>${nt(m.name)} · 减重计划</h3>${adminBar(phone)}${body(phone,true)}`);
  reSheet=()=>sheet(phone);
}
function vPlan(){
  const m=me(); if(!m) return loginView();
  return `<div class="sec-h"><h2 style="font-family:var(--f-display);font-size:30px">${L3('我的减重计划','My weight plan','Pelan berat saya')}</h2></div>${body(m.phone,false)}`;
}
// Card on the member's home page.
function homeCard(m){
  lang=LANG; const h=hOf(m.phone), rounds=(h.plan&&h.plan.rounds)||[], rd=rounds[rounds.length-1];
  return `<button class="dcard" data-act="go" data-v="plan"><span class="eb" style="color:var(--k2)">${L3('我的减重计划','My weight plan','Pelan berat saya')}</span><b>${rd?`<span class="num">${(+rd.magic).toLocaleString()}</span> <small>kcal</small>`:L3('填关怀表','Fill in care form','Isi borang')}</b><span class="sub">${rd?L3('神奇数字 · 餐单 · 进度','Magic Number · meals · progress','Nombor Ajaib · menu · kemajuan'):L3('教练会帮你开计划','Your coach will start your plan','Jurulatih akan mulakan pelan')}</span></button>`;
}

/* ---- saving ---- */
async function save(phone,bodyIn,admin){
  if(admin){ const r=await api('admin/health',{phone,...bodyIn}); const i=(S.health||[]).findIndex(x=>x.id===phone); if(i>=0) S.health[i]=r.health; else (S.health=S.health||[]).push(r.health); render(); return r; }
  return saveHealth(bodyIn);
}
function newRound(phone,keep){
  const m=S.members.find(x=>x.phone===phone)||{}, h=hOf(phone), c=person(m,h), s=latestUsable(h); if(!s) return null;
  const g=id=>{ const el=document.getElementById(id); return el?el.value:''; };
  const o={mode:g('wp_mode')||keep.mode||'b', exInt:g('wp_ex')||keep.exInt||'none', exHrs:+g('wp_hrs')||0};
  const k=calc(c,s,o);
  return {id:Date.now().toString(36), date:today(), scanDate:s.date, mode:o.mode, exInt:o.exInt, exHrs:o.exHrs, magic:k.magic, level:k.level, program:k.program};
}
async function act(a,b){
  const ph=b.dataset.ph;
  if(a==='wpTab'){ tab=b.dataset.v; if(reSheet) reSheet(); else render(); return true; }
  if(a==='wpProfile'){ back=ph; profileForm(ph); return true; }
  if(a==='wpScan'){ back=ph; scanForm(null,ph); return true; }
  if(a==='wpStart'||a==='wpRenew'||a==='wpEdit'){
    const h=hOf(ph), rounds=((h.plan&&h.plan.rounds)||[]).slice(), last=rounds[rounds.length-1]||{};
    let rd=newRound(ph,last); if(!rd) return true;
    if(a==='wpEdit'){ const m=S.members.find(x=>x.phone===ph)||{}, s=scanOn(h,last.scanDate)||latestUsable(h); const k=calc(person(m,h),s,rd); rd={...last,mode:rd.mode,exInt:rd.exInt,exHrs:rd.exHrs,magic:k.magic,level:k.level}; rounds[rounds.length-1]=rd; }
    else rounds.push(rd);
    if(a==='wpStart') tab='eval'; if(a==='wpRenew') tab='meal';
    try{ await save(ph,{op:'plan',rounds},true); toast(a==='wpStart'?'减重计划已开好，顾客在 App 里看得到':a==='wpRenew'?'已重新算神奇数字和餐单':'已保存'); sheet(ph); }catch(e){ toast('没有成功：'+e.message); }
    return true; }
  if(a==='wpAgree'){
    const m=me(); if(!m) return true; const goal=(document.querySelector('.wpcm[data-cm="goal"]')||{}).value||'';
    try{ await save(m.phone,{op:'commit',commit:{agreed:true,goal}},false); toast(L3('谢谢！已记录你的承诺','Thank you! Your commitment is saved','Terima kasih! Komitmen anda disimpan')); }catch(e){ toast(e.message); }
    return true; }
  return false;
}
// Care form taps and inputs (both the member and the coach can fill it in).
let careTimer=null, sheetPhone=null;
function updateCare(phone,admin,patch){
  const i=(S.health||[]).findIndex(x=>x.id===phone); const cur=i>=0?S.health[i]:{id:phone,scans:[],done:{},profile:{}};
  const next={...cur,care:{...(cur.care||{}),...patch}}; if(i>=0) S.health[i]=next; else (S.health=S.health||[]).push(next);
  if(reSheet) reSheet(); else render();
  clearTimeout(careTimer); careTimer=setTimeout(()=>save(phone,{op:'care',care:next.care},admin).catch(e=>toast('没有保存：'+e.message)),700);
}
const toggleIn=(arr,v)=>(arr||[]).includes(v)?arr.filter(x=>x!==v):[...(arr||[]),v];
function careClick(b){
  const admin=!!b.closest('.sheet'), phone=admin?sheetPhone:(me()||{}).phone; if(!phone) return;
  if(admin&&!VIEW.own) return toast('这是下线分店，只能看，不能改');
  const d=hOf(phone).care||{}, ds=b.dataset; let p=null;
  if(ds.careSelf) p={self:d.self===ds.careSelf?null:ds.careSelf};
  else if(ds.careSym) p={symptoms:toggleIn(d.symptoms,ds.careSym)};
  else if(ds.careMed) p={med:ds.careMed};
  else if(ds.careEx) p={ex:ds.careEx};
  else if(ds.careCause) p={causes:toggleIn(d.causes,ds.careCause)};
  else if(ds.careTried){ let t=toggleIn(d.tried,ds.careTried); t=(ds.careTried==='none'&&t.includes('none'))?['none']:t.filter(x=>x!=='none'); p={tried:t}; }
  else if(ds.careFail) p={fail:toggleIn(d.fail,ds.careFail)};
  else if(ds.careMotive) p={motive:d.motive===ds.careMotive?null:ds.careMotive};
  else if(ds.careCoffee) p={coffee:ds.careCoffee};
  else if(ds.careSmoke) p={smoke:ds.careSmoke};
  else if(ds.careFood){ const [key,f]=ds.careFood.split('|'); const meals={...(d.meals||{})}, mm={...(meals[key]||{})}; let it=toggleIn(mm.items,f); it=(f==='没有'&&it.includes('没有'))?['没有']:it.filter(x=>x!=='没有'); mm.items=it; meals[key]=mm; p={meals}; }
  if(p) updateCare(phone,admin,p);
}
function careChange(t){
  const admin=!!t.closest('.sheet'), phone=admin?sheetPhone:(me()||{}).phone; if(!phone) return;
  if(admin&&!VIEW.own) return;
  const d=hOf(phone).care||{};
  if(t.dataset.careText) updateCare(phone,admin,{[t.dataset.careText]:t.value.trim()});
  else if(t.dataset.careMeal){ const meals={...(d.meals||{})}; meals[t.dataset.careMeal]={...(meals[t.dataset.careMeal]||{}),[t.dataset.f]:t.value.trim()}; updateCare(phone,admin,{meals}); }
}
// Commitment fields the coach fills in (date, venue, goal...); the member's goal is sent with "I agree".
function cmChange(t){
  if(!t.closest('.sheet')||!isAdmin||!VIEW.own) return; const phone=sheetPhone; if(!phone) return;
  save(phone,{op:'commit',commit:{[t.dataset.cm]:t.value.trim()}},true).then(()=>toast('已保存')).catch(e=>toast('没有保存：'+e.message));
}
document.addEventListener('click',e=>{ const b=e.target.closest('.wpcare button'); if(b){ e.preventDefault(); careClick(b); } });
document.addEventListener('change',e=>{ const t=e.target; if(t.closest&&t.closest('.wpcare')) careChange(t); else if(t.classList&&t.classList.contains('wpcm')) cmChange(t); });
return {body, sheet:p=>{ sheetPhone=p; sheet(p); }, vPlan, homeCard, act, backTo:()=>{ const p=back; back=null; return p; }};
})();
