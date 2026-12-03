/** Convert the supplied design snapshots into native uni-app x views.
 * HTML and browser CSS are build inputs only; no web-view is used at runtime.
 */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const { writeRecordComponent } = require('./record-components.cjs');
const { extractNavbar } = require('./navbar-component.cjs');
const { applyPageSpacing } = require('./spacing.cjs');
const { normalizeStyleDimensions } = require('./style-units.cjs');
const { refactorWishEditDraftStyles } = require('./wish-edit-draft-styles.cjs');
const { dependency, readWebPagesConfig } = require('./runtime.cjs');
const projectRoot = path.resolve(__dirname, '..');
const pagesConfig = readWebPagesConfig();
const routesSource = fs.readFileSync(path.join(projectRoot, 'services/routes.uts'), 'utf8');
const screenPaths = JSON.parse(routesSource.split(' = ')[1].trim().replace(/;$/, ''));
const sharp=dependency('sharp');
const designData = path.join(__dirname, 'design-data');
const draftRoot = path.join(designData, 'generated');
fs.mkdirSync(path.join(draftRoot, 'static/design'), { recursive: true });
const icons=JSON.parse(fs.readFileSync(path.join(__dirname,'material-symbols.json')));
const assets=JSON.parse(fs.readFileSync(path.join(__dirname,'design-assets.json')));
const screens={1:'首页',2:'账单详情',3:'新增收支分类',4:'隐私服务',5:'预算管理',6:'数据导出',7:'关于我们',8:'账单明细',9:'绑定备用邮箱',10:'统计',11:'我的账户',12:'主题设置',13:'收支分类',14:'记账提醒',15:'成就徽章',16:'解锁成就',17:'收入记账',18:'账户转账',19:'新增账户',20:'我的',21:'支出记账',22:'个人资料',25:'成就海报',26:'搜索账单',27:'心愿清单',28:'存入心愿金库',29:'添加心愿商品',30:'心愿卡片',31:'心愿商品详情',32:'金库转出',33:'登录',34:'注册用户',35:'找回密码'};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const js=s=>JSON.stringify(String(s)).replace(/</g,'\\u003c');
const textOf=n=>n.text??(n.children||[]).map(textOf).join(' ').replace(/\s+/g,' ').trim();
const cleanText=n=>n.text??(n.attrs?.class?.includes('material-symbols')?'':(n.children||[]).map(cleanText).join(' ').replace(/\s+/g,' ').trim());
let jobs=[],coverage=[];
(async()=>{
for(const [key,title] of Object.entries(screens)){
 if(process.env.LEDGER_ONLY_SCREEN && Number(key)!==Number(process.env.LEDGER_ONLY_SCREEN))continue;
 const route = screenPaths[Number(key)].slice(1);
 const [pagePath, query] = route.split('?');
 const recordMode = new URLSearchParams(query).get('type');
 if(process.env.LEDGER_RECORD_COMPONENTS_ONLY && !recordMode) continue;
 const id=Number(key),tree=JSON.parse(fs.readFileSync(path.join(__dirname,`design-data/${id}.json`)));
 let seq=0,styles=[],layoutNodes=[],fields=[],controls=[],bindings=[],events=[],toggles=[],groups={},modals=[],pending=[];
 function decl(css,n,isText){
  const out={};
  if(!isText){out['display']='flex';out['flex-direction']='column';out['box-sizing']='border-box';out['flex-shrink']='1';}
  const zero=new Set(['padding-top','padding-right','padding-bottom','padding-left','margin-top','margin-right','margin-bottom','margin-left','border-top-width','border-right-width','border-bottom-width','border-left-width']);
  for(let [p,v] of Object.entries(css)){
   if(v==null||v===''||v==='normal'||v==='none'&&['background-image','box-shadow'].includes(p))continue;
   if(p==='display'){if(v==='none')continue;if(!isText)out.display='flex';continue;}
   if(p.startsWith('grid-')||['gap','row-gap','column-gap','box-sizing','white-space','object-fit'].includes(p))continue;
   if(['max-width','max-height','min-width','min-height'].includes(p)&&v.includes('%')){if(p==='min-width')out.width=v;continue;}
   if(['overflow-x','overflow-y'].includes(p)){if(v==='hidden')out.overflow='hidden';continue;}
   if(v==='flow-start')v='flex-start';if(v==='flow-end')v='flex-end';if(p==='align-items'&&v==='baseline')v='flex-end';if(p==='text-align'&&v==='justify')v='left';
   if(p==='font-family'){if(isText)out[p]=n.attrs?.class?.includes('material-symbols')?'LedgerSymbols':v.includes('Jakarta')?'LedgerNumbers':'sans-serif';continue;}
   if(p==='text-decoration-line')continue;
   if(['font-size','font-weight','line-height','letter-spacing','text-align','color'].includes(p)&&!isText)continue;
   if(p==='text-align'&&v==='start')v='left';
   if(p==='text-align'&&v==='end')v='right';
   if(zero.has(p)&&parseFloat(v)===0)continue;
   if(p.startsWith('border-')&&p.endsWith('-style')&&v==='none')continue;
   if(p==='opacity'&&v==='1')continue;
   if(p==='min-width'&&v==='0px')v='0px';
   if((p==='width'||p==='height')&&v==='auto')continue;
   if(p==='position'&&v==='sticky')v='relative';
   if(p==='background-image'&&(v.includes('url(')||v.includes('repeating-')))continue;
   if(p==='transform'&&v.startsWith('matrix(')){
    const a=v.slice(7,-1).split(',').map(Number);const angle=Math.atan2(a[1],a[0])*180/Math.PI;const sx=Math.hypot(a[0],a[1]),sy=Math.hypot(a[2],a[3]);v=`translate(${a[4]}px, ${a[5]}px)`;if(angle)v+=` rotate(${angle}deg)`;if(sx!==1||sy!==1)v+=` scale(${sx}, ${sy})`;
   }
   if(p==='box-shadow'){
    const s=v.match(/rgba?\([^)]*\)\s+[^,]+/g);if(s){v=s.filter(x=>!x.startsWith('rgba(0, 0, 0, 0)')).slice(-1)[0]||'none';}
    if(v==='none')continue;
   }
   if(p==='background-color'&&v==='rgba(0, 0, 0, 0)')continue;
   if(v==='100vh')v='844px';if(v==='100vw')v='100%';
   v=normalizeStyleDimensions(v);
   out[p]=v;
  }
  if(isText){out['flex-shrink']=css['flex-shrink']??'1';if(n.attrs?.class?.includes('truncate')){out['overflow']='hidden';out['text-overflow']='ellipsis';out['white-space']='nowrap';}}
  return out;
 }
 function action(n){
  const t=cleanText(n).trim(),raw=textOf(n),a=n.attrs||{},on=a.onclick||'',cls=a.class||'',label=a['aria-label']||'';
  if(n.inNav && raw==='add')return 'go:21';
  if(/成就徽章|已点亮|生活更有掌控感/.test(t)&&id===20)return 'go:15';
  if(id===15&&/百日自律|初启账途|百笔记载/.test(t))return 'go:16';
  if(a.id==='logo'&&id===7)return 'go:33';
  if([27,30].includes(id)&&raw==='add')return 'go:29';
  if([27,30].includes(id)&&t.includes('富士 XT-5'))return 'go:31';
  if(t==='查看历史归档')return 'go:26';
  if(id===29&&t==='智能识别')return 'recognize';
  if(/全部维度/.test(t))return 'go:13';

  if(label.includes('导出'))return 'go:6';
  if(label.includes('编辑心愿'))return 'go:29';
  if(label.includes('上传')||raw==='photo_camera'&&[21,29].includes(id))return 'avatar';
  if(t.includes('新增资金账户'))return 'go:19';
  if(id===20&&t.startsWith('我的账户'))return 'go:11';
  if(id===20&&t.startsWith('心愿清单'))return 'go:27';
  if(a.id?.includes('clear')||on.includes('clearAccount'))return 'clear';
  if([28,32].includes(id)&&/^(¥[\d,]+|全额)/.test(t))return 'amount:'+t.replace(/[^\d.]/g,'');
  if(a.id==='inputBudgetVal')return null;
  if(/history\.back|history.length/.test(on)||/^(arrow_back|arrow_back_ios_new|close)$/.test(raw))return 'back';
  if(a.alt==='Profile'||a.alt==='头像')return 'go:22';
  if(n.tag==='nav')return null;
  const routes={'首页':1,'账单':8,'统计':10,'我的':20,'记一笔':21,'查看账单':8,'消费统计':10,'预算管理':5,'我的账户':11,'收支分类':13,'新增账户':19,'新增分类':3,'添加分类':3,'主题设置':12,'记账提醒':14,'隐私服务':4,'关于我们':7,'数据导出':6,'成就徽章':15,'心愿清单':27,'全部心愿':27,'添加心愿商品':29,'个人资料':22,'立即免费注册':34,'去登录':33,'忘记密码？':35,'邮箱地址':9};
  if(routes[t])return `go:${routes[t]}`;
  if(/立即免费注册|还没有账号/.test(t))return 'go:34';
  if(/想起密码|去登录/.test(t))return 'go:33';
  if(/忘记密码/.test(t))return 'go:35';
  if(/toggleBalance|visibility/.test(on+a.id+raw)&&!/password|pwd/i.test(on+a.id))return 'visibility';
  if(/toggle.*(Password|Visibility)|toggleVisibility|visibility_off/.test(on+raw))return 'password';
  if(/search/.test(raw)&&t.length<8&&id!==26)return 'go:26';
  if(/notifications/.test(raw)&&t.length<8&&id===1)return 'go:14';
  if(raw==='settings')return 'go:22';
  if(id===1&&/查看全部/.test(t))return 'go:8';
  if(/存入|存一笔/.test(t)&&![28,29].includes(id))return 'go:28';
  if(/金库转出/.test(t)&&id!==32)return 'go:32';
  if(/编辑心愿|编辑.*商品/.test(t))return 'go:29';
  if(/去佩戴|分享成就/.test(t))return 'go:25';
  if(/陈列室/.test(t))return 'go:15';
  if(/更换|头像/.test(t)&&id===22)return 'avatar';
  if(/退出.*(账号|登录)|确认退出/.test(t))return 'logout';
  if(/获取验证码|发送验证码|sendCode|startCountDown|sendSmsCode/.test(t+on))return 'code';
  if(/隐私|用户协议|服务条款|保护指引/.test(t))return 'go:4';
  if(/删除|清空.*数据|粉碎/.test(t)||/confirmDelete/.test(on))return 'delete';
  if(/openBudgetModal/.test(on)||/调整总预算|批量调整/.test(t))return 'budget';
  if(/closeBudgetModal/.test(on))return 'close:budgetModal';
  if(/saveBudget/.test(on)||/确认更新预算/.test(t))return 'save:budget';
  if(/selectIcon\('/.test(on))return 'choice:icon:'+on.match(/selectIcon\('([^']+)/)[1];
  if(/selectColor\('/.test(on))return 'choice:color:'+on.match(/selectColor\('([^']+)/)[1];
  if(/setBudgetValue\('/.test(on))return 'value:budget:'+on.match(/setBudgetValue\('([^']+)/)[1];
  if(/selectFormat\('/.test(on))return 'choice:format:'+on.match(/selectFormat\('([^']+)/)[1];
  if(/switchLoginMode\('/.test(on))return 'loginmode:'+on.match(/switchLoginMode\('([^']+)/)[1];
  if(/setDateRange\('/.test(on))return 'choice:range:'+on.match(/setDateRange\('([^']+)/)[1];
  if(/triggerExport|生成并导出|导出.*(报表|清单)|快速导出/.test(t+on))return 'export';
  if(/保存高清海报|downloadPoster/.test(t+on))return 'poster';
  if(/复制|content_copy/.test(t+raw))return 'copy';
  if(/测试通知|测试提醒/.test(t))return 'test-reminder';
  if(/保存分类/.test(t))return 'save:category';
  if(/保存并开启|保存.*提醒/.test(t))return 'save:reminder';
  if(/保存|完成设置|应用.*主题/.test(t))return 'save:settings';
  if(/确认并完成绑定/.test(t))return 'save:email';
  if(/确认存入|submitDeposit/.test(t+on))return 'save:deposit';
  if(/确认转出|submitWithdrawal/.test(t+on))return 'save:withdraw';
  if(/创建心愿/.test(t))return 'save:wish';
  if(/注册并|handleRegister/.test(t+on))return 'register';
  if(/确认重置|resetPassword/.test(t+on))return 'reset';
  if(/立即登录|triggerLogin/.test(t+on))return 'login';
  if(/已阅读并知悉/.test(t))return 'back';
  if(/检查新版本|checkUpdate/.test(t+on))return 'update';
  if(/意见|反馈/.test(t))return 'feedback';
  if(/评分/.test(t))return 'rating';
  if(/clearAccountInput/.test(on))return 'clear';
  if(id===21||id===17||id===18){
   if(t==='支出')return 'go:21';if(t==='收入')return 'go:17';if(t==='转账')return 'go:18';
   if(/^(\d|\.|\+|−|-)$/.test(t))return 'key:'+t;
   if(/backspace/.test(raw))return 'key:delete';
   if(/完成|再记一笔/.test(t))return 'save:record';
   if(/日期|今天/.test(t)||raw==='today')return 'date';
  }
  if(/日历|选择月份|年\d*月|^2026年11月$/.test(t)||a.id==='monthPickerTrigger')return 'month';
  if(/新增|^add$/.test(t+raw)&&[27,30].includes(id))return 'go:29';
  if(id===13&&/餐饮美食|日用购物|市内交通|住房物业/.test(t))return 'go:3';
  if(id===11&&/微信支付|支付宝|招商银行|现金/.test(t))return 'go:19';
  if(id===22&&/电子邮箱/.test(t))return 'go:9';
  if(id===22&&/修改登录密码/.test(t))return 'go:35';
  if(id===20&&/柒小七/.test(t))return 'go:22';
  if(id===20){for(const [label,dest]of Object.entries(routes))if(t.startsWith(label)||t.includes(label)&&label.length>=4)return 'go:'+dest;}
  if([27,30].includes(id)&&/富士|升降桌|Kindle|AirPods|川西|机械键盘/.test(t))return 'go:31';
  if([1,8,26].includes(id)&&/早餐|地铁|午餐|超市|工资|星巴克|滴滴|屈臣氏/.test(t))return 'go:2';
  if(/查看大图|凭证|小票/.test(t)&&[2,31].includes(id))return 'receipt';
  if(/^编辑$|编辑记录/.test(t))return 'go:21';
  if(/^全部维度/.test(t))return 'go:13';
  if(/^全部徽章|^已点亮|^探索中/.test(t))return 'choice:badges:'+t;
  if(/导出/.test(t))return 'go:6';
  if(/删除搜索|delete_sweep/.test(raw))return 'clear-history';
  if(/返回个人中心|暂不绑定/.test(t))return 'go:20';
  if(/close/.test(raw)&&t==='')return 'back';
  if(a.role==='switch'||/toggleSwitch/.test(on))return 'switch';
  if(on||n.tag==='button'||n.tag==='a'||n.tag==='label')return 'choice:'+(a['data-group']||n.parentId||'options')+':'+(t||a['aria-label']||raw);
  return null;
 }
 function render(n,parent=null,forced={}){
  if(n.text!=null){const s=n.text.replace(/\s+/g,' ').trim();if(!s)return ''; const tc=`s${id}-raw-${++seq}`; const typography=Object.fromEntries(Object.entries(decl(parent?.css||{},parent||{},true)).filter(([p])=>['font-size','font-weight','font-family','line-height','letter-spacing','text-align','color'].includes(p)));styles.push(`.${tc} { ${Object.entries(typography).map(([p,v])=>p+':'+v+';').join(' ')} }`); return `<text class="${tc}">${esc(s)}</text>`;}
  if(n.tag==='nav')return '';
  const a=n.attrs||{},cls=a.class||'';if(['style','script','meta','link','title','noscript'].includes(n.tag))return '';
  if(n.tag==='svg'&&(!n.rect.width||!n.rect.height))return '';
  const cid=`s${id}-${++seq}`;n.parentId=parent?.attrs?.id||parent?.uid||'';n.uid=cid;n.inNav=n.tag==='nav'||parent?.inNav;
  if(id===8&&cls==='px-margin space-y-space-md mt-space-xs pb-space-lg')return '<bill-list :filter="ledgerFilter" />';
  layoutNodes.push({className:cid,parent:parent?.uid||null,tag:n.tag,attrs:n.attrs,css:n.css,rect:n.rect});
  const isIcon=cls.includes('material-symbols'),hasBlock=(n.children||[]).some(c=>c.tag&&!['span','strong','b','em','i','small','br'].includes(c.tag)),leaf=!hasBlock&&!['div','header','nav','main','section','footer','form','button','a','label','article','ul','li','aside'].includes(n.tag);
  let tag=isIcon||leaf?'text':'view';if(n.tag==='body')tag='view';if(n.tag==='img'||n.tag==='svg')tag='image';if(n.tag==='input'||n.tag==='textarea')tag=n.tag;
  const css=decl(n.css||{},n,tag==='text'||tag==='input'||tag==='textarea');Object.assign(css,forced);
  if(cls.includes('aspect-'))css.height=normalizeStyleDimensions(n.rect.height + 'px');
  if(n.css['background-image']?.includes('conic-gradient')){const imageFile=`donut-${id}-${seq}.png`;const svg=`<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg"><circle cx="100" cy="100" r="80" fill="none" stroke="#006a42" stroke-width="28"/></svg>`;jobs.push(sharp(Buffer.from(svg)).png().toFile(path.join(draftRoot,'static/design',imageFile)));css['background-color']='#006a42';}

  // Block formatting contexts become vertical native flex containers.
  if(tag==='view'&&!n.css['flex-direction'])css['flex-direction']=['flex','inline-flex'].includes(n.css.display)?'row':'column';
  if(tag==='view'&&!hasBlock&&!['flex','inline-flex','grid'].includes(n.css.display)&&n.tag!=='body'){css['flex-direction']='row';css['flex-wrap']='wrap';css['align-items']='center';}
  if(tag==='view'&&n.css.display==='grid'){css['flex-direction']='row';css['flex-wrap']='wrap';css['align-items']='stretch';}
  if(n.tag==='img'){css.width=css.width||normalizeStyleDimensions(Math.max(n.rect.width,32) + 'px');css.height=css.height||normalizeStyleDimensions(Math.max(n.rect.height,32) + 'px');}
  const nativeCss={...css};delete nativeCss['box-sizing'];delete nativeCss['white-space'];delete nativeCss['text-overflow'];
  const horizontal=cls.includes('overflow-x-auto')||cls.includes('overflow-x-scroll');
  if(horizontal){tag='scroll-view';css.height=css.height||normalizeStyleDimensions(Math.max(n.rect.height,44) + 'px');}
  let attr=`class="${cid}${isIcon?' symbol':''}"`;
  if(horizontal)attr+=' direction="horizontal" :show-scrollbar="false"';
  if(tag==='image'){
   if(n.svg){const digest=crypto.createHash('sha1').update(n.svg).digest('hex').slice(0,12),file='vector-'+digest+'.png';let svg=n.svg.replace(/ xmlns="[^"]*"/g,'').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/xmlns="http:\/\/www.w3.org\/2000\/svg"\s+xmlns=/,'xmlns=');if(!/\swidth=/.test(svg.split('>')[0]))svg=svg.replace('<svg ',`<svg width="${Math.max(n.rect.width,16)}" height="${Math.max(n.rect.height,16)}" `);jobs.push(sharp(Buffer.from(svg)).resize({width:Math.max(32,Math.ceil(n.rect.width*3)),height:Math.max(32,Math.ceil(n.rect.height*3)),fit:'fill'}).png().toFile(path.join(draftRoot,'static/design',file)).catch(e=>console.log('SVG',id,e.message)));attr+=` src="/static/design/${file}" mode="scaleToFill"`;css.width=css.width||'100%';css.height=css.height||normalizeStyleDimensions(Math.max(n.rect.height,32) + 'px');}
   else attr+=` src="${esc(assets[a.src]||a.src||'')}" mode="${n.css['object-fit']==='contain'?'aspectFit':'aspectFill'}"`;
  }
  let content='',dynamic='';
  if(tag==='input'||tag==='textarea'){
   if(a.type==='checkbox'||a.type==='radio'){
    const name='toggle'+toggles.length;toggles.push({name,value:a.checked!=null});tag='view';attr=`:class="${name} ? 'check-on' : 'check-box'" @tap="${name} = !${name}"`;content=`<text class="check-mark">{{ ${name} ? '${icons.check}' : '' }}</text>`;
    if(cls.includes('hidden')||cls.includes('sr-only'))attr+=' style="display: none;"';
   }else{
    const name='field'+fields.length;fields.push({name,id:a.id||name,value:a.value||textOf(n),placeholder:a.placeholder||'',type:a.type||'text',required:a.required!=null});
    const model=[28,32].includes(id)&&a.type==='number'?'amount':name;
    attr+=` v-model="${model}" placeholder="${esc(a.placeholder||'')}" :maxlength="${a.maxlength||140}"`;
    if(a.type==='password')attr+=' :password="!passwordVisible"';else if(['number','tel'].includes(a.type))attr+=` type="${a.type==='tel'?'number':'digit'}"`;
    attr+=' placeholder-class="placeholder"';
    if(a.id)attr+=` data-field="${esc(a.id)}"`;
    if(!css.height&&tag==='input')css.height='44rpx';css['min-width']='0';if(!css.width)css['flex']='1';
   }
  }else if(tag!=='image'){
   const children=(n.children||[]).filter(c=>c.text==null||c.text.trim().length>0);
   let gap=parseFloat(n.css.gap)||parseFloat(n.css['column-gap'])||0;
   const rowGap=parseFloat(n.css['row-gap'])||gap;
   const grid=n.css.display==='grid';const cols=grid?(n.css['grid-template-columns']||'').split(' ').length:0;
   let col=0;
   content=children.map((c,i)=>{
    const extra={};
    if(c.tag&&grid){const span=Number((c.css?.['grid-column']||'').match(/span (\d+)/)?.[1]||1);let cw=n.rect.width-(parseFloat(n.css['padding-left'])||0)-(parseFloat(n.css['padding-right'])||0);if(!cw)cw=358;extra.width=`${+((cw-gap*(cols-1))*span/cols/cw*100+(span-1)*gap/cw*100).toFixed(4)}%`;if(col+span<cols)extra['margin-right']=`${+(gap/cw*100).toFixed(4)}%`;extra['margin-bottom']=normalizeStyleDimensions(rowGap + 'px');col=(col+span)%cols;}
    else if(c.tag&&gap&&i<children.length-1)extra[n.css['flex-direction']==='column'?'margin-bottom':'margin-right']=normalizeStyleDimensions(gap + 'px');
    return render(c,n,extra);
   }).join('\n');
   if(tag==='text'){
    content=isIcon?esc(icons[textOf(n).trim()]||icons.circle||'○'):(n.children||[]).map(c=>c.text!=null?esc(c.text.replace(/\s+/g,' ')):render(c,n)).join('');
   }
   if(isIcon){css['font-family']='LedgerSymbols';css['font-weight']='400';css['line-height']=css['font-size']||'46rpx';}
   if(['heroBalance','heroIncome','heroExpense'].includes(a.id)){
    const expr=a.id==='heroBalance'?'money(monthlyBalance)':a.id==='heroIncome'?"'+¥' + money(monthlyIncome)":"'−¥' + money(monthlyExpense)";
    content=`{{ balanceVisible ? ${expr} : '••••' }}`;
   }
   if(tag==='text'&&!hasBlock&&textOf(n).trim()==='柒小七')content='{{ nickname }}';
   if([8].includes(id)&&tag==='text'){
    if(textOf(n).trim()==='¥ 4,819.50')content="{{ '¥ ' + money(monthlyExpense) }}";
    if(textOf(n).trim()==='¥ 8,500.00')content="{{ '¥ ' + money(monthlyIncome) }}";
    if(textOf(n).trim()==='¥ 3,680.50')content="{{ '¥ ' + money(monthlyBalance) }}";
   }
   if([1,27,28,30,31,32].includes(id)&&tag==='text'){
    const val=textOf(n).trim();
    if(val==='¥6,800')content="{{ '¥' + money(cameraSaved).replace('.00', '') }}";
    if(val==='¥6,800.00')content="{{ '¥' + money(cameraSaved) }}";
    if(val==='6,800')content="{{ money(cameraSaved).replace('.00', '') }}";
    if(val==='6,800.00')content="{{ money(cameraSaved) }}";
    if(['68%','68.0%'].includes(val))content="{{ cameraProgress.toFixed(0) + '%' }}";
   }
   if(a.id==='displayMasterBudget')content="{{ budgetDisplay }}";
   if(id===2&&tag==='text'){
    const val=textOf(n).trim();if(val==='咖啡下午茶')content='{{ selectedTransaction.note.split(" · ")[0] }}';
    if(val==='-¥32.00')content="{{ (selectedTransaction.kind === 'income' ? '+' : '−') + '¥' + money(selectedTransaction.amount) }}";
    if(val==='微信零钱')content='{{ selectedTransaction.account }}';
    if(val==='餐饮美食')content='{{ selectedTransaction.category }}';
    if(val==='燕麦拿铁大杯')content='{{ selectedTransaction.note.split(" · ").slice(-1)[0] }}';
    if(val==='今天 14:30 · 微信支付')content='{{ selectedTransaction.date + " · 微信支付" }}';
  }
  if(a.id==='charCount')content="{{ field0.length + '/12' }}";
   if(a.id==='btn-text'&&id===32)content="{{ '确认转出 ¥' + amountDisplay }}";
   if(id===28&&/确认存入/.test(textOf(n))&&tag==='text')content="{{ '确认存入 ¥' + amountDisplay }}";
   if(([17,18].includes(id)&&tag==='text'&&textOf(n).trim()===(id===17?'8,500.00':'2,000.00')) || (id===21&&tag==='text'&&textOf(n).trim()==='68.50'))content="{{ amountDisplay }}";
   const rowLink=(['div','section'].includes(n.tag)&&textOf(n).includes('chevron_right')&&![1,8,10].includes(id)&&!['main','body'].includes(n.tag)&&(n.children||[]).length<8);
   const wishCard=[27,30].includes(id)&&cls.includes('shadow-sm')&&cls.includes('rounded-xl')&&textOf(n).includes('富士');
   const badgeCard=id===15&&textOf(n).includes('百日自律')&&(n.children||[]).length<6;
   const clickable=rowLink||wishCard||badgeCard||n.tag==='button'||n.tag==='a'||n.tag==='label'||a.onclick||a.role==='switch'||cls.includes('cursor-pointer')||cls.includes('transaction-row')||(n.tag==='img'&&a.alt==='Profile');
   let act=clickable?action(n):null;
   if(a.role==='switch'||act==='switch'){
    const name='toggle'+toggles.length;toggles.push({name,value:a['aria-checked']==='true'||cls.includes('bg-primary')});attr+=` @tap="${name} = !${name}" :style="{ 'background-color': ${name} ? '#006a42' : '#d9dadc' }"`;
    content=`<view class="switch-knob" :style="{ 'align-self': ${name} ? 'flex-end' : 'flex-start' }"></view>`;css['justify-content']='center';css.padding='4rpx';
   }else if(act){
    const index=events.length;events.push({action:act,text:cleanText(n),id:a.id||cid});attr+=` @tap.stop="tap(${index})"`;
    if(act.startsWith('choice:')){const parts=act.split(':');attr+=` :style="choiceStyle(${esc(js(parts[1]))}, ${js(parts.slice(2).join(':')).replace(/"/g,"'")})"`;}
    controls.push({element:cid,label:cleanText(n)||textOf(n),action:act});
   }
  }
  if(n.css.display==='none'||cls.split(' ').includes('hidden')){
   const known={'budgetModal':'budgetOpen','pwd-field-group':"loginMode == 'pwd'",'sms-field-group':"loginMode == 'sms'",'fields-detail':'detailsOpen','phone-input-group':"loginMode != 'email'",'email-input-group':"loginMode == 'email'"};
   const expr=known[a.id]||'false';attr+=` v-if="${expr}"`;if(a.id==='budgetModal')css['display']='flex';
  }else if(a.id==='pwd-field-group')attr+=' v-if="loginMode == \'pwd\'"';
  if(a.id)attr+=` data-design-id="${esc(a.id)}"`;
  if(n.tag==='main'&&[11,27,30].includes(id))content+=`<add-list kind="${id===11?'accounts':'wishes'}" />`;
  if(horizontal)content=`<view class="h-row">${content}</view>`;
  if(n.tag==='header'&&n.css.position==='fixed')attr+=` :style="{ paddingTop: safeTopRpx + 'rpx' }"`;
  if(n.tag==='main'&&n.css['padding-top']==='56px')attr+=` :style="{ paddingTop: (108 + safeTopRpx) + 'rpx' }"`;

  if(n.tag==='body'){css['min-height']='1624rpx';delete css['height'];css.width='100%';css['background-color']=css['background-color']||'#f8f9fb';}
  styles.push(`.${cid} {\n${Object.entries(css).map(([p,v])=>`  ${p}: ${v};`).join('\n')}\n}`);
  if(tag==='input')return `<input ${attr} />`;
  return `<${tag} ${attr}>${content}</${tag}>`;
 }
 let markup=render(tree).replace(/\bmoney\(/g, 'formatMoney(');
 const fieldJSON=()=>`{ ${[...fields.map(f=>`${js(f.id)}: ${f.name}.value`),...toggles.map(t=>`${js(t.name)}: ${t.name}.value.toString()`)].join(', ')} }`;
 let script=`import { ref, computed, onMounted } from 'vue';\nimport { useLedgerScreen } from '@/services/screen';\nimport BillList from '@/components/bill-list.uvue';\nimport AddList from '@/components/add-list.uvue';\nimport { selectedTransaction, money, monthlyExpense, monthlyIncome, monthlyBalance, cameraSaved, cameraProgress, nickname } from '@/services/ledger';\nconst { dispatch, budgetDisplay, balanceVisible, passwordVisible, amount, amountDisplay, choices, choiceStyle, loginMode, budgetOpen, detailsOpen, ledgerFilter, safeTop, safeBottom } = useLedgerScreen(${id});\n`;
 if(markup.includes('safeTopRpx')) {
  script = "import { safeInsetRpx } from '@/services/layout';\n" + script;
  script += 'const safeTopRpx = safeInsetRpx(safeTop, uni.getWindowInfo().windowWidth);\n';
 }
 script+=`\nfunction formatMoney(value: number): string { return money(value); }\n`;
 for(const f of fields)script+=`const ${f.name} = ref(${js(f.value)});\n`;
 for(const t of toggles)script+=`const ${t.name} = ref(${t.value});\n`;
 script+=`onMounted(() => {\n const raw = uni.getStorageSync('little-ledger.screen.${id}');\n if (typeof raw === 'string' && raw.length > 0) {\n try { const saved = JSON.parse(raw) as UTSJSONObject; const values = saved['values'] as UTSJSONObject;\n ${fields.map(f=>`if (typeof values[${js(f.id)}] === 'string') ${f.name}.value = values[${js(f.id)}] as string;`).join('\n')}\n ${toggles.map(t=>`if (typeof values[${js(t.name)}] === 'string') ${t.name}.value = values[${js(t.name)}] === 'true';`).join('\n')}\n } catch (_) {}\n }\n});\n`;
 script+=`const actions: string[] = ${JSON.stringify(events.map(e=>e.action))};\nconst labels: string[] = ${JSON.stringify(events.map(e=>e.text))};\nfunction tap(index: number) {\n  const values = ${fieldJSON()};\n  dispatch(actions[index], labels[index], values);\n}\n`;
 const tabKey={1:'home',8:'ledger',10:'statistics',20:'profile'}[id];
 if(tabKey)script="import TabBar from '@/components/tab-bar.uvue';\n"+script;
 let output=`<!-- ${title}: reconstructed from design _${id}. Native components, no embedded HTML. -->\n<template>\n<page-shell>\n${markup}\n</page-shell>\n${tabKey ? `<tab-bar active="${tabKey}" />` : ''}\n</template>\n<script setup lang="uts">\nimport PageShell from '@/components/page-shell.uvue';\n${script}</script>\n<style>\n.s${id}-base { font-size: 26rpx; line-height: 38rpx; color: #191c1e; }\n${styles.join('\n')}\n</style>\n`;
 if(process.env.LEDGER_COLLECT_LAYOUT){fs.mkdirSync(path.join(designData,'layout'),{recursive:true});fs.writeFileSync(path.join(designData,'layout',id+'.json'),JSON.stringify(layoutNodes));continue;}
 const entry = {design:`_${id}`,path:route,title,controls:controls.length,fields:fields.length,actions:controls};
 if (id === 2) {
  const component = 'pages/ledger/components/bill-drawer.uvue';
  const target = path.join(draftRoot, component);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(projectRoot, component), target);
  coverage.push({...entry,component});
  continue;
 }
 if (recordMode) {
  const component = path.posix.join(path.posix.dirname(pagePath), 'components', recordMode + '-form.uvue');
  writeRecordComponent(draftRoot,id,recordMode,component,output.replace(/===/g,'==').replace(/!==/g,'!='));
  coverage.push({...entry,component});
  continue;
 }
 const file = pagePath + '.uvue';
 output=applyPageSpacing(extractNavbar(output,id,title),file);
 if (id === 29) output = refactorWishEditDraftStyles(output);
 const out=path.join(draftRoot,file);
 fs.mkdirSync(path.dirname(out),{recursive:true});
 fs.writeFileSync(out,output.replace(/[ \t]+$/gm,'').replace(/===/g,'==').replace(/!==/g,'!='));
 coverage.push(entry);
}
await Promise.all(jobs);
if(process.env.LEDGER_RECORD_COMPONENTS_ONLY||process.env.LEDGER_ONLY_SCREEN||process.env.LEDGER_COLLECT_LAYOUT) return;

// Record drafts replace the forms in the existing shared page.
const recordPage = screenPaths[21].slice(1).split('?')[0] + '.uvue';
fs.copyFileSync(path.join(projectRoot,recordPage),path.join(draftRoot,recordPage));
const paths = new Set(coverage.map(entry => entry.path.split('?')[0]));
const pages = {
 ...pagesConfig,
 pages: pagesConfig.pages.filter(page => paths.has(page.path)),
 subPackages: pagesConfig.subPackages.map(subPackage => ({
  ...subPackage,
  pages: subPackage.pages.filter(page => paths.has(subPackage.root + '/' + page.path))
 })).filter(subPackage => subPackage.pages.length > 0)
};
const draftPaths = screenPaths.map(route => paths.has(route.slice(1).split('?')[0]) ? route : '');
fs.mkdirSync(path.join(draftRoot, 'services'), { recursive: true });
fs.writeFileSync(path.join(draftRoot,'pages.json'),JSON.stringify(pages,null,2)+'\n');
fs.writeFileSync(path.join(draftRoot,'coverage.json'),JSON.stringify(coverage,null,2)+'\n');
fs.writeFileSync(path.join(draftRoot,'services/routes.uts'),`export const screenPaths: string[] = ${JSON.stringify(draftPaths)};\n`);
console.log('Generated', coverage.length, 'page drafts in', draftRoot);
})();
