import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {transpileModule,ModuleKind,ScriptTarget} from 'typescript';
export const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');
for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+f,'utf8'));
export function prepare(query){let args=[];const exec=()=>{const s=sql.prepare(query);if(s.columns().length)return {meta:{changes:0},results:s.all(...args)};const r=s.run(...args);return {meta:{changes:Number(r.changes)},results:[]}};return {bind(...v){args=v;return this},async first(){return sql.prepare(query).get(...args)||null},async all(){return {results:sql.prepare(query).all(...args)}},async run(){return exec()},_run:exec}}
globalThis.__testEnv={DB:{prepare,async batch(statements){sql.exec('BEGIN');try{const r=statements.map(s=>s._run());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}}};
export function loadModule(file,replacements={}){let src=readFileSync(file,'utf8').replace("import {env} from 'cloudflare:workers';","const env=globalThis.__testEnv;");for(const [a,b] of Object.entries(replacements))src=src.replaceAll(a,b);const output=transpileModule(src,{compilerOptions:{module:ModuleKind.ESNext,target:ScriptTarget.ES2022}}).outputText;return 'data:text/javascript;base64,'+Buffer.from(output).toString('base64')}
export const authModule=loadModule('app/manager-auth.ts');
export const auth=await import(authModule);
export const authApi=await import(loadModule('app/api/auth/route.ts',{"'../../manager-auth'":JSON.stringify(authModule)}));
export const manager=await import(loadModule('app/api/manager/route.ts',{"'../../manager-auth'":JSON.stringify(authModule)}));
export async function authCall(body,cookie='',headers={}){const r=await authApi.POST(new Request('https://test.local/api/auth',{method:'POST',headers:{'Content-Type':'application/json',origin:'https://test.local',cookie,...headers},body:JSON.stringify(body)}));return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]||''}}
