import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
const { chromium, webkit, devices } = await import(pathToFileURL(join(process.env.VISUAL_DEPS,"node_modules/playwright/index.mjs")).href);
const results=[];
await mkdir("visual-results",{recursive:true});
const matrix=[
 ["iphone-compact",webkit,{...devices["iPhone SE"]}],
 ["iphone",webkit,{...devices["iPhone 13"]}],
 ["android",chromium,{...devices["Pixel 7"]}],
 ["tablet",webkit,{...devices["iPad Mini"]}],
 ["laptop",chromium,{viewport:{width:1024,height:768}}],
 ["desktop",chromium,{viewport:{width:1440,height:900}}],
 ["wide-desktop",chromium,{viewport:{width:1920,height:1080}}]
];
for(const [name,type,settings] of matrix){
 let browser;
 try{
 browser=await type.launch({headless:true});
 const page=await browser.newPage(settings);
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.addInitScript(()=>{
   class FakeRecognition {
     start(){ queueMicrotask(()=>{if(window.__denyFixtureMic){this.onerror?.({error:'not-allowed'});}else{this.onresult?.({results:[[{transcript:"الحمد لله"}]],resultIndex:0});}this.onend?.();}); }
     stop(){this.onend?.();}
     abort(){this.onend?.();}
   }
   Object.defineProperty(window,"SpeechRecognition",{value:FakeRecognition,configurable:true});
 });
 await page.goto("http://127.0.0.1:4175",{waitUntil:"networkidle"});
 await page.getByRole("heading",{name:"لوحة المقرأة"}).waitFor();
 const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,main:document.querySelector("main").getBoundingClientRect().width,table:document.querySelector('[data-testid="table-scroll"]').getBoundingClientRect().width,tableScroll:document.querySelector('[data-testid="table-scroll"]').scrollWidth}));
 if(layout.scroll>layout.width+2||layout.main>layout.width+2||layout.table>layout.main+2)throw Error("Horizontal page overflow "+JSON.stringify(layout));
 const big=page.locator('[data-focus-stat="one"]');const small=page.locator('[data-focus-stat="two"]');
 const before=await big.boundingBox(),side=await small.boundingBox();if(!before||!side||before.width<=side.width||before.height<=side.height||before.x<=side.x)throw Error("Focus stats RTL layout");
 await small.click();await page.waitForTimeout(500);
 const after=await small.boundingBox(),old=await big.boundingBox();if(!after||!old||after.width<=old.width||after.height<=old.height||after.x<=old.x||await small.getAttribute("aria-pressed")!=="true")throw Error("Focus stats selection");
 await page.getByRole("radio").last().click();if(!(await page.getByTestId("answer").innerText()).includes("الإجابة الثانية"))throw Error("Radio answer failed");
 await page.screenshot({path:"visual-results/"+name+".png",fullPage:true,animations:"disabled"});
 await page.getByRole("combobox").click();await page.getByRole("option",{name:"الحلقة الثانية بعنوان طويل"}).click();
 await page.getByRole("button",{name:"فتح نافذة التسجيل"}).click();
 const dialog=page.getByRole("dialog");await dialog.waitFor();
 const box=await dialog.boundingBox();const vp=page.viewportSize();if(!box||box.x< -1||box.y< -1||box.x+box.width>vp.width+2||box.y+box.height>vp.height+2)throw Error("Dialog exceeds viewport "+JSON.stringify(box));
 await dialog.getByRole("button",{name:"إغلاق النموذج"}).scrollIntoViewIfNeeded();
 await page.screenshot({path:"visual-results/"+name+"-dialog.png",animations:"disabled"});
 await dialog.getByRole("button",{name:"إغلاق النموذج"}).click();
 await page.getByRole("button",{name:"تبديل المظهر"}).click();await page.screenshot({path:"visual-results/"+name+"-dark.png",fullPage:true,animations:"disabled"});
 const reading=page.getByTestId("reading-test");
 await page.evaluate(()=>{window.__denyFixtureMic=true;});
 await reading.getByRole("button",{name:"بدء القراءة بالمايكروفون"}).click();
 await reading.getByText("لم يُسمح بالمايكروفون؛ اسمحي به ثم أعيدي المحاولة",{exact:true}).waitFor();
 await reading.getByRole("button",{name:"إنهاء وإرسال للمراجعة"}).waitFor();
 await page.evaluate(()=>{window.__denyFixtureMic=false;});
 await reading.getByRole("button",{name:"تجاوز الآن"}).click();
 await reading.getByRole("heading",{name:"الحمد لله",exact:true}).waitFor();
 await reading.getByRole("button",{name:"بدء القراءة بالمايكروفون"}).click();
 await reading.getByText("الكلمات مطابقة مبدئيًا؛ المراجعة النهائية للمعلمة",{exact:true}).waitFor();
 await reading.getByRole("button",{name:"التالي",exact:true}).click();
 await reading.getByRole("heading",{name:"بسم الله",exact:true}).waitFor();
 await reading.getByRole("button",{name:"إنهاء وإرسال للمراجعة"}).click();
 if(await page.getByTestId("reading-finished").innerText()!=="تم الإنهاء")throw Error("Reading finish failed");
 if(errors.length)throw Error(errors.join("; "));
 results.push({name,ok:true,layout});
 }catch(e){results.push({name,ok:false,error:String(e)});}finally{await browser?.close();}
}
await writeFile("visual-results/results.json",JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));if(results.some(r=>!r.ok))process.exitCode=1;
