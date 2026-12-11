// Add only texts explicitly approved by the administration.
export const APPROVED_DAILY_MESSAGES: readonly string[] = [];
function hash(text:string){let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return h>>>0;}
export function dailyMessage(userId:string,day:string,messages:readonly string[]=APPROVED_DAILY_MESSAGES):string|null {
 if(!messages.length)return null;
 // A stable selection per account and calendar day; refreshes do not reshuffle it.
 return messages[hash(userId+":"+day)%messages.length]??null;
}
export function localMessageDay(now=new Date()){
 return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Riyadh",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
}
