import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'JE Beauty Professional',description:'Produtos profissionais para tudo o que realça sua beleza.',icons:{icon:'/je-beauty-logo.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="pt-BR"><body>{children}</body></html>}
