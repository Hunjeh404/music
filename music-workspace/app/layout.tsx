import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'음악 작업실 · Hoon-jay',description:'곡과 가사, 음악을 만드는 모든 기록.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>) { return <html lang="ko"><body>{children}</body></html>; }
