/* AI Conversation Index — local-only indexing primitives. */
(() => {
  'use strict';
  const norm = s => (s || '').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
  const median = arr => {const a=arr.slice().sort((x,y)=>x-y); return a.length?a[Math.floor(a.length/2)]:0;};
  class Index {
    constructor(){this.clear();}
    clear(){this.records=new Map();this.edges=new Map();this.seq=0;this.height=0;this._ordered=null;this.conflict=false;}
    // The order inside every observed DOM window is authoritative. A cached
    // coordinate is only a tiebreaker between windows that do not overlap.
    ingest(items,height,adjust=true){
      const unique=[];const seen=new Set();
      for(const item of items)if(!seen.has(item.id)){seen.add(item.id);unique.push(item);}
      if(adjust && unique.length && this.records.size){
        const shifts=unique.filter(x=>this.records.has(x.id) && Number.isFinite(x.pos)).map(x=>x.pos-this.records.get(x.id).pos).filter(Number.isFinite);
        const shift=median(shifts);
        if(shifts.length && Math.abs(shift)>2) for(const r of this.records.values())if(!seen.has(r.id)&&Number.isFinite(r.pos))r.pos+=shift;
      }
      for(const item of unique){
        const old=this.records.get(item.id);
        const {node, ...data}=item;
        if(old){
          Object.assign(old,{...data,text: data.text || old.text, seq:old.seq});
        }else{
          this.records.set(item.id,{...data,seq:this.seq++});
        }
      }
      for(let i=1;i<unique.length;i++){
        const a=unique[i-1].id,b=unique[i].id;
        if(!this.edges.has(a))this.edges.set(a,new Set());
        this.edges.get(a).add(b);
      }
      this.height=height;this._ordered=null;
      return unique;
    }
    ordered(){
      if(this._ordered)return this._ordered;
      const indeg=new Map([...this.records.keys()].map(k=>[k,0]));
      for(const [a,bs] of this.edges)if(indeg.has(a))for(const b of bs)if(indeg.has(b))indeg.set(b,indeg.get(b)+1);
      const cmp=(a,b)=>{
        const x=this.records.get(a),y=this.records.get(b);
        return (Number.isFinite(x.pos)&&Number.isFinite(y.pos)?x.pos-y.pos:0)||x.seq-y.seq;
      };
      const ready=[...indeg.keys()].filter(k=>indeg.get(k)===0).sort(cmp),out=[];
      while(ready.length){
        const a=ready.shift();out.push(this.records.get(a));
        for(const b of this.edges.get(a)||[]){if(!indeg.has(b))continue;indeg.set(b,indeg.get(b)-1);if(indeg.get(b)===0){ready.push(b);ready.sort(cmp);}}
      }
      if(out.length!==this.records.size){
        this.conflict=true;
        const done=new Set(out.map(x=>x.id));
        for(const k of [...this.records.keys()].filter(k=>!done.has(k)).sort(cmp))out.push(this.records.get(k));
      }
      return this._ordered=out;
    }
    counts(){let q=0,a=0,weak=0;for(const r of this.records.values()){if(r.role==='user')q++;else a++;if(!r.stable)weak++;}return {total:q+a,q,a,weak};}
  }
  globalThis.ACI_CORE=Object.freeze({Index,norm,median});
})();
