// INSTRUMENT: compare the matrix clicked-cell shortcut with the full native redraw.
'use strict';
const fs=require('fs'),http=require('http'),path=require('path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
async function main(){
  const server=http.createServer((req,res)=>{
    const url=decodeURIComponent(req.url.split('?')[0]);
    const file=path.resolve(root,'.'+(url==='/'?'/index.html':url));
    if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    fs.readFile(file,(error,data)=>{
      if(error){res.writeHead(404).end();return;}
      res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':'text/html');
      res.end(data);
    });
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    const results=await page.evaluate(()=>{
      document.getElementById('gameVersion').value='mom_1.31';
      document.getElementById('gameVersion').dispatchEvent(new Event('change'));
      ensureMatrixPropertyStateLoaded();
      const fixtures=[
        {name:'open hard phases',a:'Chimera',b:'Gorgons',walls:'none'},
        {name:'open Life Steal',a:'Death Knights',b:'Gorgons',walls:'none'},
        {name:'intact city wall',a:'Chimera',b:'Gorgons',walls:'intact'},
        {name:'damaged city wall',a:'Death Knights',b:'Gorgons',walls:'damaged'},
        {name:'distant invisible defender',a:'Chimera',b:'Night Stalker',
          walls:'none',range:2},
      ];
      const results=fixtures.map(fixture=>{
        const aRow=predefinedMatrixUnitRows('a',matrixEnchantmentRows('a'))
          .find(row=>row.label===fixture.a);
        const bRow=predefinedMatrixUnitRows('b',matrixEnchantmentRows('b'))
          .find(row=>row.label===fixture.b);
        if(!aRow||!bRow)throw Error('Missing roster row '+fixture.name);
        const aState=structuredClone(aRow.state),bState=structuredClone(bRow.state);
        if(fixture.walls!=='none'){
          aState.cityPosition='outside';bState.cityPosition='wall';
        }
        const globals=matrixGlobalsForSide('a','melee','mom_1.31');
        globals.cityWalls=fixture.walls;
        if(fixture.range){globals.rangedCheck=true;globals.rangedDist=String(fixture.range);}
        const context=dosCreatePreparationContext(aState,bState,globals);
        const pair={a:dosPrepareUnit(aState,'a',context),
          b:dosPrepareUnit(bState,'b',context)};
        const reference=portResolvePrepared(pair);
        const matrix=portResolvePrepared(pair,{matrixMeans:true});
        const output=x=>JSON.stringify({supported:x.supported,unsupported:x.unsupported,
          a:x.a,b:x.b,attack:x.run?.attack,parameters:x.run?.parameters});
        if(output(reference)!==output(matrix))
          throw Error('Matrix query changed published combat facts: '+fixture.name);
        if((fixture.walls!=='none'||fixture.range)&&reference.supported){
          const grid=x=>JSON.stringify({combat:x.run.g.combat_grid,
            cost:x.run.g.path_cost,reachable:x.run.g.g_D144});
          if(grid(reference)!==grid(matrix))
            throw Error('City fixture missed full redraw fallback: '+fixture.name);
        }
        if(fixture.range&&reference.supported&&reference.run.g.BATTLE_UNIT[1].Image_Effect!==5)
          throw Error('Visibility fixture did not hide defender');
        return {name:fixture.name,supported:reference.supported,
          refused:!!reference.a?.dos?.refusal,
          clickedCell:reference.run?.g.combat_grid[reference.run.g.BATTLE_UNIT[1].cgy]
            .cell[reference.run.g.BATTLE_UNIT[1].cgx]??null};
      });
      return results;
    });
    console.log(JSON.stringify({results}));
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1});
