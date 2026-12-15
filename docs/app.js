'use strict';
const API_ORIGIN="https://je-beauty-professional.carlosjralfa.chatgpt.site";
let WHATSAPP='https://wa.me/5591993949709';
const $=s=>document.querySelector(s);
let products=[],category='Todos',cart=[],submitting=false,pendingOrder=null,receipt=null,catalogReady=false,detailProduct=null,detailPhotos=[],photoIndex=0;
try{const saved=JSON.parse(localStorage.getItem('je-beauty-selection')||'[]');if(Array.isArray(saved))cart=saved.filter(x=>x&&typeof x.id==='string'&&Number.isInteger(x.qty)&&x.qty>0).slice(0,100)}catch{}
const money=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n);
const imageUrl=src=>src.startsWith('/api/images/')?API_ORIGIN+src:src;
// Fotos oficiais fornecidas pela loja: identificadores estáveis do catálogo.
const catalogPhotos={
  "17526291": [
    "./catalog-photos/065-lip-gloss.webp"
  ],
  "36581442": [
    "./catalog-photos/013-cilios-decemars-5d-marrom.webp"
  ],
  "91855fce": [
    "./catalog-photos/094-pote-volia-c-tampa.webp"
  ],
  "ab41707c": [
    "./catalog-photos/097-po-adstringente.webp"
  ],
  "e05979d3": [
    "./catalog-photos/074-pau-de-laranjeira.webp"
  ],
  "dfb1940a": [
    "./catalog-photos/074-pau-de-laranjeira.webp"
  ],
  "982344f2": [
    "./catalog-photos/004-alcool-70.webp"
  ],
  "522ce89e": [
    "./catalog-photos/046-esmalte-em-gel-real-love.webp"
  ],
  "35bf2080": [
    "./catalog-photos/045-esmalte-em-gel-daffu.webp"
  ],
  "bd043cdc": [
    "./catalog-photos/062-kit-pincel-real-love.webp"
  ],
  "4ca15bfd": [
    "./catalog-photos/087-pincel-mandala.webp"
  ],
  "37a3c309": [
    "./catalog-photos/098-refil-gel-de-alongamento-real-love.webp"
  ],
  "f230b73b": [
    "./catalog-photos/098-refil-gel-de-alongamento-real-love.webp"
  ],
  "9e15eb78": [
    "./catalog-photos/098-refil-gel-de-alongamento-real-love.webp"
  ],
  "feb15427": [
    "./catalog-photos/054-gel-de-alongamento-solido.webp"
  ],
  "e4ba304e": [
    "./catalog-photos/053-gel-de-alongamento-solido-caixa.webp"
  ],
  "141b1986": [
    "./catalog-photos/071-mini-lixa-honey.webp"
  ],
  "5b3c7836": [
    "./catalog-photos/072-oleo-hidratante-de-cuticula.webp"
  ],
  "a8416c90": [
    "./catalog-photos/058-gloss-guarda-chuva.webp"
  ],
  "5dfab609": [
    "./catalog-photos/056-gel-de-sobrancelha-tipo-rimel.webp"
  ],
  "3b6ba708": [
    "./catalog-photos/055-gel-de-sobrancelha-tipo-pasta.webp"
  ],
  "8a1d98fc": [
    "./catalog-photos/076-pele-de-treino-lisa.webp"
  ],
  "b76e39d1": [
    "./catalog-photos/075-pele-de-treino-com-rosto.webp"
  ],
  "5ca78568": [
    "./catalog-photos/101-rolo-para-maca.webp"
  ],
  "43e75789": [
    "./catalog-photos/006-anel-descartavel-batoque-branco.webp"
  ],
  "9f764326": [
    "./catalog-photos/007-anel-descartavel-batoque-rosa.webp"
  ],
  "dda8c747": [
    "./catalog-photos/038-dappen-daffu.webp"
  ],
  "ce270a1c": [
    "./catalog-photos/039-dappen-hello-mini.webp"
  ],
  "7fca1338": [
    "./catalog-photos/044-escovinha-de-cilios.webp"
  ],
  "faf336fe": [
    "./catalog-photos/086-pincel-de-gloss.webp"
  ],
  "f3d54cf5": [
    "./catalog-photos/070-microbrush.webp"
  ],
  "dfe47c56": [
    "./catalog-photos/005-algodao-naty.webp"
  ],
  "4f869c1e": [
    "./catalog-photos/091-pinca-para-cilios-curva-daffu.webp"
  ],
  "aff9320e": [
    "./catalog-photos/088-pinca-chanfrada-hello-mini.webp"
  ],
  "8b391c84": [
    "./catalog-photos/093-pinca-reta-mey.webp"
  ],
  "3ae4cc4b": [
    "./catalog-photos/089-pinca-l-daffu.webp"
  ],
  "e100c037": [
    "./catalog-photos/090-pinca-l-fada-color.webp"
  ],
  "17a1ae6e": [
    "./catalog-photos/051-frasco-borrifador-pisseta.webp"
  ],
  "e429035a": [
    "./catalog-photos/052-frasco-plastico.webp"
  ],
  "cd37b213": [
    "./catalog-photos/049-fita-micropore-branca.webp"
  ],
  "fd093273": [
    "./catalog-photos/050-fita-micropore-rosa.webp"
  ],
  "2becbd3e": [
    "./catalog-photos/009-bandagem-colorida-p.webp"
  ],
  "e74eb687": [
    "./catalog-photos/010-bandagem-preta-g.webp"
  ],
  "9aa80048": [
    "./catalog-photos/037-cola-salon.webp"
  ],
  "0b068ca4": [
    "./catalog-photos/063-lapis-marrom-hello-mini.webp"
  ],
  "2120ded8": [
    "./catalog-photos/064-lapis-preto-art-cosmetico.webp"
  ],
  "378fdc23": [
    "./catalog-photos/073-pads.webp"
  ],
  "5bdebcaf": [
    "./catalog-photos/095-prep-baractericida.webp"
  ],
  "ae0dd417": [
    "./catalog-photos/022-cilios-fadvan-y.webp"
  ],
  "b38541c7": [
    "./catalog-photos/018-cilios-fadvan-3d.webp"
  ],
  "10c96eeb": [
    "./catalog-photos/019-cilios-fadvan-4d.webp"
  ],
  "3be38604": [
    "./catalog-photos/020-cilios-fadvan-5d.webp"
  ],
  "0597ca40": [
    "./catalog-photos/021-cilios-fadvan-6d.webp"
  ],
  "4ba3adfa": [
    "./catalog-photos/035-cilios-seda-real-love-20p.webp"
  ],
  "da4c1a5e": [
    "./catalog-photos/033-cilios-seda-real-love-12p.webp",
    "./catalog-photos/034-cilios-seda-real-love-12p.webp"
  ],
  "ffa82d4c": [
    "./catalog-photos/032-cilios-seda-hello-mini-20p.webp"
  ],
  "2f1dab53": [
    "./catalog-photos/031-cilios-seda-daffu-p-20p.webp"
  ],
  "2ff6a192": [
    "./catalog-photos/029-cilios-seda-daffu-marrom-g.webp"
  ],
  "d620699a": [
    "./catalog-photos/030-cilios-seda-daffu-marrom-p.webp"
  ],
  "361cf29d": [
    "./catalog-photos/027-cilios-para-treino.webp"
  ],
  "1438501a": [
    "./catalog-photos/066-locao-facial.webp"
  ],
  "10b0a833": [
    "./catalog-photos/048-espuma-facial.webp"
  ],
  "325eea52": [
    "./catalog-photos/057-gilete-lamina.webp"
  ],
  "2235f483": [
    "./catalog-photos/069-mascara-descartavel-rosa.webp"
  ],
  "168b190b": [
    "./catalog-photos/067-luva-descartavel-preta.webp"
  ],
  "e44afbe6": [
    "./catalog-photos/099-removedor-de-henna-menela.webp"
  ],
  "4bb97420": [
    "./catalog-photos/100-removedor-de-henna-niraj.webp"
  ],
  "b97c616b": [
    "./catalog-photos/096-pump.webp"
  ],
  "12e810e0": [
    "./catalog-photos/043-dosador-de-acetona.webp"
  ],
  "7935b49a": [
    "./catalog-photos/059-henna-la-benig-2-5g.webp"
  ],
  "b057fcf5": [
    "./catalog-photos/061-henna-menela-2-5g.webp"
  ],
  "f1857737": [
    "./catalog-photos/041-dermografo-sem-fio-a753b.webp",
    "./catalog-photos/040-dermografo-sem-fio-a753b-1.webp"
  ],
  "140af19c": [
    "./catalog-photos/003-agulhas-easy-click.webp",
    "./catalog-photos/002-agulhas-easy-click-1.webp"
  ],
  "5997d94f": [
    "./catalog-photos/079-pigmento-dermink-cafe-10-ml.webp"
  ],
  "4f446ce7": [
    "./catalog-photos/080-pigmento-dermink-cafe-5-ml.webp"
  ],
  "3072cd2d": [
    "./catalog-photos/078-pigmento-dermink-avela-5ml.webp"
  ],
  "b50b2586": [
    "./catalog-photos/084-pigmento-dermink-expresso-5ml.webp"
  ],
  "27d6a7a0": [
    "./catalog-photos/083-pigmento-dermink-expresso-10-ml.webp"
  ],
  "26384ac7": [
    "./catalog-photos/081-pigmento-dermink-caliente-5-ml.webp"
  ],
  "765f7145": [
    "./catalog-photos/085-pigmento-dermink-me-gusta-5-ml.webp"
  ],
  "09066d26": [
    "./catalog-photos/082-pigmento-dermink-desejo-5-ml.webp"
  ],
  "73c18bcb": [
    "./catalog-photos/008-anestesico-para-micro-15g.webp"
  ],
  "d0330cee": [
    "./catalog-photos/036-cola-de-extensao-bad-pink.webp"
  ],
  "363f5898": [
    "./catalog-photos/017-cilios-decemars-y.webp"
  ],
  "7e4106e3": [
    "./catalog-photos/017-cilios-decemars-y.webp"
  ],
  "236c11aa": [
    "./catalog-photos/011-cilios-decemars-3d.webp"
  ],
  "22957d43": [
    "./catalog-photos/012-cilios-decemars-4d.webp"
  ],
  "fc54036b": [
    "./catalog-photos/014-cilios-decemars-5d.webp"
  ],
  "efee8280": [
    "./catalog-photos/016-cilios-decemars-6d.webp"
  ],
  "23667f48": [
    "./catalog-photos/015-cilios-decemars-6d-fox.webp"
  ],
  "7960b5ac": [
    "./catalog-photos/026-cilios-nagaraku-y.webp"
  ],
  "36d8014f": [
    "./catalog-photos/023-cilios-nagaraku-3d.webp"
  ],
  "587f87b7": [
    "./catalog-photos/024-cilios-nagaraku-4d.webp"
  ],
  "4d8ad0cb": [
    "./catalog-photos/025-cilios-nagaraku-5d.webp"
  ],
  "85c50275": [
    "./catalog-photos/068-maria-sasha-5d.webp"
  ]
};
const inquiryPhotos=[
  {
    "name": "Acetona Avante",
    "category": "Acessórios e beleza",
    "image": "./catalog-photos/001-acetona-avante.webp"
  },
  {
    "name": "Cílios seda Daffu Fox",
    "category": "Cílios",
    "image": "./catalog-photos/028-cilios-seda-daffu-fox.webp"
  },
  {
    "name": "Descartax G",
    "category": "Acessórios e beleza",
    "image": "./catalog-photos/042-descartax-g.webp"
  },
  {
    "name": "Esmalte magnético Bella Rosa",
    "category": "Unhas",
    "image": "./catalog-photos/047-esmalte-magnetico-bella-rosa.webp"
  },
  {
    "name": "Henna Lá Benig 1,25 g",
    "category": "Sobrancelhas",
    "image": "./catalog-photos/060-henna-la-benig-1-25g.webp"
  },
  {
    "name": "Pigmento Dermink Avelã 10 ml",
    "category": "Dermopigmentação",
    "image": "./catalog-photos/077-pigmento-dermink-avela-10-ml.webp"
  },
  {
    "name": "Pinça reta Hello Mini",
    "category": "Acessórios e beleza",
    "image": "./catalog-photos/092-pinca-reta-hello-mini.webp"
  },
  {
    "name": "Top Coat Hello Mini",
    "category": "Unhas",
    "image": "./catalog-photos/102-top-coat-hello-mini.webp"
  }
];
function photosOf(p){let photos=p.photos;try{if(typeof photos==='string')photos=JSON.parse(photos)}catch{photos=[]}return [...new Set([p.image,...(Array.isArray(photos)?photos:[]),...(catalogPhotos[String(p.id||'').slice(0,8)]||[])].filter(s=>typeof s==='string'&&s))].slice(0,8)}
function renderInquiryPhotos(){
 const section=$('#inquirySection'),grid=$('#inquiryProducts');
 const term=$('#search').value.toLocaleLowerCase('pt-BR');
 const norm=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
 const list=inquiryPhotos.filter(p=>(category==='Todos'||category===p.category)&&norm(p.name).includes(norm(term)));
 grid.replaceChildren();section.hidden=!list.length;
 for(const p of list){
  const card=text('article','','product'),content=text('div','','product-open');
  content.append(productPhoto(p,'product-photo'),text('span',p.category,'eyebrow'),text('h3',p.name),text('span','Disponibilidade a consultar','muted'));
  const contact=text('button','Consultar pelo WhatsApp','product-add');contact.type='button';
  contact.onclick=()=>window.open(WHATSAPP+'?text='+encodeURIComponent('Olá, Sempre Bella Cosméticos! Gostaria de consultar a disponibilidade de '+p.name+'.'),'_blank','noopener,noreferrer');
  card.append(content,contact);grid.append(card);
 }
 return list.length;
}
function text(tag,value,cls){const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e}
let toastTimer;function toast(message){const t=$('#toast');clearTimeout(toastTimer);const good=/adicionad|copiad/i.test(message);t.replaceChildren(text('span',good?'✓':'!','toast-icon'),text('span',message));t.style.display='flex';const d=document.querySelector('dialog[open]');(d||document.body).append(t);toastTimer=setTimeout(()=>{t.style.display='none';document.body.append(t)},1800)}
function productPhoto(p,cls){const frame=text('div','',cls);const cover=photosOf(p)[0];const fallback=()=>{frame.replaceChildren(text('span','♡','photo-symbol'),text('small','Imagem indisponível'))};if(cover){const img=document.createElement('img');img.src=imageUrl(cover);img.alt=p.name;img.loading='lazy';img.onerror=fallback;frame.append(img)}else fallback();return frame}
function totals(){return cart.reduce((sum,item)=>{const p=products.find(p=>p.id===item.id);sum.count+=item.qty;if(p)sum.cents+=Math.round(p.price*100)*item.qty;return sum},{count:0,cents:0})}
function updateBag(){const sum=totals();$('#count').textContent=sum.count;$('#floatingCount').textContent=sum.count;$('#floatingTotal').textContent=sum.count?(catalogReady?money(sum.cents/100)+' · Ver sacola':'Carregando subtotal…'):'Sua sacola está vazia';$('#floatingBag').setAttribute('aria-label',`Abrir sacola: ${sum.count} item(ns)${catalogReady?', subtotal '+money(sum.cents/100):''}`);$('#floatingBag').classList.toggle('has-items',sum.count>0)}
function persist(){if(!submitting){pendingOrder=null;receipt=null;$('#orderSuccess').hidden=true;$('#orderError').hidden=true;$('#selectionHint').hidden=false}try{localStorage.setItem('je-beauty-selection',JSON.stringify(cart))}catch{}updateBag()}
function addItem(p,qty=1){if(submitting)return false;const existing=cart.find(x=>x.id===p.id),current=existing?.qty||0;if(!Number.isSafeInteger(qty)||qty<1||current+qty>p.stock){toast('Essa quantidade excede o estoque disponível.');return false}if(existing)existing.qty+=qty;else cart.push({id:p.id,qty});persist();return true}
function render(){
 const list=products.filter(p=>(category==='Todos'||p.category===category)&&p.name.toLocaleLowerCase('pt-BR').includes($('#search').value.toLocaleLowerCase('pt-BR')));
 const sort=$('#sort').value;list.sort((a,b)=>sort==='low'?a.price-b.price:sort==='high'?b.price-a.price:sort==='name'?a.name.localeCompare(b.name):0);
 $('#products').replaceChildren();$('#empty').hidden=list.length>0;$('#resultsCount').textContent=products.length?`${list.length} produto(s) encontrado(s)`:'';
 if(products.length&&!list.length){$('#empty h3').textContent='Nenhum produto encontrado.';$('#empty>p:not(.eyebrow)').textContent='Tente outra busca ou selecione outra categoria.'}
 for(const p of list){
  const el=text('article','','product'),open=text('button','','product-open');open.type='button';open.setAttribute('aria-label','Ver detalhes de '+p.name);open.setAttribute('aria-haspopup','dialog');open.onclick=()=>openProduct(p);
  open.append(productPhoto(p,'product-photo'));
  open.append(text('span',p.category,'eyebrow'),text('h3',p.name),text('span',money(p.price),'product-price'),text('span','Ver detalhes →','product-details-label'));
  const add=text('button',p.stock===0?'Indisponível':'Adicionar à sacola','product-add');add.type='button';add.disabled=p.stock===0;add.onclick=()=>{if(addItem(p))toast('Produto adicionado à sacola')};el.append(open,add);$('#products').append(el);
 }
 if(renderInquiryPhotos())$('#empty').hidden=true;
}
function itemLines(){return cart.map(x=>{const p=products.find(p=>p.id===x.id);return p?('• '+x.qty+'× '+p.name+' — '+money(Math.round(p.price*100)*x.qty/100)):''}).filter(Boolean)}
function selectionMessage(){const lines=itemLines();return lines.length?['Olá, Sempre Bella Cosméticos!','*Minha seleção*','',...lines,'','*Subtotal: '+money(totals().cents/100)+'*','Gostaria de confirmar disponibilidade.'].join('\n'):'Olá, Sempre Bella Cosméticos! Gostaria de saber mais sobre os produtos.'}
function renderCart(){
 $('#cartItems').replaceChildren();
 for(const item of cart){const p=products.find(p=>p.id===item.id);if(!p)continue;
  const row=text('div','','cart-item');row.append(productPhoto(p,'cart-photo'));
  const info=text('div','','cart-item-info');info.append(text('strong',p.name),text('p',money(p.price)+' por unidade'));
  const controls=text('div','','quantity-controls');
  const minus=text('button','−');minus.type='button';minus.setAttribute('aria-label',`Diminuir quantidade de ${p.name}`);minus.disabled=submitting;
  const value=text('span',String(item.qty));value.setAttribute('aria-label','Quantidade');
  const plus=text('button','+');plus.type='button';plus.setAttribute('aria-label',`Aumentar quantidade de ${p.name}`);plus.disabled=submitting||item.qty>=p.stock;
  minus.onclick=()=>{if(submitting)return;if(item.qty>1)item.qty--;else cart=cart.filter(x=>x!==item);persist();renderCart()};plus.onclick=()=>{if(addItem(p)){renderCart()}};
  controls.append(minus,value,plus);info.append(controls);
  const end=text('div','','cart-item-end');end.append(text('strong',money(Math.round(p.price*100)*item.qty/100)));
  const remove=text('button','Remover');remove.type='button';remove.setAttribute('aria-label','Remover '+p.name+' da sacola');remove.disabled=submitting;remove.onclick=()=>{if(submitting)return;cart=cart.filter(x=>x!==item);persist();renderCart()};end.append(remove);row.append(info,end);$('#cartItems').append(row);
 }
 if(!cart.length&&!receipt)$('#cartItems').append(text('p','Sua sacola está vazia. Explore o catálogo e adicione seus produtos favoritos.','muted'));
 $('#total').replaceChildren();if(cart.length){const t=totals();$('#total').append(text('span',t.count+' item(ns) · Subtotal'),text('strong',money(t.cents/100)));$('#total').append(text('small','Frete a combinar, se aplicável.'))}$('#copy').hidden=!cart.length;$('#orderForm').hidden=!catalogReady||!cart.length||!!receipt;$('#orderSuccess').hidden=!receipt;
 $('#sendWhatsApp').hidden=!WHATSAPP||!!receipt;if(WHATSAPP){$('#sendWhatsApp').href=WHATSAPP+'?text='+encodeURIComponent(selectionMessage());$('#sendWhatsApp').textContent='Tirar uma dúvida pelo WhatsApp'}updateBag();
}
function syncModal(){document.body.classList.toggle('modal-open',!!document.querySelector('dialog[open]'))}
function openCart(){if($('#productDetails').open)$('#productDetails').close();renderCart();if(!$('#cart').open)$('#cart').showModal();syncModal()}
$('#openBag').onclick=openCart;$('#floatingBag').onclick=openCart;$('#cart .close').onclick=()=>{if(!submitting)$('#cart').close()};
for(const dialog of [$('#cart'),$('#productDetails')]){dialog.addEventListener('close',syncModal);dialog.addEventListener('cancel',e=>{if(submitting)e.preventDefault()});dialog.addEventListener('click',e=>{if(!submitting&&e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}})}
function updateDetailBuy(){if(!detailProduct)return;const available=Math.max(0,detailProduct.stock-(cart.find(x=>x.id===detailProduct.id)?.qty||0));$('#detailQuantity').max=String(available||1);$('#detailQuantity').disabled=!available;$('#detailAdd').disabled=!available;$('#detailAdd').textContent=available?'Adicionar à sacola':detailProduct.stock?'Todo o estoque está na sacola':'Indisponível';$('#detailStock').textContent=detailProduct.stock?`${detailProduct.stock} unidade(s) disponível(is) · ${cart.find(x=>x.id===detailProduct.id)?.qty||0} na sua sacola`:'Produto indisponível no momento';if(Number($('#detailQuantity').value)>available)$('#detailQuantity').value=String(Math.max(1,available))}
function showPhoto(index){photoIndex=(index+detailPhotos.length)%Math.max(1,detailPhotos.length);const src=detailPhotos[photoIndex];$('#detailImage').hidden=!src;$('#detailNoPhoto').hidden=!!src;if(src){$('#detailImage').src=imageUrl(src);$('#detailImage').alt=`${detailProduct.name} — foto ${photoIndex+1}` }else $('#detailImage').removeAttribute('src');$('#previousPhoto').hidden=$('#nextPhoto').hidden=detailPhotos.length<2;$('#photoCounter').hidden=!src;$('#photoCounter').textContent=`${photoIndex+1} / ${detailPhotos.length}`;$('#photoThumbnails').querySelectorAll('button').forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===photoIndex));b.classList.toggle('selected',i===photoIndex)})}
function openProduct(p){
 detailProduct=p;detailPhotos=photosOf(p);$('#detailName').textContent=p.name;$('#detailCategory').textContent=p.category;$('#detailPrice').textContent=money(p.price);$('#detailDescription').textContent=p.description||'Uma escolha especial da Sempre Bella Cosméticos.';
 $('#detailSpecs').replaceChildren();const specs=String(p.specifications||'').split('\n').map(s=>s.trim()).filter(Boolean);$('#detailSpecsSection').hidden=!specs.length;
 for(const line of specs){const row=text('div','','spec-row'),colon=line.indexOf(':');if(colon>0)row.append(text('dt',line.slice(0,colon)),text('dd',line.slice(colon+1).trim()));else row.append(text('dd',line,'spec-full'));$('#detailSpecs').append(row)}
 $('#photoThumbnails').replaceChildren();detailPhotos.forEach((src,i)=>{const button=text('button','');button.type='button';button.setAttribute('aria-label',`Ver foto ${i+1} de ${p.name}`);const img=document.createElement('img');img.src=imageUrl(src);img.alt='';button.append(img);button.onclick=()=>showPhoto(i);$('#photoThumbnails').append(button)});showPhoto(0);
 $('#detailContact').hidden=!WHATSAPP;if(WHATSAPP)$('#detailContact').href=WHATSAPP+'?text='+encodeURIComponent(`Olá, Sempre Bella Cosméticos! Gostaria de saber mais sobre ${p.name}.`);$('#detailQuantity').value='1';$('#detailFeedback').textContent='';updateDetailBuy();$('#productDetails').showModal();syncModal();
}
$('#previousPhoto').onclick=()=>showPhoto(photoIndex-1);$('#nextPhoto').onclick=()=>showPhoto(photoIndex+1);$('#closeDetails').onclick=()=>$('#productDetails').close();$('#detailBag').onclick=openCart;
$('#detailAdd').onclick=()=>{const qty=Number($('#detailQuantity').value);if(!$('#detailQuantity').reportValidity())return;if(addItem(detailProduct,qty)){$('#detailFeedback').textContent=`${qty} unidade(s) adicionada(s) à sacola.`;toast('Produto adicionado à sacola');updateDetailBuy()}};
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(selectionMessage());toast('Seleção copiada. Cole na conversa com a loja.')}catch{toast('Não foi possível copiar. Confira os itens na sacola.')}};
$('#search').oninput=render;$('#sort').onchange=render;$('#year').textContent=new Date().getFullYear();updateBag();
fetch(API_ORIGIN+'/api/store-info',{credentials:'omit',cache:'no-store'}).then(r=>r.ok?r.json():{}).then(data=>{WHATSAPP='https://wa.me/5591993949709';document.querySelectorAll('.floating-whatsapp').forEach(link=>{link.hidden=!WHATSAPP;if(WHATSAPP)link.href=WHATSAPP+'?text='+encodeURIComponent('Olá, Sempre Bella Cosméticos! Preciso de uma ajuda.')});renderCart()}).catch(()=>{});
fetch(API_ORIGIN+'/api/products',{credentials:'omit',cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
 products=(Array.isArray(data)?data:[]).filter(p=>typeof p.id==='string'&&typeof p.name==='string'&&typeof p.category==='string'&&Number.isFinite(p.price)&&p.price>=0&&Number.isInteger(p.stock)&&p.stock>=0);catalogReady=true;
 const previous=JSON.stringify(cart);cart=cart.filter(x=>products.some(p=>p.id===x.id&&p.stock>0)).map(x=>({...x,qty:Math.min(x.qty,products.find(p=>p.id===x.id).stock)}));persist();if(JSON.stringify(cart)!==previous)toast('Sua sacola foi ajustada ao estoque disponível.');
 for(const c of ['Todos',...new Set(products.map(p=>p.category).filter(c=>c!=='Todos'))]){const b=text('button',c,c==='Todos'?'active':'');b.onclick=()=>{category=c;document.querySelectorAll('#categories button').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});render()};b.setAttribute('aria-pressed',String(c==='Todos'));$('#categories').append(b)}render();if($('#cart').open)renderCart();
}).catch(()=>{$('#floatingTotal').textContent=cart.length?'Atualize para ver o subtotal':'Sua sacola está vazia';$('#empty h3').textContent='Não foi possível carregar o catálogo.';$('#empty>p:not(.eyebrow)').textContent='Atualize a página ou tente novamente em alguns instantes.'});
$('#orderForm').addEventListener('input',()=>{pendingOrder=null;$('#orderError').hidden=true});
$('#orderForm').onsubmit=async e=>{
 e.preventDefault();if(submitting||!cart.length)return;
 const body={customer:$('#orderName').value.trim(),phone:$('#orderPhone').value,fulfillment:$('#orderDelivery').value,payment:$('#orderPayment').value,note:$('#orderNote').value.trim(),items:cart.map(l=>({id:l.id,qty:l.qty,price:Math.round((products.find(p=>p.id===l.id)?.price||0)*100)}))};
 const signature=JSON.stringify(body);
 if(!pendingOrder||pendingOrder.signature!==signature)pendingOrder={signature,requestId:crypto.randomUUID()};
 submitting=true;$('#orderError').hidden=true;
 for(const el of $('#orderForm').elements)el.disabled=true;
 $('#submitOrder').textContent='Enviando pedido…';renderCart();
 try{
  const response=await fetch(API_ORIGIN+'/api/orders',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,requestId:pendingOrder.requestId})});
  const result=await response.json();if(!response.ok)throw Error(result.error||'Não foi possível enviar. Tente novamente.');
  receipt=result;const lines=itemLines();
  $('#orderReceipt').textContent=`Pedido #${result.id.slice(0,8).toUpperCase()} · ${money(result.total/100)} (sem frete)`;
  $('#orderWhatsApp').hidden=!WHATSAPP;if(WHATSAPP)$('#orderWhatsApp').href=WHATSAPP+'?text='+encodeURIComponent(['*SEMPRE BELLA COSMÉTICOS*','*Pedido #'+result.id.slice(0,8).toUpperCase()+'*','','Cliente: '+body.customer,'WhatsApp: '+body.phone,'','*Produtos*',...lines,'','*Subtotal: '+money(result.total/100)+'*','Recebimento: '+body.fulfillment,'Pagamento: '+body.payment,...(body.note?['Observação: '+body.note]:[]),'','Aguardo a confirmação. Obrigada!'].join('\n'));
  cart=[];persist();renderCart();$('#cartItems').replaceChildren();$('#orderForm').hidden=true;$('#orderSuccess').hidden=false;$('#copy').hidden=true;$('#selectionHint').hidden=true;pendingOrder=null;
 }catch(error){$('#orderError').textContent=error.message||'Falha de conexão. Tente novamente.';$('#orderError').hidden=false;}
 finally{submitting=false;for(const el of $('#orderForm').elements)el.disabled=false;$('#submitOrder').textContent='Enviar pedido para a loja';renderCart();if(receipt)$('#cartItems').replaceChildren();}
};
