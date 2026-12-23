export const scenes = [
  {id:'futian',name:'福天宫',realm:'天界',place:'三十三重天',description:'福心殿前古柳垂枝，凤雏常在树下与弟子对酌论道。远处云海浮动，龙鸟与瑞兽往来。',lore:'三界建筑志',image:'futian.webp'},
  {id:'lingxiao',name:'灵霄宝殿',realm:'天界',place:'三十三重天',description:'玉帝张友仁理政之所，三界重大事务在此裁决。殿内悬有照妖镜，守卫各守其职。',lore:'三界建筑志'},
  {id:'yuhua',name:'玉华宫',realm:'天界',place:'三十三重天',description:'三界藏书禁地，藏有周天万界可寻之典籍。凤翱在此抄书，禁书阁封存失传秘典。',lore:'三界建筑志'},
  {id:'guanghan',name:'广寒宫',realm:'天界',place:'三十四重天',description:'月华宫之侧，清冷幽寂，终年桂香缭绕。宫外月桂树下常有玉兔捣药。',lore:'三界建筑志'},
  {id:'naihe',name:'奈何桥',realm:'冥界',place:'冥界入口',description:'亡灵渡桥方入冥界正式区域。司马懿镇守此处，孟婆在桥头设汤。',lore:'三界建筑志'},
  {id:'ghost',name:'鬼域',realm:'冥界',place:'冥界外围',description:'不肯渡过奈何桥的亡魂在此游荡，怨气深重，寻常仙家不敢轻入。',lore:'三界建筑志'},
  {id:'worldtree',name:'世界树',realm:'诸界',place:'宇宙秩序之中',description:'受造秩序中的圣木。树灵奥安塔克曾在树中苏醒，枝叶与根系承载着漫长的记忆。',lore:'世界树与科技纪元'}
];

// 场景关系与建筑轮廓示意，供尚无绘制原画的地点使用。
export function sceneIllustration(id) {
  const palettes = {
    lingxiao:['#e9bd78','#a85f43','#76564a','#463e3d','#f3d995'],
    yuhua:['#9fc7c0','#628e88','#496d68','#294d4d','#e8ce94'],
    guanghan:['#aebcdb','#7186ae','#485b83','#273b62','#e8e8f6'],
    naihe:['#a59a9f','#766779','#55495f','#302e45','#d8b58c'],
    ghost:['#879b96','#586d68','#384e4d','#263b3d','#b8c9a0'],
    worldtree:['#a5c5aa','#689a80','#40755f','#254c43','#e8ce83']
  };
  const [sky,mid,far,ink,light] = palettes[id] || palettes.yuhua;
  const mountain = (y, color, seed) => {
    let points = '0,360';
    for(let x=0;x<=960;x+=24) {
      const h = y + 31*Math.sin(x/75+seed) + 19*Math.sin(x/29+seed*3) + 9*Math.cos(x/13);
      points += ' '+x+','+Math.round(h);
    }
    return '<polygon points="'+points+' 960,360" fill="'+color+'"/>';
  };
  const hall = (x,y,s) => '<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M-100 0H100V63H-100Z" fill="'+ink+'"/><path d="M-122 0Q-99 -2 -76 -28H76Q99 -2 122 0Q90 10 0 7Q-90 10 -122 0Z" fill="'+far+'" stroke="'+light+'" stroke-width="2"/><path d="M-85 -28Q-66 -31 -52 -49H52Q66 -31 85 -28Z" fill="'+ink+'" stroke="'+light+'"/>'+[-76,-38,0,38,76].map(n=>'<path d="M'+n+' 10v45" stroke="'+light+'" stroke-width="3" opacity=".7"/>').join('')+'<path d="M-112 64H112L124 72H-124Z" fill="'+far+'"/></g>';
  let subject = '';
  if(['lingxiao','yuhua','guanghan'].includes(id)) {
    subject = hall(480,193,1.45) + (id==='lingxiao'?hall(135,228,.65)+hall(825,228,.65):'');
    if(id==='guanghan') subject = '<circle cx="735" cy="68" r="38" fill="'+light+'"/>'+subject;
  } else if(id==='naihe') {
    subject = '<path d="M0 275Q230 190 480 208T960 275V360H0Z" fill="'+far+'"/><path d="M30 267Q480 105 930 267L930 283Q480 145 30 283Z" fill="'+ink+'" stroke="'+light+'" stroke-width="3"/>'+Array.from({length:15},(_,i)=>{let x=60+i*60,y=254-69*Math.sin(Math.PI*(x-30)/900);return '<path d="M'+x+' '+y+'v-18" stroke="'+light+'" stroke-width="3"/>'}).join('');
  } else if(id==='worldtree') {
    subject = '<path d="M415 360Q473 252 452 141L392 84 407 75 476 119 500 48 520 55 502 141Q487 245 555 360Z" fill="'+ink+'"/>'+Array.from({length:25},(_,i)=>{let x=480+210*Math.sin(i*2.4),y=64+43*Math.cos(i*1.7);return '<ellipse cx="'+x+'" cy="'+y+'" rx="58" ry="23" fill="'+(i%2?mid:far)+'"/>'}).join('');
  } else {
    subject = '<path d="M0 315Q180 265 310 300T630 287T960 292V360H0Z" fill="'+ink+'"/>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 360"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="'+sky+'"/><stop offset="1" stop-color="'+light+'"/></linearGradient></defs><path fill="url(#s)" d="M0 0h960v360H0z"/>'+mountain(132,mid,2)+mountain(165,far,4)+'<path d="M0 197Q220 174 440 197T960 188V218Q680 209 440 223T0 211Z" fill="'+sky+'" opacity=".5"/>'+subject+'<path d="M0 330Q240 310 480 337T960 324V360H0Z" fill="'+ink+'" opacity=".75"/></svg>';
}
