"use client";
import { useMemo, useState } from "react";

type Kind = "host" | "gateway" | "ip" | "phone" | "email";
type Meta = { label: string; value: string };

function ipv4(s: string) { const p=s.split("."); return p.length===4 && p.every(x=>/^\d{1,3}$/.test(x)&&Number(x)<=255); }
function ipv6(s: string) { try { return new URL(`http://[${s}]/`).hostname.startsWith("["); } catch { return false; } }
function privateIp(s: string) { const p=s.split(".").map(Number); return p[0]===10||p[0]===127||(p[0]===192&&p[1]===168)||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===169&&p[1]===254); }
function domain(s: string) { return /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(s); }
function ascii(v: DataView, at: number, n: number) { let s=""; for(let i=0;i<n&&at+i<v.byteLength;i++) s+=String.fromCharCode(v.getUint8(at+i)); return s; }

function jpegExif(buffer: ArrayBuffer): Meta[] {
  const v=new DataView(buffer), out:Meta[]=[];
  if(v.byteLength<4||v.getUint16(0)!==0xffd8) return out;
  let pos=2;
  while(pos+4<v.byteLength&&v.getUint8(pos)===0xff) {
    const marker=v.getUint8(pos+1), len=v.getUint16(pos+2);
    if(len<2||pos+2+len>v.byteLength) break;
    if(marker===0xe1&&ascii(v,pos+4,6)==="Exif\u0000\u0000") {
      const segmentEnd = pos + 2 + len;
      const base=pos+10, order=ascii(v,base,2), le=order==="II";
      if (base + 8 > segmentEnd) return [{label:"EXIF",value:"Segmento TIFF incompleto"}];
      if(!le&&order!=="MM") return [{label:"EXIF",value:"Cabecera TIFF no reconocida"}];
      const u16=(p:number)=>v.getUint16(p,le), u32=(p:number)=>v.getUint32(p,le);
      const parseIfd=(offset:number,depth:number)=>{
        if(!offset||depth>2) return;
        const start=base+offset; if(start<base||start+2>segmentEnd) return;
        const count=Math.min(u16(start),256);
        for(let i=0;i<count;i++) {
          const e=start+2+i*12; if(e+12>segmentEnd) break;
          const tag=u16(e), type=u16(e+2), amount=u32(e+4);
          if(tag===0x8769&&type===4) { parseIfd(u32(e+8),depth+1); continue; }
          if(type!==2||amount<1||amount>4096) continue;
          const data=amount<=4?e+8:base+u32(e+8);
          if(data<base||data+amount>segmentEnd) continue;
          const value=ascii(v,data,amount).replace(/\0+$/,"");
          const names:Record<number,string>={0x010f:"Fabricante",0x0110:"Modelo",0x0131:"Software",0x0132:"Fecha de modificación",0x9003:"Fecha de captura",0x9004:"Fecha de digitalización"};
          if(names[tag]&&value) out.push({label:names[tag],value});
        }
      };
      parseIfd(u32(base+4),0);
      out.push({label:"Formato",value:"JPEG con EXIF"});
      return out;
    }
    pos+=2+len;
  }
  return out;
}
function pngText(buffer:ArrayBuffer):Meta[] {
  const v=new DataView(buffer), sig=[137,80,78,71,13,10,26,10];
  if(v.byteLength<8||sig.some((x,i)=>v.getUint8(i)!==x)) return [];
  const out:Meta[]=[{label:"Formato",value:"PNG"}]; let p=8;
  while(p+12<=v.byteLength) {
    const len=v.getUint32(p), type=ascii(v,p+4,4);
    if(len>2000000||p+12+len>v.byteLength) break;
    if(type==="tEXt") {
      const raw=ascii(v,p+8,Math.min(len,2048)), key=raw.split("\0",1)[0];
      if(key) out.push({label:"PNG tEXt · "+key,value:raw.slice(key.length+1,500)||"(vacío)"});
    } else if(type==="zTXt"||type==="iTXt") {
      const raw=ascii(v,p+8,Math.min(len,2048)), key=raw.split("\0",1)[0];
      if(key) out.push({label:"PNG "+type+" · "+key,value:"Metadato detectado; contenido comprimido/no decodificado por esta versión."});
    }
    p+=12+len; if(type==="IEND") break;
  }
  return out;
}

export default function IntelligenceWorkspace() {
  const [kind,setKind]=useState<Kind>("host"), [value,setValue]=useState("");
  const [meta,setMeta]=useState<Meta[]>([]), [fileName,setFileName]=useState(""), [status,setStatus]=useState("");
  const v=value.trim();
  const valid=useMemo(()=>{
    if(!v) return false;
    if(kind==="host") return domain(v)||ipv4(v);
    if(kind==="ip"||kind==="gateway") return ipv4(v)||ipv6(v);
    if(kind==="phone") return /^\+?[0-9][0-9\s().-]{6,20}$/.test(v);
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  },[kind,v]);
  const local=(kind==="ip"||kind==="gateway")&&ipv4(v)&&privateIp(v);
  const sources=useMemo(()=>{
    if(!valid) return [];
    const q=encodeURIComponent(v);
    if(kind==="host") return [{label:"DNS público",url:"https://dns.google/resolve?name="+q+"&type=A"},{label:"RDAP de dominio",url:"https://rdap.org/domain/"+q},{label:"Búsqueda web",url:"https://www.google.com/search?q="+q}];
    if(kind==="ip"&&!local) return [{label:"RDAP de IP",url:"https://rdap.org/ip/"+q},{label:"Búsqueda web",url:"https://www.google.com/search?q="+q}];
    if(kind==="gateway"||local) return [{label:"Registro IANA de rangos IP",url:"https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml"}];
    return [{label:"Búsqueda web pública (revisar privacidad)",url:"https://www.google.com/search?q="+q}];
  },[kind,v,valid,local]);

  async function inspect(file?:File) {
    setMeta([]); setStatus(""); if(!file) return; setFileName(file.name);
    if(file.size>20*1024*1024) { setStatus("Archivo mayor de 20 MB; selecciona uno menor."); return; }
    const b=await file.arrayBuffer();
    const basic:Meta[]=[{label:"Nombre",value:file.name},{label:"Tipo MIME",value:file.type||"No declarado"},{label:"Tamaño",value:file.size.toLocaleString()+" bytes"},{label:"Última modificación",value:new Date(file.lastModified).toISOString()}];
    let found=jpegExif(b); if(!found.length) found=pngText(b);
    setMeta([...basic,...found]);
    setStatus(found.length?"Lectura local completada. Los metadatos pueden faltar o haber sido modificados.":"No se encontraron campos compatibles. Soporte actual: EXIF JPEG y campos PNG tEXt; iTXt/zTXt solo se detectan, no se descomprimen.");
  }

  return <main style={{minHeight:"100vh",padding:"28px clamp(16px,4vw,48px)",color:"#edf4ff",background:"#080e19"}}>
    <div style={{maxWidth:1120,margin:"0 auto"}}>
      <div style={{color:"#54e0c1",font:"11px monospace",letterSpacing:".16em"}}>NEOTECH / INTELIGENCIA DIGITAL</div>
      <h1 style={{fontSize:"clamp(28px,5vw,44px)",margin:"12px 0 6px"}}>OSINT & Metadata Lab</h1>
      <p style={{color:"#91a2ba",maxWidth:790,lineHeight:1.7}}>Investigación pasiva de indicadores y análisis local de metadatos. Las consultas externas solo se abren cuando el operador las selecciona.</p>
      <section style={{border:"1px solid #23334a",borderRadius:12,padding:18,background:"#101a2a",marginTop:22}}>
        <h2 style={{fontSize:18,marginTop:0}}>Investigación por indicador</h2>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12}}>
          <label style={{color:"#91a2ba",fontSize:12}}>Tipo de entrada
            <select value={kind} onChange={e=>{setKind(e.target.value as Kind);setValue("");}} style={{display:"block",width:"100%",marginTop:7,padding:12,borderRadius:8,border:"1px solid #34445b",background:"#080e19",color:"#edf4ff"}}>
              <option value="host">Host / dominio</option><option value="gateway">Gateway IPv4</option><option value="ip">Dirección IP</option><option value="phone">Número telefónico</option><option value="email">Correo electrónico</option>
            </select>
          </label>
          <label style={{color:"#91a2ba",fontSize:12}}>Indicador
            <input value={value} onChange={e=>setValue(e.target.value)} placeholder={kind==="host"?"example.com":kind==="gateway"||kind==="ip"?"192.0.2.1":kind==="phone"?"+51999999999":"contacto@example.com"} style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:7,padding:12,borderRadius:8,border:"1px solid #34445b",background:"#080e19",color:"#edf4ff"}} />
          </label>
        </div>
        <div style={{marginTop:12,color:valid?"#54e0c1":"#91a2ba",fontSize:12}}>{!v?"Introduce un indicador.":valid?local?"IP privada: solo tiene significado dentro de su red local.":"Formato válido; el resultado dependerá de las fuentes públicas.":"Formato no reconocido."}</div>
        {valid&&<div style={{display:"flex",flexWrap:"wrap",gap:9,marginTop:16}}>{sources.map(s=><a key={s.url} href={s.url} target="_blank" rel="noreferrer" style={{padding:"10px 13px",borderRadius:8,background:"#54e0c1",color:"#07131a",fontWeight:750,fontSize:12,textDecoration:"none"}}>{s.label} ↗</a>)}</div>}
        <p style={{color:"#91a2ba",fontSize:11,lineHeight:1.6,marginBottom:0}}>Los sitios externos reciben el indicador consultado. Evita enviar teléfonos o correos personales sin una base legítima. No se realizan consultas ocultas ni accesos a cuentas o dispositivos.</p>
      </section>
      <section style={{border:"1px solid #23334a",borderRadius:12,padding:18,background:"#101a2a",marginTop:16}}>
        <h2 style={{fontSize:18,marginTop:0}}>Analizador de metadatos</h2>
        <p style={{color:"#91a2ba",fontSize:12,lineHeight:1.6}}>Selecciona una imagen JPEG o PNG. El archivo se procesa en este navegador; no se carga a un servidor.</p>
        <input type="file" accept="image/jpeg,image/png" onChange={e=>inspect(e.target.files?.[0])} style={{color:"#b9cced",maxWidth:"100%"}} />
        {fileName&&<div style={{color:"#54e0c1",fontSize:12,marginTop:10}}>{fileName}</div>}
        {status&&<p style={{color:"#ffca75",fontSize:12}}>{status}</p>}
        {meta.length>0&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:9,marginTop:14}}>{meta.map((m,i)=><div key={m.label+"-"+i} style={{padding:11,borderRadius:8,background:"#080e19",border:"1px solid #23334a",minWidth:0}}><small style={{color:"#91a2ba"}}>{m.label}</small><div style={{color:"#edf4ff",fontSize:12,overflowWrap:"anywhere",marginTop:4}}>{m.value}</div></div>)}</div>}
      </section>
      <aside style={{marginTop:16,padding:14,borderRadius:9,background:"#172235",color:"#b9cced",fontSize:12,lineHeight:1.7}}>
        <strong>Alcance actual:</strong> OSINT pasivo con fuentes públicas abiertas manualmente; validación de indicadores; lectura local de EXIF JPEG y campos PNG tEXt. Los bloques PNG comprimidos solo se detectan. No obtiene IP desde un número, no convierte IP en GPS ni identifica por sí sola al titular de una cuenta. Un gateway privado requiere contexto de la red donde opera.
      </aside>
    </div>
  </main>;
}
