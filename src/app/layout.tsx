import type {Metadata,Viewport} from "next";
import "./globals.css";
export const metadata:Metadata={title:"Neotech | Gestión empresarial",description:"Plataforma empresarial Neotech para inventario, ventas, compras y clientes.",applicationName:"Neotech"};
export const viewport:Viewport={width:"device-width",initialScale:1,themeColor:"#0b1220"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="es"><body>{children}</body></html>;}
