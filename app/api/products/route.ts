import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store','Access-Control-Allow-Origin':'https://cagdoj.github.io','Access-Control-Allow-Methods':'GET, OPTIONS','Vary':'Origin'};
export async function GET(){const {results}=await env.DB!.prepare('SELECT id,name,category,description,price,stock,image,photos,specifications FROM products WHERE active=1 ORDER BY created DESC').all();return Response.json(results.map((p:any)=>({...p,photos:JSON.parse(p.photos||'[]'),price:p.price/100})),{headers})}
export async function OPTIONS(){return new Response(null,{status:204,headers})}
