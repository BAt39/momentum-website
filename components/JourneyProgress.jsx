'use client';
import {useEffect,useRef} from 'react';
export default function JourneyProgress(){
 const fill=useRef(null);
 useEffect(()=>{
  if (CSS.supports('animation-timeline: scroll()')) return;
  let frame=0,range=1;
  function update(){frame=0;fill.current?.style.setProperty('transform',`scaleX(${Math.max(0,Math.min(1,scrollY/range))})`);}
  function scroll(){if(!frame)frame=requestAnimationFrame(update);}
  function measure(){range=Math.max(1,document.documentElement.scrollHeight-innerHeight);scroll();}
  const resize=new ResizeObserver(measure);resize.observe(document.body);measure();
  addEventListener('scroll',scroll,{passive:true});addEventListener('resize',measure,{passive:true});
  return()=>{cancelAnimationFrame(frame);resize.disconnect();removeEventListener('scroll',scroll);removeEventListener('resize',measure);};
 },[]);
 return <span aria-hidden="true" className="journey-progress"><i ref={fill}/></span>;
}
