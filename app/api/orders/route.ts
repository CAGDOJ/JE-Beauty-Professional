import {env} from 'cloudflare:workers';
import {allowedOrigin,withCors,preflight,digest} from '../../manager-auth';

const json=(body:any,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const text=(value:any,max:number)=>typeof value==='string'?value.trim().slice(0,max):'';

async function create(req:Request){
 if(!allowedOrigin(req))return json({error:'Origem inválida.'},403);
 if(!req.headers.get('content-type')?.includes('application/json'))return json({error:'Formato inválido.'},415);
 const db=env.DB!;
 try{
  const raw=await req.text();if(raw.length>16000)return json({error:'Pedido muito grande.'},413);
  const b=JSON.parse(raw),id=text(b.requestId,80);
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id))return json({error:'Identificação inválida. Atualize a página.'},400);
  const customer=text(b.customer,150),phone=text(b.phone,30).replace(/\D/g,''),note=text(b.note,1000);
  if(customer.length<2||!/^\d{10,13}$/.test(phone))return json({error:'Informe seu nome e WhatsApp com DDD.'},400);
  if(!['Retirada','Entrega a combinar'].includes(b.fulfillment)||!['Pix','Dinheiro','Débito','Crédito','A combinar'].includes(b.payment))return json({error:'Confira a entrega e o pagamento.'},400);
  if(!Array.isArray(b.items)||!b.items.length||b.items.length>50)return json({error:'Adicione produtos ao pedido.'},400);
  const seen=new Set();for(const item of b.items){if(!item||typeof item.id!=='string'||seen.has(item.id)||!Number.isSafeInteger(item.qty)||item.qty<1||item.qty>10000)return json({error:'Confira os produtos e as quantidades.'},400);seen.add(item.id)}
  const hash=await digest(JSON.stringify({customer,phone,note,fulfillment:b.fulfillment,payment:b.payment,items:b.items.map((l:any)=>({id:l.id,qty:l.qty,price:l.price}))}));
  const previous=await db.prepare('SELECT id,total,request_hash FROM orders WHERE id=?').bind(id).first<any>();
  if(previous)return previous.request_hash===hash?json({ok:true,id:previous.id,total:previous.total}):json({error:'O pedido mudou. Abra a seleção e envie novamente.'},409);
  const t=Date.now(),windowStart=Math.floor(t/900000)*900000;
  // Store only a hash for the short-lived abuse limit; no raw IP addresses.
  const limitId=await digest('order:'+req.headers.get('cf-connecting-ip')+':'+windowStart);
  const limit=await db.prepare('SELECT attempts FROM order_limits WHERE id=?').bind(limitId).first<any>();
  if(limit&&limit.attempts>=10)return json({error:'Muitos pedidos enviados. Aguarde alguns minutos e tente novamente.'},429);
  const lines=[];let total=0;
  for(const item of b.items){const p=await db.prepare('SELECT id,name,price,stock FROM products WHERE id=? AND active=1').bind(item.id).first<any>();if(p&&p.price!==item.price)return json({error:'O preço de um produto mudou. Atualize o catálogo antes de enviar.'},409);if(!p||p.stock<item.qty)return json({error:'Um produto ficou indisponível. Atualize o catálogo e confira sua seleção.'},409);total+=p.price*item.qty;lines.push({p,qty:item.qty})}
  if(!Number.isSafeInteger(total)||total>100000000)return json({error:'Valor do pedido acima do limite. Fale com a loja.'},400);
  const time=new Date(t).toISOString(),guard=crypto.randomUUID();
  const q=[db.prepare('INSERT INTO order_limits(id,attempts,window_start) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET attempts=attempts+1').bind(limitId,windowStart),db.prepare('INSERT INTO guards(id,valid) SELECT ?,CASE WHEN (SELECT attempts FROM order_limits WHERE id=?)<=10 THEN 1 ELSE 0 END').bind(guard,limitId),db.prepare('INSERT INTO orders(id,created,updated,customer,phone,fulfillment,note,payment,total,status,request_hash) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(id,time,time,customer,phone,b.fulfillment,note,b.payment,total,'pending',hash)];
  for(const {p,qty} of lines)q.push(db.prepare('INSERT INTO order_items(id,order_id,product_id,name,qty,price) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),id,p.id,p.name,qty,p.price));
  q.push(db.prepare('DELETE FROM guards WHERE id=?').bind(guard),db.prepare('DELETE FROM order_limits WHERE window_start<?').bind(windowStart-900000));
  await db.batch(q);return json({ok:true,id,total},201);
 }catch(e:any){
  if(String(e.message).includes('CHECK constraint'))return json({error:'Muitos pedidos enviados. Aguarde alguns minutos.'},429);
  // A racing duplicate may already have committed; client retries the same request safely.
  return json({error:'Não foi possível confirmar o envio. Tente novamente; o mesmo pedido não será duplicado.'},400);
 }
}
export async function POST(req:Request){return withCors(req,await create(req))}
export function OPTIONS(req:Request){return preflight(req)}
