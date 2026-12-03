import assert from 'node:assert/strict';
import {sql,auth,authCall,manager,loadModule} from './runtime.mjs';
const catalog=await import(loadModule('app/api/products/route.ts'));
globalThis.__testEnv.ADMIN_SETUP_TOKEN_HASH=await auth.digest('test-setup');globalThis.__testEnv.ADMIN_SETUP_EXPIRES=String(Date.now()+60000);
const setup=await authCall({action:'setup',token:'test-setup',username:'gerente',password:'test-password-long'});
async function save(product){const r=await manager.POST(new Request('https://test.local/api/manager',{method:'POST',headers:{origin:'https://test.local','content-type':'application/json',cookie:setup.cookie},body:JSON.stringify({action:'product',product})}));return {status:r.status,body:await r.json()}}
const first='/api/images/123abc.jpg',second='/api/images/456def.webp';
assert.equal((await save({name:'Produto teste',category:'Teste',description:'Descrição detalhada',price:2500,cost:1000,stock:5,active:true,image:first})).status,200);
let p=sql.prepare('SELECT * FROM products').get();
let published=(await (await catalog.GET()).json())[0];assert.deepEqual(published.photos,[first]);assert.equal(published.image,first);assert.equal(published.price,25);assert.equal(published.cost,undefined,'cost is not public');
assert.equal((await save({...p,previousStock:5,photos:[second,first],specifications:'Cor: Azul\nMaterial: Aço',active:true})).status,200);
p=sql.prepare('SELECT * FROM products').get();published=(await (await catalog.GET()).json())[0];assert.equal(published.image,second);assert.deepEqual(published.photos,[second,first]);assert.equal(published.specifications,'Cor: Azul\nMaterial: Aço');
assert.equal((await save({...p,previousStock:5,photos:['https://evil.example/photo.jpg']})).status,400);
assert.equal((await save({...p,previousStock:5,photos:Array(9).fill(first)})).status,400);
// An older manager client that omits the new fields must not lose the gallery.
const legacy={...p,previousStock:5,name:'Nome atualizado'};delete legacy.photos;delete legacy.specifications;
assert.equal((await save(legacy)).status,200);published=(await (await catalog.GET()).json())[0];assert.deepEqual(published.photos,[second,first]);assert.equal(published.specifications,'Cor: Azul\nMaterial: Aço');
assert.equal((await save({...p,previousStock:5,photos:[],specifications:'',active:true})).status,200);published=(await (await catalog.GET()).json())[0];assert.deepEqual(published.photos,[]);assert.equal(published.image,'');
console.log('Passed: legacy photos, gallery storage, cover selection, specifications, public field privacy, photo validation and photo removal.');
