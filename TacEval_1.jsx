import React from 'react';
import { useState, useEffect, useCallback, useRef } from "react";
// --- AGREGÁ ESTAS LÍNEAS ABAJO DE TUS IMPORTS ---
import { db } from "./firebase";
import { doc, onSnapshot, setDoc } from "firebase/firestore";

/* ============================================================
   TAC-EVAL v2.0 — Sistema de Seguimiento y Evaluación
   Estética militar | 1 Coordinador + 5 Evaluadores
   Almacenamiento persistente compartido en tiempo real
   ============================================================ */

const C = {
  bg0:'#050c05', bg1:'#0a140a', bg2:'#0f1e0f', bg3:'#142414',
  bd1:'#1a3a1a', bd2:'#2a5a2a',
  g1:'#2e5a18', g2:'#3e7a22', g3:'#52a030', g4:'#72c448',
  kh:'#727a42', gd:'#a89020', gd2:'#ccb040',
  tx:'#a0c878', tx2:'#527040', tx3:'#28402a',
  wh:'#c8d8b0', r1:'#6a1010', r2:'#aa2828',
  o1:'#6a3808', o2:'#aa6020',
};
const F = "'Courier New', Courier, monospace";

// Usuarios por defecto (seed)
const DEFAULT_USERS = [
  { id:'coord', name:'RODRÍGUEZ, Carlos A.', role:'coordinator', rank:'COORDINADOR GRAL.' },
  { id:'eval1', name:'MARTÍNEZ, Alberto M.', role:'evaluator',   rank:'EVALUADOR-01' },
  { id:'eval2', name:'GÓMEZ, Beatriz S.',    role:'evaluator',   rank:'EVALUADOR-02' },
  { id:'eval3', name:'SÁNCHEZ, Carlos E.',   role:'evaluator',   rank:'EVALUADOR-03' },
  { id:'eval4', name:'LÓPEZ, Diana P.',      role:'evaluator',   rank:'EVALUADOR-04' },
  { id:'eval5', name:'TORRES, Eduardo F.',   role:'evaluator',   rank:'EVALUADOR-05' },
];

const ST = {
  pending:     { label:'PENDIENTE',     color:'#aa6020', bg:'#1a0e04', icon:'○' },
  in_progress: { label:'EN EVALUACIÓN', color:'#ccb040', bg:'#1a1604', icon:'◑' },
  completed:   { label:'EVALUADO',      color:'#52a030', bg:'#0a180a', icon:'●' },
};
const PR = {
  high:   { label:'ALTA',  color:'#aa2828' },
  medium: { label:'MEDIA', color:'#ccb040' },
  low:    { label:'BAJA',  color:'#52a030' },
};
const ET = {
  evaluation: { label:'EVALUACIÓN',    color:'#ccb040' },
  meeting:    { label:'REUNIÓN',       color:'#52a030' },
  admin:      { label:'ADMINISTRATIVO',color:'#727a42' },
  other:      { label:'OTRO',          color:'#527040' },
};

const SK = { co:'te-co-v3', em:'te-em-v3', ev:'te-ev-v3', ms:'te-ms-v3', us:'te-us-v3', upd:'te-upd-v3' };

const now = Date.now();
const SEED_CO = [
  { id:'c1', name:'ALFA TECHNOLOGIES S.A.',  sector:'Tecnología',  contact:'Ing. Juan M. Pérez', phone:'011-4555-0100', active:true },
  { id:'c2', name:'BRAVO INDUSTRIAS S.R.L.', sector:'Manufactura', contact:'Lic. Ana S. García',  phone:'011-4444-0200', active:true },
  { id:'c3', name:'CHARLIE CONSULTING',       sector:'Consultoría', contact:'Dr. Carlos E. Ruiz',  phone:'011-4333-0300', active:true },
  { id:'c4', name:'DELTA SERVICIOS S.A.',     sector:'Servicios',   contact:'Mg. Laura B. Vega',   phone:'011-4222-0400', active:true },
];
const SEED_EM = [
  { id:'e1', name:'Hernández, Pedro J.',  pos:'Jefe de Operaciones',   cid:'c1', ev:'eval1', st:'pending',     pr:'high',   notes:'',                               sch:'',           evd:'' },
  { id:'e2', name:'Rodríguez, María L.',  pos:'Supervisora de Planta',  cid:'c2', ev:'eval2', st:'in_progress', pr:'medium', notes:'Evaluación iniciada - Sesión 2', sch:'2026-06-22', evd:'' },
  { id:'e3', name:'García, Luis A.',      pos:'Analista Senior',         cid:'c1', ev:'eval1', st:'completed',   pr:'low',    notes:'Aprobado con distinción. 94/100', sch:'2026-06-18', evd:'2026-06-20' },
  { id:'e4', name:'Fernández, Rosa M.',   pos:'Gerente General',         cid:'c3', ev:'eval3', st:'pending',     pr:'high',   notes:'',                               sch:'',           evd:'' },
  { id:'e5', name:'López, Tomás R.',      pos:'Director Comercial',      cid:'c2', ev:'eval4', st:'pending',     pr:'medium', notes:'',                               sch:'2026-06-25', evd:'' },
  { id:'e6', name:'Martínez, Sofía C.',   pos:'Recursos Humanos',        cid:'c4', ev:'eval5', st:'pending',     pr:'low',    notes:'',                               sch:'',           evd:'' },
];
const SEED_EV = [
  { id:'v1', date:'2026-06-22', time:'09:00', title:'Evaluación: Rodríguez M.',        type:'evaluation', by:'coord', desc:'Performance – BRAVO INDUSTRIAS',          asg:['eval2'] },
  { id:'v2', date:'2026-06-22', time:'14:00', title:'Reunión de coordinación semanal', type:'meeting',    by:'coord', desc:'Revisión de avances y nuevas asignaciones', asg:['eval1','eval2','eval3','eval4','eval5'] },
  { id:'v3', date:'2026-06-25', time:'10:00', title:'Evaluación: López T.',            type:'evaluation', by:'coord', desc:'Evaluación directiva – BRAVO INDUSTRIAS',   asg:['eval4'] },
  { id:'v4', date:'2026-06-26', time:'11:00', title:'Evaluación: Hernández P.',        type:'evaluation', by:'coord', desc:'Evaluación operativa – ALFA TECHNOLOGIES',  asg:['eval1'] },
];
const SEED_MS = [
  { id:'m1', fr:'coord', to:'all',   subj:'ALERTA OPERACIONAL: Inicio Q2-2026', body:'Se inicia formalmente el ciclo de evaluaciones Q2-2026. Todos los evaluadores deben confirmar disponibilidad a la brevedad.', ts:now-7200000, rd:['coord'], pr:'high' },
  { id:'m2', fr:'eval1', to:'coord', subj:'Confirmación – Evaluador 01',        body:'Confirmo disponibilidad completa para el ciclo Q2-2026.',                                                                        ts:now-3600000, rd:['eval1'], pr:'normal' },
  { id:'m3', fr:'eval2', to:'coord', subj:'Confirmación – Evaluador 02',        body:'Disponible. Rodríguez M. tiene evaluación programada para hoy 22/06 a las 09:00hs.',                                           ts:now-1800000, rd:['eval2'], pr:'normal' },
];

const uid  = () => `${Date.now()}-${Math.random().toString(36).substr(2,6)}`;
const tod  = () => new Date().toISOString().split('T')[0];
const fmD  = d  => d ? new Date(d+'T12:00:00').toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric'}) : '—';
const fmT  = ts => new Date(ts).toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});

// Apuntamos a un documento único en la nube que guardará todo el estado del sistema
const docRef = doc(db, "sistema", "tac-eval-datos");

const store = {
  // Ahora el SET guarda directamente en el documento de Firebase
  async set(v) {
    try {
      await setDoc(docRef, v);
      return true;
    } catch (e) {
      console.error("Error al guardar en Firebase:", e);
      return false;
    }
  }
};

/* ── UI ATOMS ─────────────────────────────────────────────── */

function Btn({ children, onClick, v='default', sm, dis, style }) {
  const [h,sH]=useState(false);
  const vs={
    default:{ bg:h?C.g2:C.g1, bd:C.bd2, cl:C.wh },
    gold:   { bg:h?'#7a6010':'#5a4808', bd:C.gd, cl:C.gd2 },
    danger: { bg:h?C.r1:'#3a0808', bd:C.r2, cl:'#ee8888' },
    ghost:  { bg:'transparent', bd:C.bd1, cl:C.tx2 },
    active: { bg:C.gd, bd:C.gd2, cl:C.bg0 },
  }[v];
  return (
    <button onClick={onClick} disabled={dis}
      onMouseEnter={()=>sH(true)} onMouseLeave={()=>sH(false)}
      style={{ display:'inline-flex',alignItems:'center',justifyContent:'center',gap:'5px',
        padding:sm?'3px 8px':'6px 12px', fontFamily:F, fontSize:sm?'10px':'12px',
        fontWeight:'bold', letterSpacing:'1px', cursor:dis?'not-allowed':'pointer',
        border:`1px solid ${vs.bd}`, background:vs.bg, color:vs.cl,
        textTransform:'uppercase', opacity:dis?0.5:1, transition:'all 0.12s', ...style }}>
      {children}
    </button>
  );
}

function Inp({ val, on, ph, type='text', style }) {
  return <input type={type} value={val} onChange={e=>on(e.target.value)} placeholder={ph}
    style={{ background:C.bg1, border:`1px solid ${C.bd1}`, color:C.tx, fontFamily:F, fontSize:'12px',
      padding:'6px 9px', outline:'none', width:'100%', boxSizing:'border-box', ...style }} />;
}
function Sel({ val, on, children, style }) {
  return <select value={val} onChange={e=>on(e.target.value)}
    style={{ background:C.bg1, border:`1px solid ${C.bd1}`, color:C.tx, fontFamily:F, fontSize:'12px',
      padding:'6px 9px', outline:'none', width:'100%', boxSizing:'border-box', cursor:'pointer', ...style }}>
    {children}
  </select>;
}
function Txta({ val, on, rows=3, ph }) {
  return <textarea value={val} onChange={e=>on(e.target.value)} rows={rows} placeholder={ph}
    style={{ background:C.bg1, border:`1px solid ${C.bd1}`, color:C.tx, fontFamily:F, fontSize:'12px',
      padding:'6px 9px', width:'100%', boxSizing:'border-box', outline:'none', resize:'vertical' }} />;
}
function Card({ children, style }) {
  return <div style={{ background:C.bg2, border:`1px solid ${C.bd1}`, padding:'14px', ...style }}>{children}</div>;
}
function SecTitle({ children, right }) {
  return (
    <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'16px' }}>
      <div style={{ color:C.gd2,fontWeight:'bold',fontSize:'14px',letterSpacing:'2px',display:'flex',alignItems:'center',gap:'8px' }}>
        <span style={{ color:C.g3 }}>▶</span>{children}
      </div>
      {right}
    </div>
  );
}
function Bdg({ children, color, bg }) {
  return <span style={{ border:`1px solid ${color||C.g3}`, background:bg||'transparent', color:color||C.g3,
    padding:'1px 5px', fontSize:'10px', fontFamily:F, letterSpacing:'1px', fontWeight:'bold', display:'inline-block', whiteSpace:'nowrap' }}>{children}</span>;
}
function Lbl({ children }) { return <div style={{ color:C.tx3, fontSize:'10px', letterSpacing:'1px', marginBottom:'3px' }}>{children}</div>; }
function Fld({ label, children }) { return <div><Lbl>{label}</Lbl>{children}</div>; }
function Modal({ children }) {
  return (
    <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.88)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000 }}>
      <div style={{ background:C.bg1, border:`1px solid ${C.gd}`, padding:'24px', maxWidth:'540px', width:'94%', maxHeight:'88vh', overflowY:'auto' }}>
        {children}
      </div>
    </div>
  );
}
function Stat({ label, val, sub, color }) {
  return (
    <div style={{ background:C.bg2, border:`1px solid ${C.bd1}`, borderTop:`3px solid ${color}`, padding:'14px', textAlign:'center' }}>
      <div style={{ color:C.tx3, fontSize:'9px', letterSpacing:'2px', marginBottom:'6px' }}>{label}</div>
      <div style={{ color, fontSize:'30px', fontWeight:'bold', lineHeight:1 }}>{val}</div>
      <div style={{ color:C.tx3, fontSize:'10px', marginTop:'4px' }}>{sub}</div>
    </div>
  );
}

/* ── LOADING ──────────────────────────────────────────────── */
function LoadScreen() {
  const [dots,setDots]=useState('');
  useEffect(()=>{ const t=setInterval(()=>setDots(d=>d.length<3?d+'.':''),400); return ()=>clearInterval(t); },[]);
  return (
    <div style={{ background:C.bg0, minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:F,
      backgroundImage:`repeating-linear-gradient(0deg,transparent,transparent 32px,rgba(42,90,42,0.04) 32px,rgba(42,90,42,0.04) 33px),repeating-linear-gradient(90deg,transparent,transparent 32px,rgba(42,90,42,0.04) 32px,rgba(42,90,42,0.04) 33px)` }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:'52px', marginBottom:'12px', color:C.gd }}>⊕</div>
        <div style={{ color:C.gd2, letterSpacing:'5px', fontSize:'22px', fontWeight:'bold', marginBottom:'6px' }}>TAC-EVAL</div>
        <div style={{ color:C.g3, letterSpacing:'3px', fontSize:'12px' }}>INICIANDO SISTEMA{dots}</div>
        <div style={{ color:C.tx3, marginTop:'10px', fontSize:'10px', letterSpacing:'2px' }}>AUTENTICANDO ACCESO SEGURO</div>
      </div>
    </div>
  );
}

/* ── LOGIN ────────────────────────────────────────────────── */
function LoginScreen({ onLogin, users }) {
  const [sel,setSel]=useState(null);
  const [hov,setHov]=useState(null);
  return (
    <div style={{ background:C.bg0, minHeight:'100vh', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', fontFamily:F,
      backgroundImage:`repeating-linear-gradient(0deg,transparent,transparent 32px,rgba(42,90,42,0.03) 32px,rgba(42,90,42,0.03) 33px),repeating-linear-gradient(90deg,transparent,transparent 32px,rgba(42,90,42,0.03) 32px,rgba(42,90,42,0.03) 33px)` }}>
      <div style={{ textAlign:'center', marginBottom:'28px' }}>
        <div style={{ fontSize:'10px', color:C.tx3, letterSpacing:'4px', marginBottom:'8px' }}>◄ SISTEMA CLASIFICADO — ACCESO RESTRINGIDO ►</div>
        <div style={{ fontSize:'34px', color:C.gd2, letterSpacing:'8px', fontWeight:'bold', marginBottom:'4px' }}>⊕ TAC-EVAL</div>
        <div style={{ fontSize:'11px', color:C.tx2, letterSpacing:'3px' }}>SISTEMA DE SEGUIMIENTO Y EVALUACIÓN DE PERSONAL</div>
        <div style={{ fontSize:'10px', color:C.tx3, marginTop:'6px', letterSpacing:'2px' }}>VERSIÓN 2.0 — OPERACIONES Q2-2026</div>
      </div>
      <div style={{ border:`1px solid ${C.gd}`, padding:'24px', background:'rgba(10,20,10,0.96)', minWidth:'540px', maxWidth:'560px' }}>
        <div style={{ color:C.gd, fontSize:'10px', letterSpacing:'3px', textAlign:'center', marginBottom:'18px', borderBottom:`1px solid ${C.bd1}`, paddingBottom:'12px' }}>
          IDENTIFICACIÓN DE USUARIO — SELECCIONE SU PERFIL
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px', marginBottom:'18px' }}>
          {users.map(u => {
            const isC=u.role==='coordinator', isSel=sel===u.id, isHov=hov===u.id;
            return (
              <div key={u.id} onClick={()=>setSel(u.id)}
                onMouseEnter={()=>setHov(u.id)} onMouseLeave={()=>setHov(null)}
                style={{ border:`1px solid ${isSel?C.gd:isHov?C.bd2:C.bd1}`, background:isSel?'#1c1c04':isHov?C.bg3:C.bg2,
                  padding:'10px 12px', cursor:'pointer', transition:'all 0.12s', display:'flex', alignItems:'center', gap:'10px' }}>
                <div style={{ width:'36px', height:'36px', background:isC?C.g1:C.bg1, border:`1px solid ${isC?C.gd:C.g2}`,
                  display:'flex', alignItems:'center', justifyContent:'center', color:isC?C.gd2:C.g3, fontWeight:'bold', fontSize:isC?'18px':'13px', flexShrink:0 }}>
                  {isC ? '★' : u.id.replace('eval','')}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ color:isC?C.gd2:C.wh, fontSize:'11px', fontWeight:'bold' }}>{u.name}</div>
                  <div style={{ color:isC?C.gd:C.tx2, fontSize:'10px', marginTop:'2px', letterSpacing:'1px' }}>{u.rank}</div>
                </div>
                {isSel && <span style={{ color:C.gd2 }}>◄</span>}
              </div>
            );
          })}
        </div>
        <Btn onClick={()=>sel&&onLogin(users.find(u=>u.id===sel))} dis={!sel} v="gold" style={{ width:'100%', padding:'10px', fontSize:'13px', letterSpacing:'3px' }}>
          ▶ CONFIRMAR ACCESO AL SISTEMA
        </Btn>
      </div>
      <div style={{ marginTop:'14px', color:C.tx3, fontSize:'10px', letterSpacing:'2px' }}>
        ACCESO NO AUTORIZADO SERÁ REGISTRADO Y SANCIONADO
      </div>
    </div>
  );
}

/* ── HEADER ───────────────────────────────────────────────── */
function AppHeader({ user, users, onLogout, lastSync, unread }) {
  const [time,setTime]=useState(new Date());
  useEffect(()=>{ const t=setInterval(()=>setTime(new Date()),1000); return ()=>clearInterval(t); },[]);
  // usar nombre actualizado desde users
  const currentUser = users.find(u=>u.id===user.id) || user;
  const isC=currentUser.role==='coordinator';
  return (
    <div style={{ background:C.bg1, borderBottom:`2px solid ${C.gd}`, padding:'0 16px', height:'52px',
      display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
      <div style={{ display:'flex', alignItems:'center', gap:'16px' }}>
        <div style={{ color:C.gd2, fontWeight:'bold', fontSize:'17px', letterSpacing:'4px' }}>⊕ TAC-EVAL</div>
        <div style={{ color:C.tx3, fontSize:'10px', letterSpacing:'2px', borderLeft:`1px solid ${C.bd1}`, paddingLeft:'16px' }}>
          SISTEMA DE SEGUIMIENTO Y EVALUACIÓN
        </div>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:'14px', fontSize:'11px' }}>
        <div style={{ color:C.g3, letterSpacing:'2px', fontFamily:F }}>
          {time.toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}
        </div>
        <div style={{ color:C.tx3, fontSize:'10px' }}>⟳ {lastSync?fmT(lastSync):'—'}</div>
        {unread>0&&<div style={{ color:C.r2, fontSize:'11px', fontWeight:'bold', letterSpacing:'1px' }}>✉ [{unread}] SIN LEER</div>}
        <div style={{ display:'flex', alignItems:'center', gap:'8px', borderLeft:`1px solid ${C.bd1}`, paddingLeft:'14px' }}>
          <div style={{ width:'26px', height:'26px', background:isC?C.g1:C.bg1, border:`1px solid ${isC?C.gd:C.g2}`,
            display:'flex', alignItems:'center', justifyContent:'center', color:isC?C.gd2:C.g3, fontWeight:'bold', fontSize:'12px' }}>
            {isC ? '★' : currentUser.id.replace('eval','')}
          </div>
          <div>
            <div style={{ color:C.wh, fontWeight:'bold', fontSize:'11px' }}>{currentUser.name}</div>
            <div style={{ color:isC?C.gd:C.tx2, fontSize:'9px', letterSpacing:'1px' }}>{currentUser.rank}</div>
          </div>
        </div>
        <Btn onClick={onLogout} v="ghost" sm>⊘ SALIR</Btn>
      </div>
    </div>
  );
}

/* ── SIDEBAR ──────────────────────────────────────────────── */
function AppSidebar({ tab, setTab, user, unread }) {
  const items = [
    { id:'dashboard', icon:'◈', label:'COMANDO',    sub:'Centro de control' },
    { id:'companies', icon:'⬡', label:'EMPRESAS',   sub:'Registro' },
    { id:'personnel', icon:'◉', label:'PERSONAL',   sub:'Seguimiento' },
    { id:'calendar',  icon:'▦', label:'CALENDARIO', sub:'Actividades' },
    { id:'messages',  icon:'✉', label:'MENSAJES',   sub:unread>0?`[${unread} NUEVO${unread>1?'S':''}]`:'Comunicaciones' },
  ];
  if (user.role==='coordinator') items.push({ id:'manage', icon:'⚙', label:'GESTIÓN', sub:'Administración' });
  return (
    <div style={{ width:'175px', background:C.bg1, borderRight:`1px solid ${C.bd1}`, flexShrink:0, display:'flex', flexDirection:'column' }}>
      <div style={{ padding:'8px 12px', color:C.tx3, fontSize:'9px', letterSpacing:'2px', borderBottom:`1px solid ${C.bd1}`, marginBottom:'2px' }}>
        MÓDULOS OPERATIVOS
      </div>
      {items.map(it => {
        const active=tab===it.id, alert=it.id==='messages'&&unread>0;
        return (
          <div key={it.id} onClick={()=>setTab(it.id)}
            style={{ padding:'10px 14px', cursor:'pointer', background:active?C.bg3:'transparent',
              borderLeft:`3px solid ${active?C.gd:'transparent'}`, borderBottom:`1px solid ${C.bd1}`, transition:'all 0.12s' }}>
            <div style={{ color:active?C.gd2:C.tx2, fontWeight:'bold', fontSize:'11px', letterSpacing:'1px', display:'flex', alignItems:'center', gap:'6px' }}>
              {it.icon} {it.label} {alert&&<span style={{ color:C.r2 }}>●</span>}
            </div>
            <div style={{ color:alert?C.r2:active?C.g3:C.tx3, fontSize:'10px', marginTop:'2px', paddingLeft:'17px' }}>{it.sub}</div>
          </div>
        );
      })}
      <div style={{ flex:1 }} />
      <div style={{ padding:'10px 12px', borderTop:`1px solid ${C.bd1}`, color:C.tx3, fontSize:'9px', letterSpacing:'1px', textAlign:'center' }}>
        TAC-EVAL v2.0<br/><span style={{ fontSize:'8px' }}>© 2026 — USO RESTRINGIDO</span>
      </div>
    </div>
  );
}

/* ── DASHBOARD ────────────────────────────────────────────── */
function Dashboard({ data, user, users, setTab }) {
  const { co, em, ev, ms } = data;
  const t=tod();
  const myEm = user.role==='coordinator' ? em : em.filter(e=>e.ev===user.id);
  const todayEvs = ev.filter(e => e.date===t&&(user.role==='coordinator'||e.by===user.id||e.asg?.includes(user.id)));
  const recent = [...ms].sort((a,b)=>b.ts-a.ts).slice(0,4);
  return (
    <div>
      <SecTitle>
        CENTRO DE COMANDO — {new Date().toLocaleDateString('es-AR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'}).toUpperCase()}
      </SecTitle>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'10px', marginBottom:'16px' }}>
        <Stat label="TOTAL PERSONAL"  val={em.length}                                sub={`${co.length} empresas`} color={C.g3}  />
        <Stat label="PENDIENTES"      val={em.filter(e=>e.st==='pending').length}     sub="Por evaluar"             color={C.o2}  />
        <Stat label="EN EVALUACIÓN"   val={em.filter(e=>e.st==='in_progress').length} sub="En proceso"              color={C.gd2} />
        <Stat label="COMPLETADOS"     val={em.filter(e=>e.st==='completed').length}   sub="Evaluados"               color={C.g4}  />
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
        <Card>
          <div style={{ color:C.gd, fontWeight:'bold', fontSize:'12px', letterSpacing:'2px', marginBottom:'12px', display:'flex', justifyContent:'space-between' }}>
            ACTIVIDADES DE HOY <Bdg color={C.gd}>{todayEvs.length}</Bdg>
          </div>
          {todayEvs.length===0
            ? <div style={{ color:C.tx3, textAlign:'center', padding:'16px', fontSize:'11px' }}>— SIN ACTIVIDADES PROGRAMADAS —</div>
            : todayEvs.map(e=>(
              <div key={e.id} style={{ borderLeft:`3px solid ${ET[e.type]?.color||C.g3}`, paddingLeft:'10px', marginBottom:'9px' }}>
                <div style={{ color:C.wh, fontWeight:'bold', fontSize:'12px' }}>{e.time} — {e.title}</div>
                <div style={{ color:C.tx2, fontSize:'10px' }}>{e.desc}</div>
              </div>
            ))}
          <Btn onClick={()=>setTab('calendar')} sm v="ghost" style={{ width:'100%', marginTop:'8px' }}>VER CALENDARIO COMPLETO ►</Btn>
        </Card>
        <Card>
          <div style={{ color:C.gd, fontWeight:'bold', fontSize:'12px', letterSpacing:'2px', marginBottom:'12px', display:'flex', justifyContent:'space-between' }}>
            MI PERSONAL ASIGNADO <Bdg color={C.gd}>{myEm.length}</Bdg>
          </div>
          {myEm.slice(0,5).map(e=>{
            const c=co.find(x=>x.id===e.cid), s=ST[e.st];
            return (
              <div key={e.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', borderBottom:`1px solid ${C.bd1}`, paddingBottom:'6px', marginBottom:'6px' }}>
                <div>
                  <div style={{ color:C.wh, fontSize:'11px', fontWeight:'bold' }}>{e.name}</div>
                  <div style={{ color:C.tx3, fontSize:'10px' }}>{c?.name}</div>
                </div>
                <Bdg color={s.color} bg={s.bg}>{s.icon} {s.label}</Bdg>
              </div>
            );
          })}
          {myEm.length>5&&<div style={{ color:C.tx3, fontSize:'10px', textAlign:'right' }}>... y {myEm.length-5} más</div>}
          <Btn onClick={()=>setTab('personnel')} sm v="ghost" style={{ width:'100%', marginTop:'8px' }}>VER SEGUIMIENTO COMPLETO ►</Btn>
        </Card>
      </div>
      <Card style={{ marginTop:'12px' }}>
        <div style={{ color:C.gd, fontWeight:'bold', fontSize:'12px', letterSpacing:'2px', marginBottom:'12px' }}>COMUNICACIONES RECIENTES</div>
        {recent.map(m=>{
          const sndr=users.find(u=>u.id===m.fr);
          const ur=(m.to==='all'||m.to===user.id)&&!m.rd?.includes(user.id);
          return (
            <div key={m.id} style={{ borderBottom:`1px solid ${C.bd1}`, paddingBottom:'7px', marginBottom:'7px', opacity:ur?1:0.55 }}>
              <div style={{ display:'flex', justifyContent:'space-between' }}>
                <div style={{ color:ur?C.gd2:C.tx2, fontWeight:ur?'bold':'normal', fontSize:'11px' }}>{ur?'► ':''}{m.subj}</div>
                <div style={{ color:C.tx3, fontSize:'10px' }}>{fmT(m.ts)}</div>
              </div>
              <div style={{ color:C.tx3, fontSize:'10px' }}>{sndr?.rank}: {sndr?.name}</div>
            </div>
          );
        })}
        {recent.length===0&&<div style={{ color:C.tx3, textAlign:'center', padding:'12px', fontSize:'11px' }}>— SIN MENSAJES —</div>}
        <Btn onClick={()=>setTab('messages')} sm v="ghost" style={{ width:'100%', marginTop:'8px' }}>VER MENSAJERÍA ►</Btn>
      </Card>
    </div>
  );
}

/* ── EMPRESAS ─────────────────────────────────────────────── */
function Companies({ data, user, upd }) {
  const { co, em } = data;
  const [form,setForm]=useState(null);
  const [fd,setFd]=useState({ name:'', sector:'', contact:'', phone:'', email:'' });
  const canE=user.role==='coordinator';
  const openNew=()=>{ setFd({ name:'', sector:'', contact:'', phone:'', email:'' }); setForm('new'); };
  const openEdit=c=>{ setFd({ name:c.name, sector:c.sector, contact:c.contact, phone:c.phone, email:c.email||'' }); setForm(c); };
  const save=()=>{
    if(!fd.name.trim()) return;
    upd('co', form==='new'?[...co,{id:uid(),...fd,active:true}]:co.map(c=>c.id===form.id?{...c,...fd}:c));
    setForm(null);
  };
  const del=id=>{ if(confirm('¿Confirmar eliminación de empresa?')) upd('co',co.filter(c=>c.id!==id)); };
  const toggle=id=>upd('co',co.map(c=>c.id===id?{...c,active:!c.active}:c));
  return (
    <div>
      <SecTitle right={canE&&<Btn onClick={openNew} sm>+ NUEVA EMPRESA</Btn>}>REGISTRO DE EMPRESAS</SecTitle>
      {form&&(
        <Modal>
          <div style={{ color:C.gd2, fontWeight:'bold', fontSize:'13px', letterSpacing:'2px', marginBottom:'16px' }}>
            {form==='new'?'+ REGISTRAR EMPRESA':'✎ EDITAR EMPRESA'}
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px', marginBottom:'12px' }}>
            <Fld label="DENOMINACIÓN *"><Inp val={fd.name}    on={v=>setFd(f=>({...f,name:v}))}    ph="Nombre de la empresa" /></Fld>
            <Fld label="SECTOR">        <Inp val={fd.sector}  on={v=>setFd(f=>({...f,sector:v}))}  ph="Sector / industria"   /></Fld>
            <Fld label="CONTACTO">      <Inp val={fd.contact} on={v=>setFd(f=>({...f,contact:v}))} ph="Nombre del contacto"  /></Fld>
            <Fld label="TELÉFONO">      <Inp val={fd.phone}   on={v=>setFd(f=>({...f,phone:v}))}   ph="Número de teléfono"   /></Fld>
            <div style={{ gridColumn:'1/-1' }}><Fld label="EMAIL"><Inp val={fd.email} on={v=>setFd(f=>({...f,email:v}))} ph="Correo electrónico" /></Fld></div>
          </div>
          <div style={{ display:'flex', gap:'8px' }}>
            <Btn onClick={save} v="gold">✓ GUARDAR</Btn>
            <Btn onClick={()=>setForm(null)} v="ghost">✕ CANCELAR</Btn>
          </div>
        </Modal>
      )}
      <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
        {co.map(c=>{
          const ec=em.filter(e=>e.cid===c.id).length, ev=em.filter(e=>e.cid===c.id&&e.st==='completed').length;
          return (
            <div key={c.id} style={{ background:C.bg2, border:`1px solid ${C.bd1}`, padding:'14px', display:'flex', alignItems:'center', gap:'14px', opacity:c.active?1:0.5 }}>
              <div style={{ width:'42px',height:'42px', background:c.active?C.g1:'#181818', border:`1px solid ${c.active?C.g2:C.bd1}`, display:'flex',alignItems:'center',justifyContent:'center', color:c.active?C.g3:C.tx3, fontSize:'20px', flexShrink:0 }}>⬡</div>
              <div style={{ flex:1 }}>
                <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                  <span style={{ color:C.wh, fontWeight:'bold', fontSize:'13px' }}>{c.name}</span>
                  {!c.active&&<Bdg color={C.r2}>INACTIVA</Bdg>}
                </div>
                <div style={{ color:C.tx2, fontSize:'11px', marginTop:'3px' }}>{c.sector} | {c.contact} | {c.phone}</div>
              </div>
              <div style={{ display:'flex', gap:'16px', borderLeft:`1px solid ${C.bd1}`, paddingLeft:'14px', textAlign:'center' }}>
                <div><div style={{ color:C.g3, fontSize:'20px', fontWeight:'bold' }}>{ec}</div><div style={{ color:C.tx3, fontSize:'9px', letterSpacing:'1px' }}>PERSONAL</div></div>
                <div><div style={{ color:C.gd2, fontSize:'20px', fontWeight:'bold' }}>{ev}</div><div style={{ color:C.tx3, fontSize:'9px', letterSpacing:'1px' }}>EVALUADOS</div></div>
              </div>
              {canE&&(
                <div style={{ display:'flex', gap:'5px', flexShrink:0 }}>
                  <Btn onClick={()=>openEdit(c)} v="ghost" sm>✎</Btn>
                  <Btn onClick={()=>toggle(c.id)} v="ghost" sm>{c.active?'⊗':'⊕'}</Btn>
                  <Btn onClick={()=>del(c.id)} v="danger" sm>✕</Btn>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── PERSONAL (KANBAN) ────────────────────────────────────── */
function Personnel({ data, user, users, upd }) {
  const { co, em } = data;
  const [form,setForm]=useState(null);
  const [filt,setFilt]=useState({ co:'all', ev:'all', st:'all' });
  const canE=user.role==='coordinator';
  const isEv=user.role==='evaluator';
  const filtered=em.filter(e=>{
    if(filt.co!=='all'&&e.cid!==filt.co) return false;
    if(filt.ev!=='all'&&e.ev!==filt.ev)  return false;
    if(filt.st!=='all'&&e.st!==filt.st)  return false;
    return true;
  });
  const byS=s=>filtered.filter(e=>e.st===s);
  const emF={ name:'', pos:'', cid:'', ev:'', st:'pending', pr:'medium', notes:'', sch:'', evd:'' };
  const setStatus=(id,st)=>{
    const emp=em.find(e=>e.id===id); if(!emp) return;
    if(isEv&&emp.ev!==user.id) return;
    upd('em',em.map(e=>e.id===id?{...e,st,evd:st==='completed'?tod():e.evd}:e));
  };
  const save=()=>{
    if(!form.name?.trim()||!form.cid) return;
    upd('em', form.id?em.map(e=>e.id===form.id?{...form}:e):[...em,{...form,id:uid()}]);
    setForm(null);
  };
  const del=id=>{ if(confirm('¿Eliminar registro de personal?')) upd('em',em.filter(e=>e.id!==id)); };
  const evaluators=users.filter(u=>u.role==='evaluator');
  return (
    <div>
      <SecTitle right={canE&&<Btn onClick={()=>setForm({...emF,id:null})} sm>+ AGREGAR PERSONAL</Btn>}>
        SEGUIMIENTO DE PERSONAL
      </SecTitle>
      <div style={{ display:'flex', gap:'8px', marginBottom:'14px', flexWrap:'wrap' }}>
        <Sel val={filt.co} on={v=>setFilt(f=>({...f,co:v}))} style={{ width:'190px' }}>
          <option value="all">TODAS LAS EMPRESAS</option>
          {co.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </Sel>
        {canE&&(
          <Sel val={filt.ev} on={v=>setFilt(f=>({...f,ev:v}))} style={{ width:'155px' }}>
            <option value="all">TODOS LOS EVALUADORES</option>
            {evaluators.map(u=><option key={u.id} value={u.id}>{u.rank}</option>)}
          </Sel>
        )}
        <Sel val={filt.st} on={v=>setFilt(f=>({...f,st:v}))} style={{ width:'160px' }}>
          <option value="all">TODOS LOS ESTADOS</option>
          {Object.entries(ST).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
        </Sel>
      </div>
      {form&&(
        <Modal>
          <div style={{ color:C.gd2, fontWeight:'bold', fontSize:'13px', letterSpacing:'2px', marginBottom:'16px' }}>
            {form.id?'✎ EDITAR REGISTRO':'+ NUEVO REGISTRO DE PERSONAL'}
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px', marginBottom:'12px' }}>
            <div style={{ gridColumn:'1/-1' }}><Fld label="APELLIDO Y NOMBRE *"><Inp val={form.name||''} on={v=>setForm(f=>({...f,name:v}))} ph="Ej: García, Luis A." /></Fld></div>
            <Fld label="CARGO / PUESTO"><Inp val={form.pos||''} on={v=>setForm(f=>({...f,pos:v}))} ph="Cargo" /></Fld>
            <Fld label="EMPRESA *">
              <Sel val={form.cid||''} on={v=>setForm(f=>({...f,cid:v}))}>
                <option value="">Seleccionar...</option>
                {co.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
              </Sel>
            </Fld>
            <Fld label="EVALUADOR ASIGNADO">
              <Sel val={form.ev||''} on={v=>setForm(f=>({...f,ev:v}))}>
                <option value="">Sin asignar</option>
                {evaluators.map(u=><option key={u.id} value={u.id}>{u.rank} — {u.name}</option>)}
              </Sel>
            </Fld>
            <Fld label="ESTADO">
              <Sel val={form.st||'pending'} on={v=>setForm(f=>({...f,st:v}))}>
                {Object.entries(ST).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
              </Sel>
            </Fld>
            <Fld label="PRIORIDAD">
              <Sel val={form.pr||'medium'} on={v=>setForm(f=>({...f,pr:v}))}>
                {Object.entries(PR).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
              </Sel>
            </Fld>
            <Fld label="FECHA PROGRAMADA"><Inp type="date" val={form.sch||''} on={v=>setForm(f=>({...f,sch:v}))} /></Fld>
            <div style={{ gridColumn:'1/-1' }}><Lbl>NOTAS / OBSERVACIONES</Lbl><Txta val={form.notes||''} on={v=>setForm(f=>({...f,notes:v}))} ph="Observaciones..." /></div>
          </div>
          <div style={{ display:'flex', gap:'8px' }}>
            <Btn onClick={save} v="gold">✓ GUARDAR REGISTRO</Btn>
            <Btn onClick={()=>setForm(null)} v="ghost">✕ CANCELAR</Btn>
          </div>
        </Modal>
      )}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'12px' }}>
        {['pending','in_progress','completed'].map(sk=>{
          const sc=ST[sk], emps=byS(sk);
          return (
            <div key={sk}>
              <div style={{ background:C.bg2, border:`1px solid ${C.bd1}`, borderTop:`3px solid ${sc.color}`, padding:'10px 12px', marginBottom:'8px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <div style={{ color:sc.color, fontWeight:'bold', fontSize:'11px', letterSpacing:'2px' }}>{sc.icon} {sc.label}</div>
                <Bdg color={sc.color}>{emps.length}</Bdg>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:'7px' }}>
                {emps.map(e=>{
                  const c=co.find(x=>x.id===e.cid), ev=users.find(u=>u.id===e.ev), mine=e.ev===user.id, p=PR[e.pr];
                  return (
                    <div key={e.id} style={{ background:mine?'#0e1c0e':C.bg2, border:`1px solid ${mine?C.bd2:C.bd1}`, padding:'10px', fontSize:'11px' }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'5px' }}>
                        <div style={{ color:C.wh, fontWeight:'bold', flex:1, marginRight:'6px', fontSize:'12px' }}>{e.name}</div>
                        <Bdg color={p.color} bg="#080808">{e.pr.charAt(0).toUpperCase()}</Bdg>
                      </div>
                      <div style={{ color:C.tx2, marginBottom:'3px' }}>{e.pos}</div>
                      <div style={{ color:C.tx3, fontSize:'10px', marginBottom:'5px' }}>{c?.name}</div>
                      {mine&&<div style={{ color:C.gd2, fontSize:'10px', letterSpacing:'1px', marginBottom:'4px' }}>★ MI ASIGNACIÓN</div>}
                      {ev&&<div style={{ color:C.g3, fontSize:'10px', marginBottom:'4px' }}>◈ {ev.rank}: {ev.name}</div>}
                      {e.sch&&<div style={{ color:C.kh, fontSize:'10px', marginBottom:'4px' }}>📅 Prog: {fmD(e.sch)}</div>}
                      {sk==='completed'&&e.evd&&<div style={{ color:C.g3, fontSize:'10px', marginBottom:'4px' }}>✓ Eval: {fmD(e.evd)}</div>}
                      {e.notes&&<div style={{ color:C.tx3, fontSize:'10px', fontStyle:'italic', borderTop:`1px solid ${C.bd1}`, paddingTop:'5px', marginTop:'5px' }}>{e.notes.length>65?e.notes.slice(0,65)+'...':e.notes}</div>}
                      <div style={{ display:'flex', gap:'4px', marginTop:'8px', flexWrap:'wrap' }}>
                        {sk==='pending'    &&(mine||canE)&&<Btn onClick={()=>setStatus(e.id,'in_progress')} sm v="gold">▶ INICIAR</Btn>}
                        {sk==='in_progress'&&(mine||canE)&&<Btn onClick={()=>setStatus(e.id,'completed')}   sm v="gold">✓ COMPLETAR</Btn>}
                        {sk==='in_progress'&&canE&&        <Btn onClick={()=>setStatus(e.id,'pending')}     sm v="ghost">◄ PREV</Btn>}
                        {sk==='completed'  &&canE&&        <Btn onClick={()=>setStatus(e.id,'pending')}     sm v="ghost">↺ REABRIR</Btn>}
                        {canE&&<Btn onClick={()=>setForm({...e})} sm v="ghost">✎</Btn>}
                        {canE&&<Btn onClick={()=>del(e.id)} sm v="danger">✕</Btn>}
                      </div>
                    </div>
                  );
                })}
                {emps.length===0&&(
                  <div style={{ color:C.tx3, textAlign:'center', padding:'18px', border:`1px dashed ${C.bd1}`, fontSize:'11px' }}>— SIN REGISTROS —</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── CALENDARIO ───────────────────────────────────────────── */
function CalendarView({ data, user, users, upd }) {
  const { ev } = data;
  const [vd,setVd]=useState(new Date());
  const [sel,setSel]=useState(tod());
  const [form,setForm]=useState(null);
  const canE=user.role==='coordinator';
  const yr=vd.getFullYear(), mo=vd.getMonth();
  const fd=new Date(yr,mo,1).getDay(), dim=new Date(yr,mo+1,0).getDate();
  const mn=vd.toLocaleDateString('es-AR',{month:'long',year:'numeric'}).toUpperCase();
  const ds=d=>`${yr}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const dayEvs=d=>ev.filter(e=>e.date===ds(d)&&(canE||e.by===user.id||e.asg?.includes(user.id)));
  const selEvs=[...ev.filter(e=>e.date===sel&&(canE||e.by===user.id||e.asg?.includes(user.id)))].sort((a,b)=>a.time.localeCompare(b.time));
  const eF={ date:sel, time:'09:00', title:'', type:'evaluation', desc:'', asg:[] };
  const save=()=>{
    if(!form.title?.trim()) return;
    upd('ev', form.id?ev.map(e=>e.id===form.id?{...form}:e):[...ev,{...form,id:uid(),by:user.id}]);
    setForm(null);
  };
  const del=id=>upd('ev',ev.filter(e=>e.id!==id));
  const toggleAsg=uid2=>{ const a=form.asg||[]; setForm(f=>({...f,asg:a.includes(uid2)?a.filter(x=>x!==uid2):[...a,uid2]})); };
  const DAYS=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
  const evaluators=users.filter(u=>u.role==='evaluator');
  return (
    <div>
      <SecTitle right={canE&&<Btn onClick={()=>setForm({...eF,id:null})} sm>+ NUEVO EVENTO</Btn>}>CALENDARIO OPERATIVO</SecTitle>
      {form&&(
        <Modal>
          <div style={{ color:C.gd2, fontWeight:'bold', fontSize:'13px', letterSpacing:'2px', marginBottom:'16px' }}>
            {form.id?'✎ EDITAR EVENTO':'+ REGISTRAR ACTIVIDAD'}
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px', marginBottom:'12px' }}>
            <div style={{ gridColumn:'1/-1' }}><Fld label="TÍTULO *"><Inp val={form.title||''} on={v=>setForm(f=>({...f,title:v}))} ph="Título de la actividad" /></Fld></div>
            <Fld label="FECHA"><Inp type="date" val={form.date||''} on={v=>setForm(f=>({...f,date:v}))} /></Fld>
            <Fld label="HORA"><Inp type="time" val={form.time||''} on={v=>setForm(f=>({...f,time:v}))} /></Fld>
            <div style={{ gridColumn:'1/-1' }}><Fld label="TIPO"><Sel val={form.type||'evaluation'} on={v=>setForm(f=>({...f,type:v}))}>{Object.entries(ET).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</Sel></Fld></div>
            <div style={{ gridColumn:'1/-1' }}><Lbl>DESCRIPCIÓN</Lbl><Txta val={form.desc||''} on={v=>setForm(f=>({...f,desc:v}))} rows={2} ph="Descripción..." /></div>
            <div style={{ gridColumn:'1/-1' }}>
              <Lbl>ASIGNAR EVALUADORES</Lbl>
              <div style={{ display:'flex', flexWrap:'wrap', gap:'6px', marginTop:'4px' }}>
                {evaluators.map(u=>{ const s=form.asg?.includes(u.id); return <div key={u.id} onClick={()=>toggleAsg(u.id)} style={{ padding:'3px 10px', cursor:'pointer', border:`1px solid ${s?C.gd:C.bd1}`, background:s?'#1c1c04':'transparent', color:s?C.gd2:C.tx2, fontSize:'10px', letterSpacing:'1px' }}>{u.rank}</div>; })}
              </div>
            </div>
          </div>
          <div style={{ display:'flex', gap:'8px' }}>
            <Btn onClick={save} v="gold">✓ GUARDAR</Btn>
            <Btn onClick={()=>setForm(null)} v="ghost">✕ CANCELAR</Btn>
          </div>
        </Modal>
      )}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 290px', gap:'14px' }}>
        <div style={{ background:C.bg2, border:`1px solid ${C.bd1}` }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 14px', borderBottom:`1px solid ${C.bd1}` }}>
            <Btn onClick={()=>setVd(new Date(yr,mo-1,1))} sm v="ghost">◄</Btn>
            <div style={{ color:C.gd2, fontWeight:'bold', letterSpacing:'3px', fontSize:'13px' }}>{mn}</div>
            <Btn onClick={()=>setVd(new Date(yr,mo+1,1))} sm v="ghost">►</Btn>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderBottom:`1px solid ${C.bd1}` }}>
            {DAYS.map(d=><div key={d} style={{ padding:'7px 4px', textAlign:'center', color:C.tx3, fontSize:'10px', letterSpacing:'1px', fontWeight:'bold' }}>{d}</div>)}
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)' }}>
            {Array.from({length:fd}).map((_,i)=><div key={`ep${i}`} style={{ minHeight:'72px', borderBottom:`1px solid ${C.bd1}`, borderRight:`1px solid ${C.bd1}` }} />)}
            {Array.from({length:dim}).map((_,i)=>{
              const d=i+1, dStr=ds(d), de=dayEvs(d), isT=dStr===tod(), isSel=dStr===sel;
              return (
                <div key={d} onClick={()=>setSel(dStr)} style={{ minHeight:'72px', padding:'4px', borderBottom:`1px solid ${C.bd1}`, borderRight:`1px solid ${C.bd1}`,
                  background:isSel?'#1a2a0a':isT?'#0f1c0f':'transparent', cursor:'pointer',
                  outline:isSel?`1px solid ${C.gd}`:isT?`1px solid ${C.g2}`:'none', outlineOffset:'-1px' }}>
                  <div style={{ color:isT?C.gd2:isSel?C.g3:C.tx2, fontSize:'12px', fontWeight:isT?'bold':'normal', marginBottom:'3px' }}>{d}</div>
                  {de.slice(0,2).map(e=>(
                    <div key={e.id} style={{ background:ET[e.type]?.color+'22', border:`1px solid ${ET[e.type]?.color}`, color:ET[e.type]?.color, fontSize:'9px', padding:'1px 3px', marginBottom:'2px', overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>
                      {e.time} {e.title}
                    </div>
                  ))}
                  {de.length>2&&<div style={{ color:C.tx3, fontSize:'9px' }}>+{de.length-2}</div>}
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ background:C.bg2, border:`1px solid ${C.bd1}`, padding:'12px' }}>
          <div style={{ color:C.gd, fontWeight:'bold', fontSize:'11px', letterSpacing:'2px', marginBottom:'12px', borderBottom:`1px solid ${C.bd1}`, paddingBottom:'8px' }}>
            {new Date(sel+'T12:00:00').toLocaleDateString('es-AR',{weekday:'long',day:'2-digit',month:'long'}).toUpperCase()}
          </div>
          {selEvs.length===0
            ? <div style={{ color:C.tx3, textAlign:'center', padding:'20px', fontSize:'11px' }}>— SIN ACTIVIDADES —</div>
            : selEvs.map(e=>{
              const etc=ET[e.type], cr=users.find(u=>u.id===e.by), asgL=(e.asg||[]).map(a=>users.find(u=>u.id===a)?.rank).filter(Boolean);
              return (
                <div key={e.id} style={{ borderLeft:`3px solid ${etc?.color||C.g3}`, background:C.bg3, padding:'9px', marginBottom:'8px' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'4px' }}>
                    <div style={{ color:C.wh, fontWeight:'bold', fontSize:'11px' }}>{e.time} — {e.title}</div>
                    {(canE||e.by===user.id)&&(
                      <div style={{ display:'flex', gap:'3px' }}>
                        <Btn onClick={()=>setForm({...e})} sm v="ghost">✎</Btn>
                        <Btn onClick={()=>del(e.id)} sm v="danger">✕</Btn>
                      </div>
                    )}
                  </div>
                  <Bdg color={etc?.color}>{etc?.label}</Bdg>
                  {e.desc&&<div style={{ color:C.tx2, fontSize:'10px', marginTop:'5px' }}>{e.desc}</div>}
                  {cr&&<div style={{ color:C.tx3, fontSize:'10px', marginTop:'4px' }}>Por: {cr.rank}</div>}
                  {asgL.length>0&&<div style={{ color:C.g3, fontSize:'10px', marginTop:'3px' }}>Asg: {asgL.join(', ')}</div>}
                </div>
              );
            })}
          {canE&&<Btn onClick={()=>setForm({...eF,id:null,date:sel})} sm style={{ width:'100%', marginTop:'8px' }}>+ AGREGAR EVENTO</Btn>}
        </div>
      </div>
    </div>
  );
}

/* ── MENSAJES ─────────────────────────────────────────────── */
function Messages({ data, user, users, upd }) {
  const { ms } = data;
  const [view,setView]=useState('inbox');
  const [sel,setSel]=useState(null);
  const [cmp,setCmp]=useState({ to:'all', subj:'', body:'', pr:'normal' });
  const inbox=[...ms].filter(m=>m.to==='all'||m.to===user.id||m.fr===user.id).sort((a,b)=>b.ts-a.ts);
  const unread=m=>(m.to==='all'||m.to===user.id)&&!m.rd?.includes(user.id);
  const open=m=>{ setSel(m); if(unread(m)) upd('ms',ms.map(x=>x.id===m.id?{...x,rd:[...(x.rd||[]),user.id]}:x)); setView('msg'); };
  const send=()=>{
    if(!cmp.subj?.trim()||!cmp.body?.trim()) return;
    upd('ms',[...ms,{ id:uid(), fr:user.id, to:cmp.to, subj:cmp.subj, body:cmp.body, pr:cmp.pr, ts:Date.now(), rd:[user.id] }]);
    setCmp({ to:'all', subj:'', body:'', pr:'normal' }); setView('inbox');
  };
  const del=id=>{ upd('ms',ms.filter(m=>m.id!==id)); setView('inbox'); setSel(null); };
  const getPri=pr=>pr==='high'?{c:C.r2,l:'⚠ ALTA'}:pr==='urgent'?{c:'#ee4444',l:'🔴 URGENTE'}:{c:C.tx3,l:'NORMAL'};
  return (
    <div>
      <SecTitle right={
        <div style={{ display:'flex', gap:'6px' }}>
          <Btn onClick={()=>setView('inbox')} sm v={view==='inbox'?'gold':'ghost'}>BANDEJA</Btn>
          <Btn onClick={()=>{ setView('compose'); setCmp({ to:'all', subj:'', body:'', pr:'normal' }); }} sm>+ REDACTAR</Btn>
        </div>
      }>SISTEMA DE MENSAJERÍA</SecTitle>
      {view==='compose'&&(
        <Card style={{ border:`1px solid ${C.gd}` }}>
          <div style={{ color:C.gd2, fontWeight:'bold', fontSize:'12px', letterSpacing:'2px', marginBottom:'12px' }}>✉ REDACTAR MENSAJE</div>
          <div style={{ display:'grid', gap:'10px' }}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px' }}>
              <Fld label="DESTINATARIO">
                <Sel val={cmp.to} on={v=>setCmp(c=>({...c,to:v}))}>
                  <option value="all">TODOS LOS USUARIOS</option>
                  {users.filter(u=>u.id!==user.id).map(u=><option key={u.id} value={u.id}>{u.rank} — {u.name}</option>)}
                </Sel>
              </Fld>
              <Fld label="PRIORIDAD">
                <Sel val={cmp.pr} on={v=>setCmp(c=>({...c,pr:v}))}>
                  <option value="normal">NORMAL</option>
                  <option value="high">ALTA ⚠</option>
                  <option value="urgent">URGENTE 🔴</option>
                </Sel>
              </Fld>
            </div>
            <Fld label="ASUNTO"><Inp val={cmp.subj} on={v=>setCmp(c=>({...c,subj:v}))} ph="Asunto del mensaje" /></Fld>
            <div><Lbl>CONTENIDO</Lbl><Txta val={cmp.body} on={v=>setCmp(c=>({...c,body:v}))} rows={6} ph="Redactar mensaje..." /></div>
            <div style={{ display:'flex', gap:'8px' }}>
              <Btn onClick={send} v="gold">▶ ENVIAR MENSAJE</Btn>
              <Btn onClick={()=>setView('inbox')} v="ghost">✕ CANCELAR</Btn>
            </div>
          </div>
        </Card>
      )}
      {view==='msg'&&sel&&(
        <Card style={{ border:`1px solid ${C.bd2}` }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'12px' }}>
            <div>
              <div style={{ color:C.wh, fontWeight:'bold', fontSize:'14px' }}>{sel.subj}</div>
              <div style={{ color:C.tx3, fontSize:'10px', marginTop:'4px' }}>De: {users.find(u=>u.id===sel.fr)?.rank} — {users.find(u=>u.id===sel.fr)?.name}</div>
              <div style={{ color:C.tx3, fontSize:'10px' }}>Para: {sel.to==='all'?'TODOS':users.find(u=>u.id===sel.to)?.rank} | {fmT(sel.ts)}</div>
            </div>
            <div style={{ display:'flex', gap:'6px', flexShrink:0 }}>
              <Btn onClick={()=>{ setCmp({ to:sel.fr===user.id?'all':sel.fr, subj:`RE: ${sel.subj}`, body:'', pr:'normal' }); setView('compose'); }} sm v="ghost">↩ RESPONDER</Btn>
              {(sel.fr===user.id||user.role==='coordinator')&&<Btn onClick={()=>del(sel.id)} sm v="danger">✕</Btn>}
              <Btn onClick={()=>setView('inbox')} sm v="ghost">◄ VOLVER</Btn>
            </div>
          </div>
          {sel.pr!=='normal'&&<div style={{ marginBottom:'10px' }}><Bdg color={getPri(sel.pr).c}>{getPri(sel.pr).l}</Bdg></div>}
          <div style={{ borderTop:`1px solid ${C.bd1}`, paddingTop:'12px', color:C.wh, fontSize:'12px', lineHeight:'1.7', whiteSpace:'pre-wrap' }}>{sel.body}</div>
        </Card>
      )}
      {view==='inbox'&&(
        <div>
          <div style={{ color:C.tx3, fontSize:'10px', letterSpacing:'2px', marginBottom:'8px' }}>
            BANDEJA — {inbox.filter(unread).length} NO LEÍDO(S) | {inbox.length} TOTAL
          </div>
          {inbox.map(m=>{
            const sndr=users.find(u=>u.id===m.fr), ur=unread(m), pri=getPri(m.pr), own=m.fr===user.id;
            return (
              <div key={m.id} onClick={()=>open(m)} style={{ background:ur?'#0e1c0e':C.bg2, border:`1px solid ${ur?C.bd2:C.bd1}`,
                padding:'9px 14px', cursor:'pointer', display:'flex', alignItems:'center', gap:'10px', marginBottom:'4px' }}>
                <div style={{ width:'6px', height:'6px', borderRadius:'50%', background:ur?C.g3:C.tx3, flexShrink:0 }} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ color:ur?C.wh:C.tx, fontWeight:ur?'bold':'normal', fontSize:'12px' }}>{own?'→ ':''}{m.subj}</span>
                    <span style={{ color:C.tx3, fontSize:'10px', flexShrink:0, marginLeft:'8px' }}>{fmT(m.ts)}</span>
                  </div>
                  <div style={{ color:C.tx3, fontSize:'10px', marginTop:'2px' }}>
                    {own?`Para: ${m.to==='all'?'TODOS':users.find(u=>u.id===m.to)?.rank}`:`De: ${sndr?.rank} — ${sndr?.name}`}
                    {m.pr!=='normal'&&<span style={{ color:pri.c, marginLeft:'8px' }}>{pri.l}</span>}
                  </div>
                </div>
              </div>
            );
          })}
          {inbox.length===0&&<div style={{ color:C.tx3, textAlign:'center', padding:'40px', border:`1px dashed ${C.bd1}` }}>— BANDEJA VACÍA —</div>}
        </div>
      )}
    </div>
  );
}

/* ── GESTIÓN (solo coordinador) ───────────────────────────── */
function Management({ data, user, users, upd }) {
  const { em, co, ev, ms } = data;

  // ── EDITOR DE USUARIOS ──
  const [editing, setEditing] = useState(false);
  const [editBuf, setEditBuf] = useState([]);
  const [saved, setSaved] = useState(false);

  const openEditor = () => {
    setEditBuf(users.map(u => ({ ...u }))); // copia editable
    setEditing(true);
    setSaved(false);
  };
  const changeField = (idx, field, val) => {
    setEditBuf(buf => buf.map((u, i) => i === idx ? { ...u, [field]: val } : u));
  };
  const saveUsers = () => {
    if (editBuf.some(u => !u.name.trim() || !u.rank.trim())) return;
    upd('us', editBuf);
    setSaved(true);
    setTimeout(() => { setEditing(false); setSaved(false); }, 1200);
  };
  const resetUsers = () => {
    if (!confirm('¿Restaurar nombres de usuarios a los valores por defecto?')) return;
    upd('us', DEFAULT_USERS);
    setEditing(false);
  };

  // ── ESTADÍSTICAS ──
  const evStats = users.filter(u=>u.role==='evaluator').map(u=>{
    const m=em.filter(e=>e.ev===u.id);
    return { ...u, t:m.length, p:m.filter(e=>e.st==='pending').length, i:m.filter(e=>e.st==='in_progress').length, c:m.filter(e=>e.st==='completed').length };
  });

  const exportReport = () => {
    const lines=['=== REPORTE TAC-EVAL ===',`Generado: ${new Date().toLocaleString('es-AR')}`,''];
    lines.push('--- EMPRESAS ---');
    co.forEach(c=>lines.push(`[${c.active?'ACTIVA':'INACTIVA'}] ${c.name} | ${c.sector} | ${c.contact} | ${c.phone}`));
    lines.push('','--- PERSONAL ---');
    em.forEach(e=>{ const c=co.find(x=>x.id===e.cid), v=users.find(u=>u.id===e.ev); lines.push(`${ST[e.st].label} | ${e.name} | ${e.pos} | ${c?.name} | ${v?.rank||'Sin asignar'}${e.evd?' | Eval: '+fmD(e.evd):''}`); });
    lines.push('','--- EVALUADORES ---');
    evStats.forEach(s=>lines.push(`${s.rank} (${s.name}): ${s.t} total | ${s.p} pendientes | ${s.i} en curso | ${s.c} completados`));
    const a=Object.assign(document.createElement('a'),{ href:URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'})), download:'taceval-reporte.txt' });
    a.click(); URL.revokeObjectURL(a.href);
  };

  const resetData = () => {
    if (!confirm('⚠ ¿CONFIRMAR RESET COMPLETO? Se restaurarán todos los datos iniciales.')) return;
    upd('co',SEED_CO); upd('em',SEED_EM); upd('ev',SEED_EV); upd('ms',SEED_MS); upd('us',DEFAULT_USERS);
  };

  return (
    <div>
      <SecTitle>PANEL DE GESTIÓN — COORDINACIÓN GENERAL</SecTitle>

      {/* ── EDITOR DE USUARIOS ── */}
      <Card style={{ border:`1px solid ${C.gd}`, marginBottom:'16px' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: editing ? '16px' : '0' }}>
          <div style={{ color:C.gd2, fontWeight:'bold', fontSize:'12px', letterSpacing:'2px' }}>
            ◈ GESTIÓN DE USUARIOS DEL SISTEMA
          </div>
          {!editing
            ? <Btn onClick={openEditor} v="gold" sm>✎ EDITAR USUARIOS</Btn>
            : <div style={{ display:'flex', gap:'6px' }}>
                <Btn onClick={saveUsers} v="gold" sm>{saved ? '✓ GUARDADO' : '✓ GUARDAR CAMBIOS'}</Btn>
                <Btn onClick={resetUsers} v="ghost" sm>↺ RESTAURAR</Btn>
                <Btn onClick={()=>setEditing(false)} v="danger" sm>✕ CANCELAR</Btn>
              </div>
          }
        </div>

        {editing && (
          <div>
            <div style={{ color:C.tx3, fontSize:'10px', letterSpacing:'1px', marginBottom:'12px' }}>
              ⓘ Editá el nombre y cargo de cada usuario. Los cambios se reflejan en tiempo real para todos los perfiles.
            </div>

            {/* Cabecera columnas */}
            <div style={{ display:'grid', gridTemplateColumns:'34px 1fr 1fr', gap:'8px', marginBottom:'6px', paddingLeft:'2px' }}>
              <div />
              <Lbl>NOMBRE COMPLETO</Lbl>
              <Lbl>RANGO / CARGO</Lbl>
            </div>

            {editBuf.map((u, i) => {
              const isC = u.role === 'coordinator';
              return (
                <div key={u.id} style={{ display:'grid', gridTemplateColumns:'34px 1fr 1fr', gap:'8px', alignItems:'center', marginBottom:'8px' }}>
                  {/* Badge identificador */}
                  <div style={{ width:'30px', height:'30px', background:isC?C.g1:C.bg1, border:`1px solid ${isC?C.gd:C.g2}`,
                    display:'flex', alignItems:'center', justifyContent:'center', color:isC?C.gd2:C.g3, fontWeight:'bold', fontSize: isC?'15px':'12px' }}>
                    {isC ? '★' : u.id.replace('eval','')}
                  </div>
                  {/* Campo nombre */}
                  <Inp
                    val={u.name}
                    on={v => changeField(i, 'name', v)}
                    ph="Apellido, Nombre"
                    style={{ borderColor: u.name.trim() ? C.bd1 : C.r2 }}
                  />
                  {/* Campo rango */}
                  <Inp
                    val={u.rank}
                    on={v => changeField(i, 'rank', v)}
                    ph="Rango / Cargo"
                    style={{ borderColor: u.rank.trim() ? C.bd1 : C.r2 }}
                  />
                </div>
              );
            })}

            {saved && (
              <div style={{ color:C.g3, fontSize:'11px', letterSpacing:'2px', marginTop:'8px', textAlign:'center' }}>
                ✓ CAMBIOS GUARDADOS CORRECTAMENTE
              </div>
            )}
          </div>
        )}

        {/* Vista compacta cuando no se edita */}
        {!editing && (
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px', marginTop:'12px' }}>
            {users.map(u => {
              const isC=u.role==='coordinator';
              return (
                <div key={u.id} style={{ display:'flex', alignItems:'center', gap:'8px', padding:'7px 10px', background:C.bg3, border:`1px solid ${C.bd1}` }}>
                  <div style={{ width:'24px', height:'24px', background:isC?C.g1:C.bg1, border:`1px solid ${isC?C.gd:C.g2}`,
                    display:'flex', alignItems:'center', justifyContent:'center', color:isC?C.gd2:C.g3, fontWeight:'bold', fontSize:isC?'12px':'10px', flexShrink:0 }}>
                    {isC?'★':u.id.replace('eval','')}
                  </div>
                  <div>
                    <div style={{ color:C.wh, fontSize:'11px', fontWeight:'bold' }}>{u.name}</div>
                    <div style={{ color:isC?C.gd:C.tx2, fontSize:'10px' }}>{u.rank}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* ── CARGA POR EVALUADOR ── */}
      <div style={{ color:C.tx3, fontSize:'10px', letterSpacing:'2px', marginBottom:'10px' }}>CARGA DE TRABAJO POR EVALUADOR</div>
      <div style={{ display:'flex', flexDirection:'column', gap:'8px', marginBottom:'16px' }}>
        {evStats.map(s=>(
          <div key={s.id} style={{ background:C.bg2, border:`1px solid ${C.bd1}`, padding:'12px', display:'flex', alignItems:'center', gap:'14px' }}>
            <div style={{ width:'30px', height:'30px', background:C.g1, border:`1px solid ${C.g2}`, display:'flex', alignItems:'center', justifyContent:'center', color:C.g3, fontWeight:'bold', fontSize:'12px', flexShrink:0 }}>
              {s.id.replace('eval','')}
            </div>
            <div style={{ flex:1 }}>
              <div style={{ color:C.wh, fontWeight:'bold', fontSize:'12px' }}>{s.name}</div>
              <div style={{ color:C.tx2, fontSize:'10px' }}>{s.rank}</div>
            </div>
            <div style={{ display:'flex', gap:'16px' }}>
              {[{v:s.p,c:C.o2,l:'PEND.'},{v:s.i,c:C.gd2,l:'EN EV.'},{v:s.c,c:C.g3,l:'COMP.'},{v:s.t,c:C.wh,l:'TOTAL'}].map(({v,c,l})=>(
                <div key={l} style={{ textAlign:'center' }}>
                  <div style={{ color:c, fontWeight:'bold', fontSize:'20px' }}>{v}</div>
                  <div style={{ color:C.tx3, fontSize:'9px', letterSpacing:'1px' }}>{l}</div>
                </div>
              ))}
            </div>
            <div style={{ width:'120px', flexShrink:0 }}>
              <div style={{ background:C.bd1, height:'8px', overflow:'hidden' }}>
                <div style={{ height:'100%', width:`${s.t>0?(s.c/s.t*100):0}%`, background:C.g3 }} />
              </div>
              <div style={{ color:C.tx3, fontSize:'9px', marginTop:'2px', textAlign:'center' }}>{s.t>0?Math.round(s.c/s.t*100):0}% completado</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'10px', marginBottom:'16px' }}>
        <Stat label="TOTAL PERSONAL"    val={em.length}                    sub="Todos los estados"     color={C.g3}  />
        <Stat label="EMPRESAS ACTIVAS"  val={co.filter(c=>c.active).length} sub={`de ${co.length} total`} color={C.kh}  />
        <Stat label="EVENTOS EN AGENDA" val={ev.length}                    sub="Total programados"      color={C.gd}  />
        <Stat label="MENSAJES"          val={ms.length}                    sub="En el sistema"          color={C.tx2} />
      </div>

      <Card>
        <div style={{ color:C.gd, fontWeight:'bold', fontSize:'12px', letterSpacing:'2px', marginBottom:'12px' }}>ACCIONES ADMINISTRATIVAS</div>
        <div style={{ display:'flex', gap:'10px', flexWrap:'wrap' }}>
          <Btn onClick={exportReport} v="gold">⬇ EXPORTAR REPORTE TXT</Btn>
          <Btn onClick={resetData} v="danger">⚠ RESTAURAR DATOS INICIALES</Btn>
        </div>
        <div style={{ color:C.tx3, fontSize:'10px', marginTop:'12px', borderTop:`1px solid ${C.bd1}`, paddingTop:'10px' }}>
          ⓘ Los datos son compartidos en tiempo real entre todos los usuarios. Sincronización automática cada 5 segundos.
        </div>
      </Card>
    </div>
  );
}

/* ── APP PRINCIPAL ────────────────────────────────────────── */
export default function TacEvalApp() {
  const [user,setUser]=useState(null);
  const [tab,setTab]=useState('dashboard');
  const [data,setData]=useState({ co:SEED_CO, em:SEED_EM, ev:SEED_EV, ms:SEED_MS, us:DEFAULT_USERS });
  const [loading,setLoading]=useState(true);
  const [lastSync,setLastSync]=useState(null);
  

  

  // --- NUEVA LÓGICA DE ACTUALIZACIÓN CON FIREBASE ---
  const upd = useCallback(async (key, val) => {
    // 1. Clonamos el estado actual y modificamos la sección correspondiente
    const newData = { ...data, [key]: val };
    
    // 2. Actualizamos la pantalla de forma local inmediatamente
    setData(newData);
    
    // 3. Enviamos el estado completo a Firebase para que impacte en el resto de las PCs
    await store.set(newData);
  }, [data]);

  useEffect(() => {
    // Nos suscribimos a los cambios de la base de datos en tiempo real
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        // Si hay datos nuevos en la nube de cualquier PC, los cargamos en pantalla
        setData(snapshot.data());
        setLastSync(new Date());
        setLoading(false);
      } else {
        // Si la base de datos está totalmente vacía (la primera vez), subimos las semillas iniciales
        const initialData = { co: SEED_CO, em: SEED_EM, ev: SEED_EV, ms: SEED_MS, us: DEFAULT_USERS };
        store.set(initialData);
      }
    });

    // Al cerrar o recargar la app se limpia la conexión
    return () => unsubscribe();
  }, []);
  // --------------------------------------------------

  const users = data.us || DEFAULT_USERS;
  const unread=data.ms.filter(m=>(m.to==='all'||m.to===user?.id)&&!m.rd?.includes(user?.id)).length;

  if(loading) return <LoadScreen />;
  if(!user)   return <LoginScreen onLogin={u=>{ setUser(u); setTab('dashboard'); }} users={users} />;

  return (
    <div style={{ background:C.bg0, minHeight:'100vh', color:C.tx, fontFamily:F, fontSize:'13px', display:'flex', flexDirection:'column',
      backgroundImage:`repeating-linear-gradient(0deg,transparent,transparent 40px,rgba(42,90,42,0.015) 40px,rgba(42,90,42,0.015) 41px),repeating-linear-gradient(90deg,transparent,transparent 40px,rgba(42,90,42,0.015) 40px,rgba(42,90,42,0.015) 41px)` }}>
      <AppHeader user={user} users={users} onLogout={()=>setUser(null)} lastSync={lastSync} unread={unread} />
      <div style={{ display:'flex', flex:1, overflow:'hidden', minHeight:0 }}>
        <AppSidebar tab={tab} setTab={setTab} user={user} unread={unread} />
        <main style={{ flex:1, overflow:'auto', padding:'16px' }}>
          {tab==='dashboard' && <Dashboard    data={data} user={user} users={users} setTab={setTab} />}
          {tab==='companies' && <Companies    data={data} user={user}               upd={upd} />}
          {tab==='personnel' && <Personnel    data={data} user={user} users={users} upd={upd} />}
          {tab==='calendar'  && <CalendarView data={data} user={user} users={users} upd={upd} />}
          {tab==='messages'  && <Messages     data={data} user={user} users={users} upd={upd} />}
          {tab==='manage' && user.role==='coordinator' && <Management data={data} user={user} users={users} upd={upd} />}
        </main>
      </div>
    </div>
  );
}
