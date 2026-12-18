/** Owner-controlled intake switches. Missing settings are OFF; history is retained. */
function tuSection_(campaign){const track=typeof campaign==='string'?campaign:tmProps_().getProperty('TU_TRACK_'+campaign.id);return ['internal','closed'].includes(track)?track:'private-review'}
function tuMonitoringEnabled_(campaign){return tmProps_().getProperty('TU_ENABLED_'+tuSection_(campaign))==='on'}
function tuMonitoring_(){return Object.fromEntries(['private-review','internal','closed'].map(section=>[section,tuMonitoringEnabled_(section)]))}
function tuRequireMonitoring_(campaign){if(!tuMonitoringEnabled_(campaign))throw Error('Monitoring is off for this section. Ask the administrator to activate it.')}
function tuMonitoringSet_(p){return tmLock_(()=>{
 if(!['private-review','internal','closed'].includes(p.section)||typeof p.enabled!=='boolean')throw Error('Choose a section and On or Off.');
 const props=tmProps_(),key='TU_ENABLED_'+p.section,next=p.enabled?'on':'off';
 if(props.getProperty(key)!==next){props.setProperty(key,next);props.setProperty('TU_EPOCH_'+p.section,String(Date.now()))}
 return {ok:true,result:tuMonitoring_()};
})}
