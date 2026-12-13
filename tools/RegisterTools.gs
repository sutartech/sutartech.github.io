// Add this file to the combined SutarTech Apps Script project.
// In tmOwnerRequest_(req), just INSIDE the st_withOwner_ callback, insert
// if (['admin','orderTesters','removeTester'].includes(req.operation)) return registerTools_(req);
// Save and update the existing web app deployment to a new version.
function registerTools_(req) {
  return tmLock_(() => {
    const p=req.params||{}, op=req.operation;
    const report=op==='admin'?testingApi('admin',{id:p.id,key:tmOwnerGrant_}):null;
    if(report&&!report.campaign)return {ok:true,result:report};
    const id=report?report.campaign.id:tmCampaign_(p.id).id;
    const props=tmProps_(), k='registerOrder.'+id;
    const rank=new Map(JSON.parse(props.getProperty(k)||'[]').map((v,i)=>[v,i]));
    const sort=ids=>ids.sort((a,b)=>(rank.get(a)??Infinity)-(rank.get(b)??Infinity));
    if(report){
      report.testers.sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity));
      report.registerTools=true;
      return {ok:true,result:report};
    }
    const sheet=tmSheet_('TM_Testers');
    const rows=sheet.getRange(2,1,Math.max(1,sheet.getLastRow()-1),4).getDisplayValues();
    const ids=sort(rows.filter(r=>r[1]===id&&r[0]).map(r=>r[0]));
    if(!ids.length||new Set(ids).size!==ids.length||JSON.stringify(ids)!==JSON.stringify(p.before))
      throw Error('Register changed. Refresh and try again.');
    if(op==='removeTester'){
      const index=rows.findIndex(r=>r[1]===id&&r[0]===p.testerId&&r[3]===p.email);
      if(index<0||!p.testerId)throw Error('Tester changed. Refresh first.');
      sheet.deleteRow(index+2);
      SpreadsheetApp.flush();
    }else if(op==='orderTesters'){
      const next=p.order;
      if(!Array.isArray(next)||next.length!==ids.length||new Set(next).size!==ids.length||next.some(v=>!ids.includes(v)))
        throw Error('Invalid tester order.');
      props.setProperty(k,JSON.stringify(next));
    }else throw Error('Unknown operation.');
    return {ok:true,result:true};
  });
}
