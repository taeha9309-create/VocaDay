import React, {useRef,useState} from 'react'
import {uid,type Props,type Word} from './model'
import './book.css'

const clean=(s:string)=>s.trim().replace(/\s+/g,' ')
const token=(s:string)=>s.replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g,'').toLowerCase()
const lookup=(s:string)=>'https://en.dict.naver.com/#/search?query='+encodeURIComponent(s)
export function suggest(en:string,ex:string){
  const base=clean(en).toLowerCase()
  if(!base)return -1
  const tokens=clean(ex).split(' ').map(token)
  if(tokens.includes(base))return tokens.indexOf(base)
  const stem=base.replace(/e$/,'')
  const forms=[base+'s',base+'es',stem+'ed',stem+'ing',base+'ed',base+'ing',
    base.replace(/y$/,'ies'),base.replace(/y$/,'ied'),base+base.slice(-1)+'ed',base+base.slice(-1)+'ing']
  return tokens.findIndex(t=>forms.includes(t))
}
function empty(day:string):Word{
  return {id:'',day,en:'',ko:[],ex:'',tr:'',blank:-1,star:false,known:false,wrong:false,errors:0}
}
export default function Book({days,words,save,remove,saveDay,deleteDay,initial,vault}:Props & {vault?:boolean}){
  const [day,setDay]=useState(vault?(initial==='wrong'?'wrong':'star'):initial)
  const [edit,setEdit]=useState<Word|null>(null)
  const first=useRef<HTMLInputElement>(null)
  const [meaning,setMeaning]=useState('')
  const [notice,setNotice]=useState('')
  const [q,search]=useState('')
  const [hide,setHide]=useState('')
  const [revealed,reveal]=useState<string[]>([])
  const [unlearned,filter]=useState(false)
  const [order,sort]=useState<string[]>([])
  const [open,expand]=useState('')
  const current=days.find(d=>d.id===day)
  function select(id:string){
    setDay(id); search('');filter(false);sort([]);expand('');reveal([]);setHide('')
  }
  function start(w:Word){
    setEdit(w);setMeaning(w.ko.join(', '));setNotice('');window.scrollTo(0,0)
  }
  function rename(id='',name=''){
    const answer=clean(prompt(id?'DAY 이름 변경':'새 DAY 이름',name||'DAY '+String(days.length+1).padStart(2,'0'))||'')
    if(!answer)return
    if(days.some(d=>d.id!==id&&d.name.toLowerCase()===answer.toLowerCase()))return alert('이미 같은 이름이 있어요.')
    saveDay({id:id||uid(),name:answer})
  }
  if(edit){
    const w=edit
    function commit(more:boolean){
      const en=clean(w.en).toLowerCase(),ko=[...new Set(meaning.split(/[,;\n]/).map(clean).filter(Boolean))]
      if(!en||!ko.length||!w.day)return alert('DAY, 영어 단어, 한글 뜻을 입력해 주세요.')
      const dupe=words.find(b=>b.id!==w.id&&b.en.toLowerCase()===en)
      if(dupe&&!confirm((days.find(d=>d.id===dupe.day)?.name||'단어장')+'에 이미 있는 단어예요. 그래도 저장할까요?'))return
      save({...w,id:w.id||uid(),en,ko,ex:clean(w.ex),tr:clean(w.tr)})
      if(more){start(empty(w.day));setNotice(en+' 저장 완료');first.current?.focus()}
      else{setEdit(null);if(!vault)select(w.day)}
    }
    return <div className="vdBook">
      <div className="bar"><button onClick={()=>setEdit(null)}>취소</button><h2>{w.id?'단어 수정':'단어 추가'}</h2><button className="blue" onClick={()=>commit(false)}>저장</button></div>
      {notice&&<p role="status">{notice}</p>}
      <label>DAY<select value={w.day} onChange={e=>setEdit({...w,day:e.target.value})}>{days.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
      <label>영어 단어<input ref={first} autoCapitalize="none" autoCorrect="off" placeholder="submit" value={w.en} onChange={e=>setEdit({...w,en:e.target.value,blank:suggest(e.target.value,w.ex)})}/></label>
      <label>한글 뜻 · 쉼표로 구분<input value={meaning} placeholder="제출하다, 내다" onChange={e=>setMeaning(e.target.value)}/></label>
      <label>영어 예문 (선택)<textarea value={w.ex} placeholder="Please submit the report." onChange={e=>setEdit({...w,ex:e.target.value,blank:suggest(w.en,e.target.value)})}/></label>
      {clean(w.ex)&&<><p>빈칸으로 쓸 단어를 선택하세요.</p><div className="tools">{clean(w.ex).split(' ').map((s,i)=><button key={i} aria-pressed={w.blank===i} onClick={()=>setEdit({...w,blank:i})}>{s}</button>)}</div></>}
      <label>예문 해석 (선택)<textarea value={w.tr} onChange={e=>setEdit({...w,tr:e.target.value})}/></label>
      {!w.id?<button className="blue wide" onClick={()=>commit(true)}>저장 후 계속 입력</button>:<button className="danger wide" onClick={()=>{if(confirm(w.en+' 단어와 학습 기록을 삭제할까요?')){remove(w.id);setEdit(null)}}}>단어 삭제</button>}
    </div>
  }
  const matches=(w:Word)=>[w.en,...w.ko].some(s=>s.toLowerCase().includes(clean(q).toLowerCase()))
  if(!vault&&!current&&!q)return <div className="vdBook">
    <div className="bar"><h2>단어장</h2><button className="blue" onClick={()=>rename()}>＋ DAY 추가</button></div>
    {days.length?<input type="search" placeholder="전체 단어와 뜻 검색" value={q} onChange={e=>search(e.target.value)}/>:<p>첫 DAY를 만들고 단어를 등록해 보세요.</p>}
    {days.map(d=>{
      const list=words.filter(w=>w.day===d.id),n=list.filter(w=>w.known).length
      return <button className="day" key={d.id} onClick={()=>select(d.id)}><strong>{d.name}</strong><span>{n} / {list.length}  〉</span><progress max={list.length||1} value={n}/></button>
    })}
  </div>
  const base=words.filter(w=>vault?(day==='wrong'?w.wrong:w.star):(!current||w.day===day))
  const list=base.filter(w=>matches(w)&&(!unlearned||!w.known))
  if(order.length){
    const rank=new Map(order.map((id,i)=>[id,i]))
    list.sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity))
  }
  function shuffle(){
    const ids=base.map(w=>w.id)
    for(let i=ids.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[ids[i],ids[j]]=[ids[j],ids[i]]
    }
    sort(ids);reveal([]);expand('')
  }
  return <div className="vdBook">
    {vault?<div className="bar"><h2>보관함</h2><button aria-pressed={day==='star'} onClick={()=>select('star')}>즐겨찾기</button><button aria-pressed={day==='wrong'} onClick={()=>select('wrong')}>오답노트</button></div>:<>
      <div className="bar"><button onClick={()=>select('')}>‹ 목록</button><h2>{current?.name||'전체 검색'}</h2>{current&&<button className="blue" onClick={()=>start(empty(day))}>＋ 단어</button>}</div>
      {current&&<div className="tools"><button onClick={()=>rename(day,current.name)}>이름 변경</button><button className="danger" onClick={()=>{if(confirm(current.name+'과 단어 '+base.length+'개를 모두 삭제할까요?')){deleteDay(day);select('')}}}>DAY 삭제</button></div>}
    </>}
    <input type="search" autoFocus={!vault&&!current} placeholder="영어 또는 뜻 검색" value={q} onChange={e=>search(e.target.value)}/>
    <div className="tools">
      {['영어','한글','전체'].map(m=><button key={m} aria-pressed={hide===m} onClick={()=>{setHide(hide===m?'':m);reveal([]);expand('')}}>{m==='전체'&&hide==='전체'?'전체 공개':m+' 가리기'}</button>)}
      <button onClick={shuffle}>섞기</button><button aria-pressed={unlearned} onClick={()=>filter(!unlearned)}>미암기만</button>
      {hide&&<button onClick={()=>{setHide('');reveal([])}}>모두 보기</button>}
    </div>
    <p>{list.length}개 {hide?'· 단어를 누르면 공개돼요':''}</p>
    {!list.length&&<p>표시할 단어가 없어요.</p>}
    {list.map(w=>{
      const hidden=hide&&!revealed.includes(w.id)
      const done=()=>save({...w,known:true,wrong:false},true)
      return <article key={w.id}>
        <div className="row">
          <button aria-label={w.known?'암기 취소':'암기 완료'} aria-pressed={w.known} onClick={()=>w.known?save({...w,known:false},true):done()}>{w.known?'✓':'○'}</button>
          <button className="pair" onClick={()=>hidden?reveal([...revealed,w.id]):expand(open===w.id?'':w.id)}><strong>{hidden&&hide!=='한글'?'••••':w.en}</strong><span>{hidden&&hide!=='영어'?'••••':w.ko.join(', ')}</span></button>
          <button className="star" aria-label={w.star?'즐겨찾기 해제':'즐겨찾기 추가'} onClick={()=>save({...w,star:!w.star})}>{w.star?'★':'☆'}</button>
        </div>
        {vault&&day==='wrong'&&<button className="complete" onClick={done}>암기 완료</button>}
        {open===w.id&&<section>
          <small>{days.find(d=>d.id===w.day)?.name}</small>
          <div>{w.ex.split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/).map((s,i)=>i%2?<a key={i} href={lookup(s)} target="_blank" rel="noreferrer">{s}</a>:s)}</div>
          <p>{w.tr}</p><div className="bar"><a href={lookup(w.en)} target="_blank" rel="noreferrer">네이버 영어사전 ↗</a><button onClick={()=>start(w)}>수정</button></div>
        </section>}
      </article>
    })}
  </div>
}
