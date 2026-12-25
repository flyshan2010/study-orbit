/* ===== MAP3D：真實景 3D 日式萌版地圖（範本 14 定案；P4 SPEC §2） =====
   整包自成一個模組，外面只能用下面這幾個介面；裡面不讀 DATA／APP／localStorage，資料一律由參數傳進來。
   設計正本：ClassOS_v3.5_藍圖/自學星圖_範本14_src/（不再改）；要改以本資料夾為準。 */
const MAP3D=(()=>{
const make=IN=>{"use strict";
/*BODY*/
};
let m=null;const wait={};
return{
  /* 瀏覽器認不認得 WebGL2（真的開不起來時 init 會回 false，不另外試開一次，省時間） */
  supported(){return typeof WebGL2RenderingContext!=='undefined'},
  /* {canvas,pins,regions,next,season,time,tower,onGo,onProgress,onSlow,onLost} → 第一張畫面出來才回 true；開不起來回 false */
  async init(o){try{m=make(o);if(wait.view)m.camTo(wait.view);if(wait.paused)m.pause(true);if(await m.start())return true}catch(e){console.error(e)}m=null;return false},
  /* 只更新進度外觀，不動鏡頭；regions＝data.js 的各區、next＝{r,u,l} 或 null */
  update(regions,next){if(m)m.update(regions,next)},
  camTo(v){wait.view=v;if(m)m.camTo(v)},
  setTime(k){if(m)m.setTime(k)},setSeason(k){if(m)m.setSeason(k)},
  /* true＝完全不畫（答題、塔、排行榜、平面地圖時） */
  pause(b){wait.paused=!!b;if(m)m.pause(!!b)}}})();
