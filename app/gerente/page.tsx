export const metadata={title:'Gerência · JE Beauty Professional',robots:{index:false,follow:false}};
import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {getManagerFromCookie} from '../manager-auth';
import Manager from './manager';
export const dynamic='force-dynamic';
export default async function Page(){const h=await headers();if(!await getManagerFromCookie(h.get('cookie')))redirect('/gerente/entrar');return <Manager/>}
