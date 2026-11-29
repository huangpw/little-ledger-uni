/** Replace design-specific header wrappers with the shared native navigation bar. */
function viewAt(source, start) {
  const open = /^<view\b[^>]*>/.exec(source.slice(start));
  if (!open) throw new Error('Expected header view');
  let depth = 0;
  for (const tag of source.slice(start).matchAll(/<\/?view\b[^>]*>/g)) {
    depth += tag[0].startsWith('</') ? -1 : 1;
    if (!depth) return { start, end: start + tag.index + tag[0].length, open: open[0], inner: source.slice(start + open[0].length, start + tag.index), html: source.slice(start, start + tag.index + tag[0].length) };
  }
  throw new Error('Unclosed header view');
}
function children(source) {
  const result=[];let cursor=0;
  while(cursor<source.length){
    while(/\s/.test(source[cursor]||'')&&cursor<source.length)cursor++;
    if(cursor>=source.length)break;
    if(source.startsWith('<view',cursor)){const child=viewAt(source,cursor);result.push(child.html);cursor=child.end;}
    else {const match=/^<(text|image)\b[\s\S]*?<\/\1>/.exec(source.slice(cursor));if(!match)break;result.push(match[0]);cursor+=match[0].length;}
  }
  return result;
}
const escaped=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
exports.extractNavbar=function(source,id,title){
  if(source.includes("from '@/components/ledger-navbar.uvue'"))return source;
  let match=/<view\b[^>]+:style="\{ paddingTop: safeTop \+ 'px' \}"[^>]*>/.exec(source);
  if(!match&&[27,30].includes(id))match=new RegExp('<view class="s'+id+'-3">').exec(source);
  if(!match)return source;
  const header=viewAt(source,match.index);
  const rowStart=header.inner.indexOf('<view');
  if(rowStart<0)return source;
  const row=viewAt(header.inner,rowStart);
  const parts=children(row.inner);
  const heading=header.html.match(/<text[^>]*>([^<]*[\u4e00-\u9fff][^<]*)<\/text>/);
  if(heading)title=heading[1].trim();
  const showBack=/[\ue5c4\ue2ea\ue5cd]/.test(header.html)||id===33;
  const backAction=/@tap[^=]*="([^"]+)"/.exec(header.html)?.[1]||'tap(0)';
  const showLogo=header.html.includes('/static/design/app-logo.png');
  const backIcon=header.html.includes('\ue5cd')?' back-icon="\ue5cd"':'';
  let attrs=`title="${escaped(id===33?'':title)}" :show-logo="${showLogo}"`;
  if(showBack)attrs+=` show-back :auto-back="false" @back="${backAction}"${backIcon}`;
  let right='',body='';
  if(id===26){body=parts[1]||'';right=parts.slice(2).join('\n');}
  else if(id!==33){
    const titleIndex=parts.findIndex(part=>part.includes(title));
    right=parts.slice(titleIndex+1).join('\n');
    if(titleIndex<0)right='';
  }
  // Main screens use the component's standard search/avatar UI.
  if([1,8,10].includes(id)){attrs+=` show-search avatar="/static/design/asset-c443370500d6.jpg" @search="${backAction}"`;right='';}
  const inner=body+(right?`<template #right>${right}</template>`:'');
  const replacement=`<ledger-navbar ${attrs}>${inner}</ledger-navbar>`;
  source=source.slice(0,header.start)+replacement+source.slice(header.end);
  source=source.replace(/:style="\{ paddingTop: \(56 \+ safeTop\) \+ 'px' \}"/g,'style="padding-top: 0px;"');
  // Preserve all content and event handlers; remove styles owned only by the old header.
  const former=new Set([...header.html.matchAll(/class="([^"]+)"/g)].flatMap(m=>m[1].split(/\s+/)));
  const template=source.slice(0,source.indexOf('</template>'));
  const used=new Set([...template.matchAll(/class="([^"]+)"/g)].flatMap(m=>m[1].split(/\s+/)));
  source=source.replace(/\.([\w-]+)\s*\{[^}]*\}/g,(rule,name)=>former.has(name)&&!used.has(name)?'':rule);
  source=source.replace(/(<script setup lang="uts">\s*)/,'$1import LedgerNavbar from \'@/components/ledger-navbar.uvue\';\n');
  return source;
};
