import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {getManagerFromCookie} from '../../manager-auth';
import Login from '../login';
export const metadata={title:'Alterar senha · JE Beauty Professional',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';
export default async function Page(){const h=await headers();if(!await getManagerFromCookie(h.get('cookie')))redirect('/gerente/entrar');return <Login mode="password"/>}
