import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import Book from './Book'
import Quiz from './Quiz'
import Dashboard from './Dashboard'
import type {Day,Word,Props} from './model'
const root=createRoot(document.getElementById('root')!)
const stores=['words','days','activity']
const open=indexedDB.open('VocaDay',10)
open.onupgradeneeded=()=>stores.forEach(name=>open.result.createObjectStore(name,{keyPath:name==='activity'?'date':'id'}))
open.onerror=()=>root.render('기기 저장 공간에 접근할 수 없어요.')
type Data={days:Day[],words:Word[],activity:{date:string,day:string}[]}
function read(){
 const tx=open.result.transaction(stores)
 const [words,days,activity]=stores.map(s=>tx.objectStore(s).getAll())
 tx.oncomplete=()=>root.render(<App data={{words:words.result,days:days.result.sort((a,b)=>a.name.localeCompare(b.name,'ko',{numeric:true})),activity:activity.result}}/>)
 tx.onabort=()=>root.render('단어장을 불러올 수 없어요.')
}
open.onsuccess=read
function write(change:(tx:IDBTransaction)=>void){
 const tx=open.result.transaction(stores,'readwrite')
 tx.oncomplete=read
 tx.onabort=()=>alert('저장하지 못했어요. 저장 공간을 확인하세요.')
 change(tx)
}
const labels=['홈','단어장','퀴즈','보관함','통계']
const paths=['M3 10L12 3L21 10V21H15V14H9V21H3Z','M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20','M5 3H19V21H5ZM8 12L11 15L16 9','M5 3H19V21L12 16L5 21Z','M5 20V12M12 20V4M19 20V9']
function App({data}:{data:Data}){
 const [[tab,initial],set]=useState<[number,string]>([0,''])
 const go=(i:number,id='')=>{set([i,id]);window.scrollTo(0,0)}
 const p:Props={...data,initial,save:(w,study)=>write(t=>{
 t.objectStore('words').put(w)
 if(study)t.objectStore('activity').put({date:new Date().toLocaleDateString('sv-SE'),day:w.day})
 }),remove:id=>write(t=>t.objectStore('words').delete(id)),saveDay:d=>write(t=>t.objectStore('days').put(d)),deleteDay:id=>write(t=>{
 t.objectStore('days').delete(id)
 data.words.filter(w=>w.day===id).forEach(w=>t.objectStore('words').delete(w.id))
 })}
 return <><main key={tab} className="mx-auto max-w-xl">{tab===2?<Quiz {...p}/>:tab===1||tab===3?<Book {...p} vault={tab===3}/>:<Dashboard {...data} stats={tab===4} go={go}/>}</main>
 <nav className="tabs">{labels.map((l,i)=><button key={l} aria-current={tab===i?'page':undefined} onClick={()=>go(i)}><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d={paths[i]}/></svg>{l}</button>)}</nav></>
}
