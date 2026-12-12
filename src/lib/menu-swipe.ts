/** RTL menu gestures; do not capture form input or horizontal scrolling. */
export function menuSwipe(input:{open:boolean;fromEdge:boolean;startX:number;startY:number;endX:number;endY:number}):boolean|null{
 const dx=input.startX-input.endX, dy=Math.abs(input.startY-input.endY);
 if(dy>=55||Math.abs(dx)<48||Math.abs(dx)<dy*1.25)return null;
 if(!input.open&&input.fromEdge&&dx>0)return true;
 if(input.open&&dx<0)return false;
 return null;
}
