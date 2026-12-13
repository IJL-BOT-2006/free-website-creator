import { useLayoutEffect,useRef,useState,type ReactNode } from "react";
export type FocusStat={id:string;label:string;value:string|number;hint?:string;icon?:ReactNode;tone?:string};
export function FocusStats({items}:{items:FocusStat[]}){
 const [active,setActive]=useState(items[0]?.id??"");
 const nodes=useRef(new Map<string,HTMLButtonElement>());
 const previous=useRef(new Map<string,DOMRect>());
 const animations=useRef(new Map<string,Animation>());
 const selected=items.some(i=>i.id===active)?active:items[0]?.id;
 const small=items.filter(i=>i.id!==selected);
 function choose(id:string){
  if(id===selected)return;
  previous.current=new Map(Array.from(nodes.current,([k,el])=>[k,el.getBoundingClientRect()]));
  animations.current.forEach(a=>a.cancel());animations.current.clear();setActive(id);
 }
 useLayoutEffect(()=>{
  if(!previous.current.size)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  for(const [id,el] of nodes.current){
   const old=previous.current.get(id);const next=el.getBoundingClientRect();
   if(!old||!next.width||!next.height||reduced||!el.animate)continue;
   const anim=el.animate([{transform:`translate(${old.left-next.left}px,${old.top-next.top}px) scale(${old.width/next.width},${old.height/next.height})`},{transform:"none"}],{duration:420,easing:"cubic-bezier(.22,.75,.22,1)",fill:"none"});
   animations.current.set(id,anim);
  }
  previous.current.clear();
 },[selected]);
 return <div dir="rtl" className="focus-stats" aria-label="ملخص الإحصائيات">{items.map(item=>{
  const focused=item.id===selected;
  return <button type="button" key={item.id} ref={el=>{if(el)nodes.current.set(item.id,el);else nodes.current.delete(item.id);}} aria-pressed={focused} data-focus-stat={item.id} className={`focus-stat ${focused?"focus-stat-active":""}`} style={{gridColumn:focused?1:2,gridRow:focused?"1 / 4":small.findIndex(i=>i.id===item.id)+1}} onClick={()=>choose(item.id)}>
   {item.icon&&<span className={`focus-stat-icon ${item.tone??"text-primary"}`}>{item.icon}</span>}
   <span className="focus-stat-label">{item.label}</span><strong className={`focus-stat-value ${item.tone??""}`}>{item.value}</strong>{focused&&item.hint&&<span className="focus-stat-hint">{item.hint}</span>}
  </button>
 })}</div>
}
