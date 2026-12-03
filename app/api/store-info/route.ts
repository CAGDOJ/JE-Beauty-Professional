import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store','Access-Control-Allow-Origin':'https://cagdoj.github.io','Access-Control-Allow-Methods':'GET, OPTIONS','Vary':'Origin'};
export async function GET(){return Response.json({whatsapp:String((env as any).STORE_WHATSAPP||'').replace(/\D/g,'')},{headers})}
export async function OPTIONS(){return new Response(null,{status:204,headers})}
