export class HttpError extends Error {
  status:number
  constructor(status:number, code:string){super(code);this.status=status}
}
export function fail(status:number,code:string):never{throw new HttpError(status,code)}
export type Reply = {status:number,data?:unknown,valid?:()=>boolean}
export class Limits {
  private windows = new Map<string,number[]>()
  take(key:string,count:number,ms=60000){
    const t=performance.now()
    const times=(this.windows.get(key)??[]).filter(x=>x>t-ms)
    if(times.length>=count)fail(429,'RATE_LIMITED')
    times.push(t)
    this.windows.set(key,times)
  }
}
