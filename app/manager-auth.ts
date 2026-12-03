import {env} from 'cloudflare:workers';
export const COOKIE='je_manager_session';
export const SESSION_AGE=12*60*60;
const hex=(bytes:ArrayBuffer|Uint8Array)=>Array.from(new Uint8Array(bytes)).map(b=>b.toString(16).padStart(2,'0')).join('');
export const randomToken=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
export const randomSalt=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
export async function digest(value:string){return hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))}
export async function passwordHash(password:string,salt:string){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},key,256))}
export function equal(a:string,b:string){let diff=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return diff===0}
export function tokenFromCookie(value:string|null){const raw=value?.split(';').map(v=>v.trim()).find(v=>v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);return raw&&/^[a-f0-9]{64}$/.test(raw)?raw:null}
export async function getManagerFromCookie(cookie:string|null){const token=tokenFromCookie(cookie);if(!token)return null;return env.DB!.prepare('SELECT a.id,a.username FROM manager_sessions s JOIN manager_auth a ON a.id=s.manager_id WHERE s.token_hash=? AND s.expires>?').bind(await digest(token),Date.now()).first<{id:string,username:string}>()}
export function requestToken(req:Request){const bearer=req.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];return bearer||(isPages(req)?null:tokenFromCookie(req.headers.get('cookie')))}
export async function getManager(req:Request){const token=requestToken(req);if(!token)return null;return env.DB!.prepare('SELECT a.id,a.username FROM manager_sessions s JOIN manager_auth a ON a.id=s.manager_id WHERE s.token_hash=? AND s.expires>?').bind(await digest(token),Date.now()).first<{id:string,username:string}>()}
export function isPages(req:Request){return req.headers.get('origin')==='https://cagdoj.github.io'}
export function allowedOrigin(req:Request){return req.headers.get('origin')===new URL(req.url).origin||isPages(req)}
export function withCors(req:Request,response:Response){if(!isPages(req))return response;const h=new Headers(response.headers);h.set('Access-Control-Allow-Origin','https://cagdoj.github.io');h.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');h.set('Access-Control-Allow-Headers','Content-Type, Authorization');h.set('Vary','Origin');return new Response(response.body,{status:response.status,statusText:response.statusText,headers:h})}
export function preflight(req:Request){return allowedOrigin(req)?withCors(req,new Response(null,{status:204})):new Response(null,{status:403})}

export function sessionCookie(token:string,age=SESSION_AGE){return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`}
export async function sessionStatement(){const token=randomToken();return {token,statement:env.DB!.prepare('INSERT INTO manager_sessions(token_hash,manager_id,expires) VALUES(?,?,?)').bind(await digest(token),'manager',Date.now()+SESSION_AGE*1000)}}
