import { randomUUID } from 'node:crypto'
import { presets, OwnerView } from '../../packages/contracts/src/index.ts'
export class Browser {
  cookies = new Map<string,string>()
  csrf = ''
  base: string
  constructor(base:string){this.base=base}
  cookie(){return [...this.cookies].map(([k,v])=>k+'='+v).join('; ')}
  async request(path:string,method='GET',body?:unknown,headers:Record<string,string>={}) {
    const res=await fetch(this.base+path,{method,headers:{Origin:this.base,Cookie:this.cookie(),
      'Content-Type':'application/json','X-Dev-Session':'1','X-CSRF-Token':this.csrf,'Idempotency-Key':randomUUID(),...headers},
      body:body===undefined?undefined:JSON.stringify(body)})
    for(const value of res.headers.getSetCookie()){
      const [k,v]=value.split(';')[0].split('=')
      if(v)this.cookies.set(k,v)
      else this.cookies.delete(k)
    }
    const data=res.status===204?{}:await res.json()
    if(data.csrfToken)this.csrf=data.csrfToken
    return {status:res.status,data}
  }
  login(){return this.request('/v1/dev/session','POST',{})}
  async register(displayName:string,index=0){
    await this.login()
    return OwnerView.parse((await this.request('/v1/characters','POST',{displayName,appearance:presets[index]})).data)
  }
}
