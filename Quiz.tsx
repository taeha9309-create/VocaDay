import React, {useRef,useState} from 'react'
import type {Props,Word} from './model'
import './quiz.css'

const types=['영어 → 한글','한글 → 영어','예문 빈칸','플래시카드']
const ratings=['모름','애매함','알고 있음']
type Question={word:Word,prompt:string,correct:string,choices:string[],answer?:string}
function shuffled<T>(list:T[]){
  const out=list.slice()
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[out[i],out[j]]=[out[j],out[i]]
  }
  return out
}
const meaning=(w:Word)=>w.ko.join(', ')
function question(word:Word,type:number,all:Word[]):Question|null{
  let prompt=type===1?meaning(word):word.en
  let correct=type===0?meaning(word):word.en
  if(type===3)return {word,prompt,correct:ratings[2],choices:ratings}
  if(type===2){
    const tokens=word.ex.trim().split(/\s+/)
    const target=tokens[word.blank]?.match(/[a-z]+(?:['’-][a-z]+)*/i)?.[0]
    if(!target)return null
    correct=target.toLowerCase()
    tokens[word.blank]=tokens[word.blank].replace(target,'______')
    prompt=tokens.join(' ')
  }
  const choices=[correct]
  const used=new Set([correct.toLowerCase(),word.en.toLowerCase(),...word.ko])
  for(const w of shuffled(all)){
    if(used.has(w.en.toLowerCase())||w.ko.some(k=>used.has(k)))continue
    const answer=type===0?meaning(w):w.en
    if(used.has(answer.toLowerCase()))continue
    choices.push(answer)
    used.add(answer.toLowerCase())
    used.add(w.en.toLowerCase())
    if(type===0)w.ko.forEach(k=>used.add(k))
    if(choices.length===4)break
  }
  return choices.length===4?{word,prompt,correct,choices:shuffled(choices)}:null
}

export default function Quiz({words,days,initial,save}:Props){
  const [type,setType]=useState(0),[scope,setScope]=useState(0)
  const [selected,setSelected]=useState<string[]>(initial?[initial]:[])
  const [count,setCount]=useState(20),[exam,setExam]=useState(0)
  const [session,setSession]=useState<Question[]>([]),[index,setIndex]=useState(0)
  const [reveal,setReveal]=useState(false),[missed,setMissed]=useState(false)
  const [alert,setAlert]=useState('')
  const touch=useRef<number[]|null>(null)
  const cards=type===3
  const pool=words.filter(w=>scope===0?selected.includes(w.day):scope===1?w.star:w.wrong)
  const mistakes=session.filter(q=>q.answer!==q.correct)
  function start(source:Word[]){
    const next:Question[]=[]
    for(const w of shuffled(source)){
      const q=question(w,type,words)
      if(q)next.push(q)
      if(next.length===count)break
    }
    if(!next.length){
      setAlert(!source.length?'출제 범위에 단어가 없어요. DAY 또는 다른 범위를 선택해 주세요.':
        '서로 다른 단어와 뜻이 4쌍 이상 필요해요.'+(type===2?' 예문에 빈칸 위치도 지정해 주세요.':''))
      return
    }
    setIndex(0);setSession(next);setMissed(false);setReveal(false);setAlert('')
    window.scrollTo(0,0)
  }
  function advance(){
    setIndex(index+1);setReveal(false);window.scrollTo(0,0)
  }
  const current=session[index]
  function answer(choice:string){
    if(!current||current.answer!==undefined)return
    const w=words.find(item=>item.id===current.word.id)??current.word,ok=choice===current.correct
    save(cards?{...w,known:ok}:
      {...w,errors:w.errors+(ok?0:1),wrong:!ok||w.wrong},true)
    setSession(session.map((q,i)=>i===index?{...q,answer:choice}:q))
    if(exam||cards)advance()
  }
  function options(labels:string[],active:number,pick:(i:number)=>void){
    return <div className="q-options">{labels.map((label,i)=>
      <button key={label} aria-pressed={active===i} onClick={()=>{pick(i);setAlert('')}}>{label}</button>)}</div>
  }
  function detail(w:Word){
    return <div className="q-detail"><strong>{w.en}</strong> · {meaning(w)}
      {w.ex&&<p>{w.ex}</p>}{w.tr&&<small>{w.tr}</small>}</div>
  }
  const reset=()=>{setSession([]);setAlert('');window.scrollTo(0,0)}
  if(!session.length)return <div className="vd-quiz">
    <h2>퀴즈 설정</h2>
    <section><h3>유형</h3>{options(types,type,setType)}
      {!cards&&<><h3>정답 확인</h3>{options(['학습 · 즉시','시험 · 종료 후'],exam,setExam)}</>}
    </section>
    <section><h3>출제 범위</h3>{options(['DAY','즐겨찾기','오답노트'],scope,setScope)}
      {!scope&&<div className="q-days">{days.length?days.map(d=>
        <button key={d.id} aria-pressed={selected.includes(d.id)} onClick={()=>{
          setSelected(selected.includes(d.id)?selected.filter(id=>id!==d.id):[...selected,d.id]);setAlert('')
        }}>{d.name}</button>):'단어장에서 DAY를 먼저 만들어 주세요.'}</div>}
      <h3>문제 수</h3>{options(['20문제','40문제'],count===20?0:1,i=>setCount(i?40:20))}
      <small>선택한 단어 {pool.length}개 중 출제 가능한 만큼 진행해요.</small>
    </section>
    {alert&&<p role="alert">{alert}</p>}
    <button className="q-main" onClick={()=>start(pool)}>퀴즈 시작</button>
  </div>
  if(current){
    const done=current.answer!==undefined
    return <div className="vd-quiz">
      <div className="q-row"><strong>{types[type]} · {index+1} / {session.length}</strong>
        <button onClick={()=>{if(confirm('퀴즈를 종료할까요? 푼 문제의 학습 기록은 남아요.'))reset()}}>종료</button></div>
      <progress value={index+1} max={session.length}/>
      {cards?<><button className="q-card" key={index} onClick={()=>setReveal(true)}
        onTouchStart={e=>{const t=e.touches[0];touch.current=[t.clientX,t.clientY]}}
        onTouchEnd={e=>{
          if(!touch.current)return
          const t=e.changedTouches[0],dx=t.clientX-touch.current[0],dy=t.clientY-touch.current[1]
          touch.current=null
          if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>50)answer(ratings[dx<0?0:2])
          else if(dy< -50)answer(ratings[1])
        }}>
        <b>{current.prompt}</b>{reveal?detail(current.word):<small>눌러서 뜻과 예문 확인</small>}
      </button>
      <div className="q-options">{ratings.map((r,i)=><button key={r} onClick={()=>answer(r)}>{['←','↑','→'][i]} {r}</button>)}</div></>:
      <><section><h2>{current.prompt}</h2></section>
      {current.choices.map((c,i)=><button className={'q-choice '+(done?(c===current.correct?'q-right':c===current.answer?'q-error':''):'')}
        key={c} disabled={done} onClick={()=>answer(c)}>{i+1}　{c}</button>)}
      {done&&<><section><strong>{current.answer===current.correct?'정답이에요':'정답 · '+current.correct}</strong>{detail(current.word)}</section>
        <button className="q-main" onClick={advance}>{index+1===session.length?'결과 보기':'다음 문제'}</button></>}</>}
    </div>
  }
  const hits=session.length-mistakes.length,score=Math.round(100*hits/session.length)
  return <div className="vd-quiz">
    <section style={{textAlign:'center'}}><h2>{cards?'카드 복습 완료':'퀴즈 결과'}</h2>
      <div className="q-ring" style={{background:'conic-gradient(#2476f6 '+score+'%,#e8effa 0)'}}><b>{score}{cards?'%':'점'}</b></div>
      {cards?'알고 있음':'정답'} {hits} / {session.length}</section>
    {!!mistakes.length&&<button className="q-main" onClick={()=>start(mistakes.map(q=>q.word))}>{cards?'미암기 카드 다시 보기':'틀린 문제만 다시 풀기'}</button>}
    <div className="q-options"><button onClick={()=>start(pool)}>같은 범위 재시험</button><button onClick={reset}>설정으로</button></div>
    {alert&&<p role="alert">{alert}</p>}
    {options(['전체',cards?'미암기':'오답'],+missed,i=>setMissed(!!i))}
    {(missed?mistakes:session).map(q=>{
      const w=words.find(v=>v.id===q.word.id)??q.word
      return <section key={w.id}><div className="q-row"><b>{q.prompt}</b><button aria-label="즐겨찾기" aria-pressed={w.star} onClick={()=>save({...w,star:!w.star})}>{w.star?'★':'☆'}</button></div>
        <p>{q.answer===q.correct?'✓':'✕'} {q.answer}{!cards&&q.answer!==q.correct&&' · 정답 '+q.correct}</p>{detail(w)}</section>
    })}
  </div>
}
