/* AI Conversation Index 1.1 — reconcile identities across DOM remounts. */
(() => {
  'use strict';
  const norm = s => (s || '').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
  const median = arr => {const a=arr.slice().sort((x,y)=>x-y); return a.length?a[Math.floor(a.length/2)]:0;};
  const strong = a => !a.startsWith('node:') && !a.startsWith('slot:');
  // Different IDs of the same kind are evidence of different messages, not duplicates.
  function incompatible(a,b){
    const x=new Map();for(const v of a||[])if(strong(v)){const k=v.split(':',1)[0];if(!x.has(k))x.set(k,new Set());x.get(k).add(v);}
    const y=new Map();for(const v of b||[])if(strong(v)){const k=v.split(':',1)[0];if(!y.has(k))y.set(k,new Set());y.get(k).add(v);}
    const shared=k=>x.has(k)&&y.has(k)&&[...x.get(k)].some(v=>y.get(k).has(v));
    if(x.has('msg')&&y.has('msg'))return !shared('msg');
    // A shared real message/turn may acquire a new secondary unit key.
    if(shared('turn')||shared('legacyturn')||shared('conversation')||shared('response')||shared('source'))return false;
    for(const [k,vs] of x)if(y.has(k)&&![...vs].some(v=>y.get(k).has(v)))return true;
    return false;
  }
  class Index {
    constructor(){this.clear();}
    clear(){this.records=new Map();this.edges=new Map();this.aliases=new Map();this.redirects=new Map();this.seq=0;this.height=0;this._ordered=null;this.conflict=false;this.reconciled=0;}
    canonical(id){while(this.redirects.has(id))id=this.redirects.get(id);return id;}
    key(role,a){return role+'|'+a;}
    aliasIds(item){return [...new Set((item.aliases||[]).map(a=>this.aliases.get(this.key(item.role,a))).filter(Boolean).map(id=>this.canonical(id)))].filter(id=>this.records.has(id));}
    compatible(item,r){return r.role===item.role&&!incompatible(item.aliases,r.aliases);}
    merge(a,b){a=this.canonical(a);b=this.canonical(b);if(a===b)return a;const x=this.records.get(a),y=this.records.get(b);if(!x||!y||!this.compatible(x,y))return a;
      if(y.seq<x.seq){[a,b]=[b,a];return this.merge(a,b);}
      x.aliases=[...new Set([...x.aliases,...y.aliases])];x.stable=x.aliases.some(strong);for(const al of x.aliases)this.aliases.set(this.key(x.role,al),a);
      for(const z of this.edges.get(b)||[]){if(z!==a&&z!==b){if(!this.edges.has(a))this.edges.set(a,new Set());this.edges.get(a).add(z);}}
      this.edges.delete(b);for(const [id,es] of this.edges){if(es.delete(b)&&id!==a)es.add(a);es.delete(id);}
      this.records.delete(b);this.redirects.set(b,a);this.reconciled++;this._ordered=null;return a;
    }
    ingest(items,height,adjust=true){
      // Pass 1: stable/slot aliases, then the same actual DOM node. Node aliases
      // alone are accepted only if text agrees (virtual lists may recycle nodes).
      const direct=items.map(item=>{
        let ids=this.aliasIds(item).filter(id=>{const r=this.records.get(id);if(!this.compatible(item,r))return false;
          const common=item.aliases.filter(a=>r.aliases.includes(a));
          const oldSlots=r.aliases.filter(a=>a.startsWith('slot:')),newSlots=item.aliases.filter(a=>a.startsWith('slot:'));
          const slotConflict=oldSlots.length&&newSlots.length&&!oldSlots.some(a=>newSlots.includes(a));
          const sameNode=common.some(a=>a.startsWith('node:'));const near=Math.abs(item.pos-r.pos)<=Math.max(28,Math.min(80,(item.rectHeight||40)*.7));
          const streaming=sameNode&&item.role==='assistant'&&(item.text.startsWith(r.text.replace(/…$/,''))||r.text.startsWith(item.text.replace(/…$/,'')));
          return common.some(strong)||(common.length&&(r.text===item.text||streaming)&&!slotConflict&&(common.some(a=>a.startsWith('slot:'))||near));});
        // Bridge a prior weak record and its newly available stable ID. Never
        // merge conflicting strong IDs or two genuinely co-observed messages.
        ids=ids.map(id=>this.canonical(id));let id=ids[0]||null;
        for(const other of ids.slice(1))if(id!==other&&this.compatible(this.records.get(id),this.records.get(other)))id=this.merge(id,other);
        return id;
      }).map(id=>id?this.canonical(id):null);
      const shifts=items.map((x,i)=>direct[i]&&Number.isFinite(x.pos)?x.pos-this.records.get(direct[i]).pos:NaN).filter(Number.isFinite);
      const shift=adjust&&shifts.length?median(shifts):0;
      const needMatch=direct.some(id=>!id);
      const used=new Set(direct.filter(Boolean)),out=[],seen=new Set(),oldOrder=needMatch?this.ordered():[],ranks=new Map(oldOrder.map((r,i)=>[r.id,i]));
      const byText=new Map();for(const r of oldOrder){const key=r.role+'|'+r.text;if(!byText.has(key))byText.set(key,[]);byText.get(key).push(r);}
      const prev=Array(items.length),next=Array(items.length);let anchor=null;
      for(let i=0;i<items.length;i++){prev[i]=anchor;if(direct[i])anchor=direct[i];}anchor=null;
      for(let i=items.length-1;i>=0;i--){next[i]=anchor;if(direct[i])anchor=direct[i];}
      // Pass 2: an ID can disappear during loading or be introduced after it.
      // Exact text is necessary but not sufficient. Require the same bounded
      // position or an unambiguous bracket of already matched neighboring rows.
      for(let i=0;i<items.length;i++){
        const item=items[i];let id=direct[i];
        if(!id){
          // A stable alias can first appear twice in this very window.
          id=this.aliasIds(item).find(k=>{const r=this.records.get(k);return this.compatible(item,r)&&item.aliases.some(a=>strong(a)&&r.aliases.includes(a));})||null;
        }
        if(!id){
          const left=prev[i],right=next[i],lo=left?ranks.get(left):-1,hi=right?ranks.get(right):oldOrder.length;
          const candidates=(byText.get(item.role+'|'+item.text)||[]).filter(r=>!used.has(r.id)&&this.compatible(item,r)&&!((item.aliases.some(a=>a.startsWith('slot:'))&&r.aliases.some(a=>a.startsWith('slot:')))&&!item.aliases.some(a=>a.startsWith('slot:')&&r.aliases.includes(a))));
          const eligible=candidates.filter(r=>{const rank=ranks.get(r.id);if((left&&rank<=lo)||(right&&rank>=hi))return false;
            const d=Math.abs(item.pos-(r.pos+shift));const near=Number.isFinite(d)&&d<=Math.max(14,Math.min(48,(item.rectHeight||40)*.45));
            const bracket=left&&right&&lo<hi;
            const adjacent=(left&&rank===lo+1&&i>0&&direct[i-1]===left)||(right&&rank===hi-1&&i+1<items.length&&direct[i+1]===right);
            return near||bracket||adjacent;
          });
          // Only reconcile if this occurrence has a unique candidate. Reserve
          // co-observed records in advance so identical separate questions stay separate.
          if(eligible.length===1){id=eligible[0].id;}else if(eligible.length>1){const nearest=eligible.filter(r=>Math.abs(item.pos-(r.pos+shift))<=Math.max(10,Math.min(30,(item.rectHeight||40)*.3)));if(nearest.length===1)id=nearest[0].id;}
          if(id){used.add(id);this.reconciled++;}
        }
        if(!id){id='m'+(++this.seq);this.records.set(id,{id,role:item.role,aliases:[],seq:this.seq,pos:item.pos,text:item.text});}
        id=this.canonical(id);const r=this.records.get(id);
        // Multiple selectors/containers may expose the very same stable message.
        // Keep only one canonical row, but collect all of its aliases.
        const {node,...data}=item;delete data.id;const al=[...new Set([...r.aliases,...item.aliases])];
        // Don't accumulate obsolete ephemeral DOM aliases on remounts.
        for(const v of r.aliases)if((v.startsWith('node:')||v.startsWith('slot:'))&&!item.aliases.includes(v)&&this.aliases.get(this.key(r.role,v))===id)this.aliases.delete(this.key(r.role,v));
        const aliases=al.filter(v=>!(v.startsWith('node:')||v.startsWith('slot:'))||item.aliases.includes(v));
        Object.assign(r,data,{id,aliases,stable:aliases.some(strong),text:item.text||r.text,seq:r.seq});
        for(const v of aliases){const key=this.key(r.role,v),existing=this.aliases.get(key);if(!existing||this.canonical(existing)===id||v.startsWith('node:')||v.startsWith('slot:'))this.aliases.set(key,id);}
        used.add(id);if(!seen.has(id)){seen.add(id);out.push({...item,id,stable:r.stable});}
      }
      if(Math.abs(shift)>2)for(const r of this.records.values())if(!seen.has(r.id)&&Number.isFinite(r.pos))r.pos+=shift;
      for(let i=1;i<out.length;i++){const a=out[i-1].id,b=out[i].id;if(a===b)continue;if(!this.edges.has(a))this.edges.set(a,new Set());this.edges.get(a).add(b);}
      this.height=height;this._ordered=null;return out;
    }
    ordered(){
      if(this._ordered)return this._ordered;this.conflict=false;
      const indeg=new Map([...this.records.keys()].map(k=>[k,0]));for(const [a,bs] of this.edges)if(indeg.has(a))for(const b of bs)if(indeg.has(b))indeg.set(b,indeg.get(b)+1);
      const cmp=(a,b)=>{const x=this.records.get(a),y=this.records.get(b);return (Number.isFinite(x.pos)&&Number.isFinite(y.pos)?x.pos-y.pos:0)||x.seq-y.seq;};
      const ready=[...indeg.keys()].filter(k=>indeg.get(k)===0).sort(cmp),out=[];
      while(ready.length){const a=ready.shift();out.push(this.records.get(a));for(const b of this.edges.get(a)||[]){if(!indeg.has(b))continue;indeg.set(b,indeg.get(b)-1);if(indeg.get(b)===0){ready.push(b);if(ready.length>1)ready.sort(cmp);}}}
      if(out.length!==this.records.size){this.conflict=true;const done=new Set(out.map(x=>x.id));for(const k of [...this.records.keys()].filter(k=>!done.has(k)).sort(cmp))out.push(this.records.get(k));}return this._ordered=out;
    }
    counts(){let q=0,a=0,weak=0;for(const r of this.records.values()){if(r.role==='user')q++;else a++;if(!r.stable)weak++;}return {total:q+a,q,a,weak};}
  }
  globalThis.ACI_CORE=Object.freeze({Index,norm,median});
})();
