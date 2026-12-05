import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {sections} from './slides';
import pageTurnUrl from './page-turn.wav';
import './style.css';

const bound=(n,low,high)=>Math.min(high,Math.max(low,n));
function locationState() {
  const match=window.location.hash.match(/^#\/(\d+)(?:\/(\d+))?$/);
  if(!match)return [0,0];
  const slide=bound(Number(match[1])-1,0,sections.length-1);
  return [slide,bound(Number(match[2]||1)-1,0,sections[slide][1]-1)];
}
function measureStage(){
  const width=window.innerWidth, height=window.innerHeight;
  const portrait=width<height;
  const scale=Math.min(width/(portrait?960:1320),height/835);
  return {width:width/scale, height:height/scale, transform:'scale('+scale+')'};
}
function App(){
  const [[slide,beat],setPosition]=useState(locationState);
  const [layout,setLayout]=useState(measureStage);
  const [menu,setMenu]=useState(false),[choice,setChoice]=useState(0);
  const [sound,setSound]=useState(()=>{try{return localStorage.getItem('pisa-sound')!=='off'}catch{return true}});
  const [status,setStatus]=useState('');
  const stage=useRef(null), options=useRef([]), timer=useRef(null);
  const [name,count,Slide]=sections[slide];
  const notice=message=>{clearTimeout(timer.current);setStatus(message);timer.current=setTimeout(()=>setStatus(''),1100)};
  const pageTurn=useRef(null);
  function stopPageTurn(){
    const recording=pageTurn.current;
    if(recording && !recording.paused)recording.pause();
  }
  function move(i,j,forward=false){
    stopPageTurn();
    if(i===slide && j===beat)return;
    // The newspaper photograph enters on the opening beat of the headline section.
    if(forward && sound && i===14 && j===0){
      const recording=pageTurn.current;
      recording.currentTime=0;
      void recording.play().catch(()=>{});
    }
    history.replaceState(null,'','#/'+(i+1)+'/'+(j+1));
    setPosition([i,j]);
  }
  function next(){if(beat<count-1)move(slide,beat+1,true);else if(slide<sections.length-1)move(slide+1,0,true)}
  function back(){if(beat>0)move(slide,beat-1);else if(slide>0)move(slide-1,sections[slide-1][1]-1)}
  function closeMenu(){setMenu(false);stage.current?.focus({preventScroll:true})}
  function jump(i){move(i,0);closeMenu()}
  useEffect(()=>{
    const resize=()=>setLayout(measureStage()), route=()=>{stopPageTurn();setPosition(locationState())};
    window.addEventListener('resize',resize);window.addEventListener('hashchange',route);
    return ()=>{window.removeEventListener('resize',resize);window.removeEventListener('hashchange',route);clearTimeout(timer.current)};
  },[]);
  useLayoutEffect(()=>{if(menu)options.current[choice]?.focus()},[menu,choice]);
  useEffect(()=>{
    const press=e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      const key=e.key.toLowerCase();
      if(menu){
        if(key==='escape'||key==='g'){e.preventDefault();closeMenu();return}
        if(key==='tab'){
          e.preventDefault();setChoice(v=>(v+(e.shiftKey?-1:1)+sections.length)%sections.length);return;
        }
        const offset={arrowup:-1,arrowdown:1,arrowleft:-8,arrowright:8}[key];
        if(offset){e.preventDefault();const next=bound(choice+offset,0,sections.length-1);setChoice(next)}
        return;
      }
      if(e.target.closest?.('a')&&key==='enter')return;
      if(!['arrowright','arrowdown','pagedown','enter',' ','arrowleft','arrowup','pageup','backspace','g','r','f','m','home','end'].includes(key))return;
      e.preventDefault();if(e.repeat)return;
      if(['arrowright','arrowdown','pagedown','enter',' '].includes(key))next();
      else if(['arrowleft','arrowup','pageup','backspace'].includes(key))back();
      else if(key==='r')move(slide,0);
      else if(key==='g'){stopPageTurn();setChoice(slide);setMenu(true)}
      else if(key==='home')move(0,0);
      else if(key==='end')move(sections.length-1,0);
      else if(key==='m'){stopPageTurn();setSound(!sound);try{localStorage.setItem('pisa-sound',sound?'off':'on')}catch{}notice(sound?'Sound off':'Sound on')}
      else if(key==='f'){const action=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();action?.catch(()=>notice('Use the browser’s fullscreen control'))}
    };
    window.addEventListener('keydown',press);
    return ()=>window.removeEventListener('keydown',press);
  });
  return <div id="shell"><audio ref={pageTurn} src={pageTurnUrl} muted={!sound} preload="auto"/><div ref={stage} className="stage" style={layout} tabIndex="-1" aria-label="PISA research presentation">
    <section key={slide} className="scene" aria-label={name} aria-hidden={menu} inert={menu||undefined} onClick={e=>{if(!e.target.closest('a,button'))next()}}><Slide s={beat}/></section>
    {menu&&<div className="menu" role="dialog" aria-modal="true" aria-labelledby="contents"><div className="menu-header"><h2 id="contents">Contents</h2><button className="close-menu" onClick={()=>closeMenu()}>Close (Esc)</button></div><div className="menu-list">{sections.map(([title],i)=><button key={title} ref={el=>{options.current[i]=el}} onClick={()=>jump(i)} onFocus={()=>setChoice(i)}>{title}</button>)}</div><p className="menu-note">Arrow keys to choose. Enter to jump. R restarts a section. F for fullscreen. M for sound.</p></div>}
    {status&&<div role="status" className="status">{status}</div>}<span aria-live="polite" className="sr">{name}, step {beat+1} of {count}</span>
  </div></div>;
}
createRoot(document.getElementById('root')).render(<App/>);
