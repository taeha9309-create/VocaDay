export type Word={id:string,day:string,en:string,ko:string[],ex:string,tr:string,blank:number,star:boolean,known:boolean,wrong:boolean,errors:number}
export type Day={id:string,name:string}
export type Props={words:Word[],days:Day[],save:(w:Word,study?:boolean)=>void,remove:(id:string)=>void,saveDay:(d:Day)=>void,deleteDay:(id:string)=>void,initial:string}
export const uid=()=>crypto.randomUUID()
