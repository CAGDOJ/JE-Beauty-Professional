import {env} from 'cloudflare:workers';
import {digest,passwordHash,equal,randomSalt,getManager,tokenFromCookie,sessionCookie,sessionStatement,requestToken,isPages,allowedOrigin,withCors,preflight} from '../../manager-auth';
export const dynamic='force-dynamic';
const json=(data:any,status=200,cookie?:string)=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...(cookie?{'Set-Cookie':cookie}:{})}});
async function post(req:Request){if(!allowedOrigin(req))return json({error:'Origem inválida.'},403);if(Number(req.headers.get('content-length')||0)>10000)return json({error:'Solicitação inválida.'},400);let b:any;try{b=await req.json()}catch{return json({error:'Solicitação inválida.'},400)}
const db=env.DB!;const t=Date.now();
try{
 if(b.action==='logout'){const token=requestToken(req);if(token)await db.prepare('DELETE FROM manager_sessions WHERE token_hash=?').bind(await digest(token)).run();return json({ok:true},200,sessionCookie('',0))}
 if(b.action==='setup'){
 const expected=(env as any).ADMIN_SETUP_TOKEN_HASH;const expiry=Number((env as any).ADMIN_SETUP_EXPIRES||0);
 if(!expected||t>expiry||typeof b.token!=='string'||b.token.length>200||!equal(await digest(b.token),expected))return json({error:'Link de configuração inválido ou expirado.'},403);
 if(await db.prepare('SELECT id FROM manager_auth WHERE id=?').bind('manager').first())return json({error:'A administração já está configurada. Entre com sua senha.'},409);
 const username=String(b.username||'').trim().toLowerCase();if(!/^[a-z0-9._@-]{3,100}$/.test(username))return json({error:'Use de 3 a 100 caracteres no usuário: letras, números, ponto, @, traço ou sublinhado.'},400);
 const password=String(b.password||'');if(password.length<10||password.length>128)return json({error:'Use uma senha entre 10 e 128 caracteres.'},400);
 const salt=randomSalt(),hash=await passwordHash(password,salt),s=await sessionStatement();
 await db.batch([db.prepare('INSERT INTO manager_auth(id,username,password_hash,salt,created) VALUES(?,?,?,?,?)').bind('manager',username,hash,salt,new Date(t).toISOString()),s.statement]);return json({ok:true,...(isPages(req)?{token:s.token}:{})},200,sessionCookie(s.token));
 }
 if(b.action==='login'){
 const ip=req.headers.get('cf-connecting-ip')||'unknown';const key=await digest('login:'+ip);const cutoff=t-15*60*1000;
 await db.prepare('INSERT INTO login_attempts(id,attempts,window_start) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET attempts=CASE WHEN window_start<? THEN 1 ELSE attempts+1 END,window_start=CASE WHEN window_start<? THEN ? ELSE window_start END').bind(key,t,cutoff,cutoff,t).run();
 const attempt=await db.prepare('SELECT attempts FROM login_attempts WHERE id=?').bind(key).first<{attempts:number}>();if((attempt?.attempts||0)>10)return json({error:'Muitas tentativas. Aguarde 15 minutos antes de tentar novamente.'},429);
 const row=await db.prepare('SELECT * FROM manager_auth WHERE id=?').bind('manager').first<any>();
 const password=typeof b.password==='string'&&b.password.length<=128?b.password:'';const calculated=await passwordHash(password,row?.salt||'no-manager-configured');
 if(!row||!equal(calculated,row.password_hash)||!equal(String(b.username||'').trim().toLowerCase(),row.username))return json({error:'Usuário ou senha inválidos.'},401);
 const s=await sessionStatement();await db.batch([db.prepare('DELETE FROM login_attempts WHERE id=? OR window_start<?').bind(key,cutoff),db.prepare('DELETE FROM manager_sessions WHERE expires<?').bind(t),s.statement]);return json({ok:true,...(isPages(req)?{token:s.token}:{})},200,sessionCookie(s.token));
 }
 if(b.action==='password'){
 const manager=await getManager(req);if(!manager)return json({error:'Entre novamente para alterar a senha.'},401);
 const row=await db.prepare('SELECT * FROM manager_auth WHERE id=?').bind(manager.id).first<any>();const old=String(b.currentPassword||'');const password=String(b.password||'');
 if(old.length>128||!equal(await passwordHash(old,row.salt),row.password_hash))return json({error:'Senha atual incorreta.'},401);
 if(password.length<10||password.length>128)return json({error:'Use uma senha entre 10 e 128 caracteres.'},400);
 const salt=randomSalt(),hash=await passwordHash(password,salt),s=await sessionStatement();const guard=crypto.randomUUID();const result=await db.batch([db.prepare('UPDATE manager_auth SET password_hash=?,salt=? WHERE id=? AND password_hash=?').bind(hash,salt,manager.id,row.password_hash),db.prepare('INSERT INTO guards(id,valid) VALUES(?,CASE WHEN changes()=1 THEN 1 ELSE 0 END)').bind(guard),db.prepare('DELETE FROM manager_sessions WHERE manager_id=?').bind(manager.id),s.statement,db.prepare('DELETE FROM guards WHERE id=?').bind(guard)]);if(!result[0].meta.changes)return json({error:'A senha foi alterada em outra sessão. Entre novamente.'},409);return json({ok:true,...(isPages(req)?{token:s.token}:{})},200,sessionCookie(s.token));
 }
 return json({error:'Operação inválida.'},400);
}catch(e:any){if(String(e.message).includes('UNIQUE'))return json({error:'A administração já foi configurada. Entre com sua senha.'},409);return json({error:'Não foi possível concluir. Tente novamente.'},500)}
}

export async function POST(req:Request){return withCors(req,await post(req))}
export function OPTIONS(req:Request){return preflight(req)}
