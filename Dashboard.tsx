import React, {useState} from 'react'
import type {Day, Word} from './model'
import './dashboard.css'

type Props = {
  days:Day[], words:Word[], activity:{date:string,day:string}[],
  stats:boolean, go:(tab:number, initial?:string)=>void
}
const stamp = (date:Date) => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')

export default function Dashboard({days,words,activity,stats,go}:Props) {
  const now=new Date()
  const [offset,changeMonth]=useState(0)
  const month=new Date(now.getFullYear(),now.getMonth()+offset,1,12)
  const y=month.getFullYear(), m=month.getMonth()
  const active=new Set(activity.map(a=>a.date))
  const cursor=new Date(now)
  cursor.setHours(12,0,0,0)
  if(!active.has(stamp(cursor))) cursor.setDate(cursor.getDate()-1)
  let streak=0
  while(active.has(stamp(cursor))){
    streak++
    cursor.setDate(cursor.getDate()-1)
  }
  const totals=new Map(days.map(d=>[d.id,{...d,n:0,k:0}]))
  for(const w of words){
    const d=totals.get(w.day)
    if(d){ d.n++; if(w.known) d.k++ }
  }
  const recent=[...activity].reverse().find(a=>totals.has(a.day))
  const rows=Array.from(totals.values())
  const last=(recent&&totals.get(recent.day))||rows.find(d=>d.n>0)||rows[0]
  const top=words.filter(w=>w.errors>0).sort((a,b)=>b.errors-a.errors).slice(0,10)
  const progress=(d:typeof rows[number])=><button className="ds-row" key={d.id} onClick={()=>go(1,d.id)}>
    <span><strong>{d.name}</strong><small>{d.k} / {d.n}개</small></span>
    <progress max={d.n||1} value={d.k} aria-label={d.name+' 암기 진행률'}/>
  </button>
  return <div className="ds">
    <header><h1>{stats?'학습 통계':'VocaDay'}</h1><span>{now.getMonth()+1}월 {now.getDate()}일 {'일월화수목금토'[now.getDay()]}요일</span></header>
    <section className="ds-hero">
      <div>연속 학습</div><strong>{streak}일</strong>
      <p>{active.has(stamp(now))?'오늘도 공부했어요.':streak?'오늘도 기록을 이어가세요.':'첫 학습을 시작해 보세요.'}</p>
      <svg viewBox="0 0 140 130" aria-hidden="true">
        <circle cx="77" cy="65" r="57" fill="#fff" opacity=".11"/>
        <g transform="rotate(-12 75 65)">
          <rect x="37" y="20" width="79" height="97" rx="11" fill="#144fc0"/>
          <rect x="42" y="94" width="71" height="18" rx="8" fill="#b6d8ff"/>
          <rect x="37" y="14" width="77" height="90" rx="10" fill="#f7fbff"/>
          <path d="M51 15v88" stroke="#cadfff" strokeWidth="3"/>
          <path d="M91 14h13v23l-6.5-5-6.5 5z" fill="#ffca59"/>
          <path d="m68 77 12-32h4l12 32m-23-11h18" fill="none" stroke="#2476f6" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
        </g>
        <path fill="#ffe68a" d="m20 29 4 10 10 4-10 4-4 10-4-10-10-4 10-4zM121 79l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/>
      </svg>
    </section>
    {!stats&&<>
      <section><h2>{recent?'최근 학습':'단어 학습'}</h2>
        {last?progress(last):<p>DAY를 만들고 책의 단어를 등록해 보세요.</p>}
        <div className="ds-pair"><button onClick={()=>go(1,last?.id)}>{last?.n?'단어 암기':last?'단어 등록':'DAY 만들기'}</button>
          <button onClick={()=>go(2,last?.id)}>퀴즈 풀기</button></div>
      </section>
      <div className="ds-pair ds-count">
        <button onClick={()=>go(3,'star')}><span>즐겨찾기</span><b>{words.filter(w=>w.star).length}개</b></button>
        <button onClick={()=>go(3,'wrong')}><span>오답노트</span><b>{words.filter(w=>w.wrong).length}개</b></button>
      </div>
    </>}
    <section><div className="ds-month"><h2>학습 캘린더</h2>
      <button aria-label="이전 달" onClick={()=>changeMonth(offset-1)}>‹</button>
      <b>{y}. {m+1}</b>
      <button aria-label="다음 달" disabled={offset>=0} onClick={()=>changeMonth(offset+1)}>›</button></div>
      <div className="ds-grid">
        {Array.from('일월화수목금토',day=><small key={day}>{day}</small>)}
        {Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>{
          const date=stamp(new Date(y,m,i+1,12)), done=active.has(date)
          return <span key={date} style={i===0?{gridColumnStart:month.getDay()+1}:undefined}
            aria-label={date+(done?' 학습함':'')} aria-current={date===stamp(now)?'date':undefined}
            className={done?'ds-done':''}>{i+1}</span>
        })}
      </div>
    </section>
    {stats&&<>
      <section><h2>DAY별 암기 진행률</h2>{rows.length?rows.map(progress):<p>등록한 DAY가 없어요.</p>}</section>
      <section><h2>자주 틀리는 단어 TOP 10</h2>
        {top.length?top.map((w,i)=><div className="ds-rank" key={w.id}><b>{i+1}</b><strong>{w.en}</strong><small>{w.errors}회</small></div>):<p>아직 틀린 단어가 없어요.</p>}
      </section>
    </>}
  </div>
}
