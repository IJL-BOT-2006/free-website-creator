import {describe,it,expect} from "vitest";
import {menuSwipe} from "./menu-swipe";
const base={open:false,fromEdge:true,startX:380,startY:250,endX:280,endY:250};
describe("RTL menu gestures",()=>{
 it("opens right to left at the edge",()=>expect(menuSwipe(base)).toBe(true));
 it("closes left to right when open",()=>expect(menuSwipe({...base,open:true,startX:100,endX:220})).toBe(false));
 it("ignores horizontal gestures away from the edge when closed",()=>expect(menuSwipe({...base,fromEdge:false})).toBeNull());
 it("ignores vertical scrolling",()=>expect(menuSwipe({...base,endY:350})).toBeNull());
 it("ignores diagonal gestures and short touches",()=>{expect(menuSwipe({...base,endX:330,endY:300})).toBeNull();expect(menuSwipe({...base,endX:370})).toBeNull();});
 it("ignores opposite direction",()=>expect(menuSwipe({...base,open:true})).toBeNull());
});