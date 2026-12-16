/* Public copy only. Original detailed records and verified URLs remain in vessels.js and the evidence archive. */
(()=>{const copy={
F01:{summary:'青瓷三足炉以折沿、束颈与圆腹构成简练轮廓，三足稳稳承托。宋代龙泉窑青釉鬲式炉承袭古器意趣，釉色温润含蓄，置于清雅书斋，尤见瓷质之美。',period:'宋',material:'龙泉窑青釉瓷',form:'折沿、束颈、扁圆腹，下承三足。',reference:'龙泉窑青釉鬲式三足炉',links:['馆藏原始记录']},
F02:{summary:'双耳向上舒展，宽腹下承三足，铜色栗褐而温润，气韵朴素稳重。故宫所藏宣德款栗褐色铜炉为清代仿制，呈现后世铜炉对古雅器形的延续与欣赏。',period:'清代仿制',material:'铜',form:'敞口、双耳、宽腹，下承三足。',reference:'宣德款栗褐色铜炉',links:['馆藏原始记录','数字文物库']},
F03:{summary:'博山炉以层叠山峦为盖，圆腹与柄足相承，轮廓挺拔。山峰间的孔隙容烟气舒展，如云雾绕山，将山水意趣凝于案头；故宫藏清代铜博山炉可见此类器形。',period:'清',material:'铜',form:'山形炉盖，圆腹与柄足相承。',reference:'博山炉',links:['馆藏原始记录','山形盖孔隙资料']},
F04:{summary:'青白瓷狻猊香炉以蹲兽为盖，张口的神态与清润瓷色相映，轮廓秀挺而生动。元代景德镇青白瓷狮形熏炉可见于馆藏，兽形与瓷质相合，兼有清雅与趣味。',period:'元，14世纪初',material:'景德镇青白瓷',form:'狮形熏炉，釉下褐色及凸起装饰。',reference:'狮形香炉（成对之一）',links:['馆藏原始记录','狻猊器型研究']}
};for(const v of VesselCatalog){const d=copy[v.id];v.summary=d.summary;v.history.display={period:d.period,material:d.material,form:d.form,reference:d.reference,institution:v.history.institution,number:v.history.number,sources:v.history.sources.map((s,i)=>({...s,title:d.links[i]}))};}
})();
