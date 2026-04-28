const { useState, useEffect, useRef } = React;


// ── Theme ─────────────────────────────────────────────────────────────────────
var BG    = "#080810";
var SURF  = "#0f0f1c";
var SURF2 = "#13131f";
var SURF3 = "#18182a";
var BDR   = "#1f1f33";
var BDR2  = "#2a2a42";
var ACC   = "#7c6dfa";
var TXT   = "#f0f0f8";
var MUTED = "#5a5a72";
var DIM   = "#252538";
var SHADOW = "0 4px 24px rgba(0,0,0,0.5)";
var GLOW   = "0 0 0 1px ";

// ── Category colors ───────────────────────────────────────────────────────────
var CAT = { calendar:"#7c6dfa", event:"#4dbaff", task:"#4dffa0", habit:"#ffaa4d", goal:"#d47dff" };

// ── Card backgrounds ──────────────────────────────────────────────────────────
var BGSWATCH = ["#0d1f3c","#1a0a38","#0a2a1a","#2a0a0a","#1a1a00","#002828","#2a0a20","#0a1a2a","#1e0d30","#002010","#301000","#0a0a24"];

// ── Quick emojis ──────────────────────────────────────────────────────────────
var EMOJIS = ["🎯","🔥","💪","📚","💰","🏃","🧘","🎨","🎵","🌱","🏆","🧠","🌟","📅","🗓️","🎪","🏠","🚀","🎓","💡","🎸","🎮","🏋️","🍎"];

// ── Priority ──────────────────────────────────────────────────────────────────
var PRIS = [
  {v:"none",  l:"None",   c:"#44445a"},
  {v:"low",   l:"Low",    c:"#4dbaff"},
  {v:"med",   l:"Medium", c:"#ffaa4d"},
  {v:"high",  l:"High",   c:"#ff6b6b"},
  {v:"urgent",l:"Urgent", c:"#ff3d3d"},
];

// ── Shared tracker types (Goals + Habits) ────────────────────────────────────
var TRACKER_TYPES = [
  {v:"streak",    l:"Streak",    d:"Daily tap to build a streak"},
  {v:"numeric",   l:"Numeric",   d:"Count toward a target"},
  {v:"duration",  l:"Duration",  d:"Track time spent"},
  {v:"milestone", l:"Milestone", d:"Checklist of steps"},
];

var FREQ_OPTS = [
  {v:"daily",    l:"Every day"},
  {v:"weekdays", l:"Weekdays"},
  {v:"weekly",   l:"Weekly"},
  {v:"custom",   l:"Custom"},
];

var RESET_OPTS = [
  {v:"daily",      l:"Daily"},
  {v:"cumulative", l:"Cumulative"},
];

// ── Helpers ───────────────────────────────────────────────────────────────────
var _id = 100;
function uid() { _id += 1; return _id; }

// ── Occurrence log helpers ────────────────────────────────────────────────────
// occurrenceLog: { "2026-04-01": {value:5, done:true, notes:""}, ... }
function getOcc(item, ds) {
  var log = item.occurrenceLog || {};
  return log[ds] || {value:0, done:false, status:null, notes:""};
}
function setOcc(items, id, ds, patch) {
  return items.map(function(x) {
    if(x.id !== id) return x;
    var log = Object.assign({}, x.occurrenceLog || {});
    var cur = log[ds] || {value:0, done:false, notes:""};
    log[ds] = Object.assign({}, cur, patch);
    return Object.assign({}, x, {occurrenceLog:log});
  });
}
function occDone(item) {
  var log = item.occurrenceLog || {};
  return Object.keys(log).filter(function(d){return log[d].done;}).sort();
}
function occDates(item) {
  return Object.keys(item.occurrenceLog || {}).sort();
}

function toDS(d) {
  var y = d.getFullYear();
  var m = String(d.getMonth()+1).padStart(2,"0");
  var day = String(d.getDate()).padStart(2,"0");
  return y+"-"+m+"-"+day;
}
function todayDS() { return toDS(new Date()); }

function fmtShort(d) {
  if(!d) return "";
  var dt = d instanceof Date ? d : new Date(d);
  if(isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("en-US",{month:"short",day:"numeric"});
}
function fmtDeadline(d) {
  if(!d) return null;
  var dt = d instanceof Date ? d : new Date(d);
  if(isNaN(dt.getTime())) return null;
  var diff = Math.ceil((dt - new Date()) / 86400000);
  if(diff < 0)  return {l:"Overdue",    c:"#ff6b6b"};
  if(diff === 0) return {l:"Due today",  c:"#ffaa4d"};
  if(diff === 1) return {l:"Tomorrow",   c:"#ffaa4d"};
  if(diff <= 7)  return {l:diff+"d left",c:"#ffdd57"};
  return {l:fmtShort(dt), c:MUTED};
}
function fmtTime(d) {
  if(!d) return "";
  var dt = d instanceof Date ? d : new Date(d);
  var h = dt.getHours(), m = dt.getMinutes();
  var ampm = h >= 12 ? "pm" : "am";
  var hh = h % 12 || 12;
  return hh + (m ? ":"+String(m).padStart(2,"0") : "") + ampm;
}
function fmtMMSS(secs) {
  var m = Math.floor(secs/60);
  var s = secs % 60;
  return String(m).padStart(2,"0")+":"+String(s).padStart(2,"0");
}
function priCfg(v) {
  var found = PRIS.filter(function(p){return p.v===v;})[0];
  return found || PRIS[0];
}

// ── Shared input style (no spread — explicit) ─────────────────────────────────
function selectStyle(extra) {
  return Object.assign({width:"100%",background:SURF2,border:"1px solid "+BDR,borderRadius:8,padding:"9px 10px",color:TXT,fontSize:13,fontFamily:"inherit",outline:"none",appearance:"none",WebkitAppearance:"none",cursor:"pointer"}, extra||{});
}
function inputStyle(extra) {
  var base = {
    width:"100%", background:SURF2, border:"1px solid "+BDR, borderRadius:8,
    padding:"9px 11px", color:TXT, fontSize:14, fontFamily:"inherit",
    outline:"none", boxSizing:"border-box",
  };
  if(!extra) return base;
  // merge manually
  var result = {};
  var keys = Object.keys(base);
  for(var ki=0; ki<keys.length; ki++) result[keys[ki]] = base[keys[ki]];
  var ekeys = Object.keys(extra);
  for(var ei=0; ei<ekeys.length; ei++) result[ekeys[ei]] = extra[ekeys[ei]];
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// SHARED COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

function Sheet(props) {
  return (
    <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,background:"rgba(0,0,0,0.8)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:400}}
      onClick={props.onClose}>
      <div onClick={function(e){e.stopPropagation();}}
        style={{background:SURF,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,maxHeight:"92vh",overflow:"auto",padding:"18px 16px 48px",border:"1px solid "+BDR}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div style={{fontSize:17,fontWeight:700,color:TXT}}>{props.title}</div>
          <button onClick={props.onClose} style={{background:"none",border:"none",color:MUTED,fontSize:22,cursor:"pointer",lineHeight:1,padding:"4px 8px"}}>x</button>
        </div>
        {props.children}
      </div>
    </div>
  );
}

function Fld(props) {
  return (
    <div style={{marginBottom:14}}>
      {props.label && <div style={{fontSize:10,fontWeight:700,color:MUTED,marginBottom:5,letterSpacing:0.8}}>{props.label}</div>}
      {props.children}
      {props.hint && <div style={{fontSize:10,color:MUTED,marginTop:3}}>{props.hint}</div>}
    </div>
  );
}

function TIn(props) {
  return (
    <input type={props.type||"text"} value={props.value}
      onChange={function(e){props.onChange(e.target.value);}}
      placeholder={props.placeholder||""}
      style={inputStyle(props.border?{border:"1px solid "+props.border}:null)}/>
  );
}

function TArea(props) {
  return (
    <textarea value={props.value} onChange={function(e){props.onChange(e.target.value);}}
      placeholder={props.placeholder||""} rows={props.rows||3}
      style={inputStyle({resize:"none",lineHeight:1.5})}/>
  );
}

function Btn(props) {
  return (
    <button onClick={props.onClick} style={{
      width:"100%",padding:"13px 0",background:props.color||ACC,border:"none",
      borderRadius:12,color:"#fff",fontSize:15,fontWeight:700,cursor:"pointer",
      fontFamily:"inherit",marginTop:8,
    }}>{props.label}</button>
  );
}

function Toggle(props) {
  var col = props.color || ACC;
  return (
    <button onClick={function(){props.onChange(!props.value);}} style={{
      width:40,height:22,borderRadius:11,border:"none",cursor:"pointer",
      background:props.value?col:BDR,position:"relative",flexShrink:0,
    }}>
      <div style={{width:16,height:16,borderRadius:"50%",background:"#fff",position:"absolute",top:3,left:props.value?21:3,transition:"left 0.2s"}}/>
    </button>
  );
}

function EmojiPicker(props) {
  var [open, setOpen] = useState(false);
  return (
    <Fld label="ICON AND BACKGROUND">
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
        <button onClick={function(){setOpen(!open);}} style={{
          width:44,height:44,borderRadius:11,border:"1px solid "+BDR,
          background:SURF2,fontSize:22,cursor:"pointer",display:"flex",
          alignItems:"center",justifyContent:"center",flexShrink:0,
        }}>{props.emoji||"+"}</button>
        <div style={{flex:1}}>
          <div style={{fontSize:10,fontWeight:700,color:MUTED,marginBottom:5,letterSpacing:0.6}}>CARD BG</div>
          <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
            {BGSWATCH.map(function(bg){
              var on = props.bgColor===bg;
              return (
                <div key={bg} onClick={function(){props.onBg(bg);}} style={{
                  width:22,height:22,borderRadius:6,background:bg,cursor:"pointer",
                  border:on?"2.5px solid #fff":"1px solid "+BDR,boxSizing:"border-box",
                }}/>
              );
            })}
          </div>
        </div>
      </div>
      {open && (
        <div style={{display:"flex",flexWrap:"wrap",gap:4,background:SURF3,borderRadius:10,padding:10,border:"1px solid "+BDR,marginBottom:8}}>
          {EMOJIS.map(function(e){
            return (
              <button key={e} onClick={function(){props.onEmoji(e);setOpen(false);}} style={{
                background:"transparent",border:"none",borderRadius:7,padding:5,
                fontSize:20,cursor:"pointer",
              }}>{e}</button>
            );
          })}
        </div>
      )}
    </Fld>
  );
}

function TagInput(props) {
  var [val, setVal] = useState("");
  function add() {
    var t = val.trim().toLowerCase();
    if(!t) return;
    if(!props.tags.includes(t)) props.setTags([...props.tags, t]);
    setVal("");
  }
  return (
    <Fld label="TAGS">
      <div style={{display:"flex",gap:8,marginBottom:props.tags.length?8:0}}>
        <input value={val} onChange={function(e){setVal(e.target.value);}}
          onKeyDown={function(e){if(e.key==="Enter"){e.preventDefault();add();}}}
          placeholder="Add tag..." style={inputStyle({flex:1})}/>
        <button onClick={add} style={{padding:"9px 12px",background:SURF3,border:"1px solid "+BDR,borderRadius:8,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Add</button>
      </div>
      {props.tags.length > 0 && (
        <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
          {props.tags.map(function(t){
            return (
              <span key={t} onClick={function(){props.setTags(props.tags.filter(function(x){return x!==t;}));}}
                style={{fontSize:11,background:SURF3,color:MUTED,padding:"3px 8px",borderRadius:5,cursor:"pointer",border:"1px solid "+BDR}}>
                {t+" x"}
              </span>
            );
          })}
        </div>
      )}
    </Fld>
  );
}

function PriPills(props) {
  var col = props.color || ACC;
  return (
    <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
      {PRIS.map(function(p){
        var on = props.value === p.v;
        return (
          <button key={p.v} onClick={function(){props.onChange(p.v);}} style={{
            padding:"5px 11px",borderRadius:7,cursor:"pointer",fontFamily:"inherit",
            fontSize:12,fontWeight:700,
            border:"1.5px solid "+(on?p.c:BDR),
            background:on?p.c+"20":"transparent",
            color:on?p.c:MUTED,
          }}>{p.l}</button>
        );
      })}
    </div>
  );
}

// ── Tag display helper ────────────────────────────────────────────────────────
function Tags(props) {
  var tags = props.tags || [];
  if(!tags.length) return null;
  var col = props.col || ACC;
  return (
    <div style={{display:"flex",gap:5,flexWrap:"wrap",marginTop:4}}>
      {tags.map(function(t){
        var label = "#"+t.charAt(0).toUpperCase()+t.slice(1);
        return <span key={t} style={{fontSize:10,color:col+"bb",fontWeight:600}}>{label}</span>;
      })}
    </div>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// useSwipe — reusable touch gesture hook
// Returns onTouchStart/onTouchMove/onTouchEnd handlers to spread onto a div
// onLeft/onRight/onDown called when swipe exceeds threshold
// ─────────────────────────────────────────────────────────────────────────────
function useSwipe(handlers, threshold) {
  var thresh   = threshold || 50;
  var startX   = useRef(null);
  var startY   = useRef(null);
  var moved    = useRef(false);
  var startEl  = useRef(null);

  function getScrollTop(el) {
    // Walk up DOM to find nearest scrollable ancestor
    while(el && el !== document.body) {
      if(el.scrollTop > 0) return el.scrollTop;
      el = el.parentElement;
    }
    return 0;
  }

  return {
    onTouchStart: function(e) {
      startX.current  = e.touches[0].clientX;
      startY.current  = e.touches[0].clientY;
      startEl.current = e.target;
      moved.current   = false;
    },
    onTouchMove: function(e) {
      moved.current = true;
    },
    onTouchEnd: function(e) {
      if(!moved.current || startX.current===null) return;
      var dx = e.changedTouches[0].clientX - startX.current;
      var dy = e.changedTouches[0].clientY - startY.current;
      startX.current = null;
      startY.current = null;
      if(Math.abs(dx) > Math.abs(dy)) {
        // Horizontal swipe
        if(dx < -thresh && handlers.onLeft)  handlers.onLeft();
        if(dx >  thresh && handlers.onRight) handlers.onRight();
      } else {
        // Vertical swipe — only fire onDown if content is scrolled to top
        if(dy > thresh && handlers.onDown) {
          if(getScrollTop(startEl.current) === 0) handlers.onDown();
        }
        if(dy < -thresh && handlers.onUp) handlers.onUp();
      }
    }
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// CARD COMPONENT (shared layout for all types)
// ─────────────────────────────────────────────────────────────────────────────
function Card(props) {
  var col = props.col;
  var bg  = props.bgColor || SURF2;
  var brd = props.borderColor || col;
  return (
    <div onClick={props.onClick} style={{
      background:bg,
      border:"1px solid "+brd+"55",
      borderLeft:"3px solid "+brd,
      borderRadius:16,
      marginBottom:10,
      overflow:"hidden",
      cursor:props.onClick?"pointer":"default",
      boxShadow:SHADOW,
    }}>
      {/* Header */}
      <div style={{
        background:"rgba(0,0,0,0.15)",
        padding:"12px 14px 10px",
        display:"flex",alignItems:"center",gap:10,
      }}>
        {props.header}
      </div>
      {/* Body */}
      {props.body && (
        <div style={{padding:"6px 14px 12px"}}>
          {props.body}
        </div>
      )}
      {/* Footer */}
      {props.footer && (
        <div style={{borderTop:"1px solid "+BDR+"88"}} onClick={function(e){e.stopPropagation();}}>
          {props.footer}
        </div>
      )}
    </div>
  );
}

// ── Emoji icon box ────────────────────────────────────────────────────────────
function IconBox(props) {
  var col = props.col;
  var isDone = props.isDone;
  var isFail = props.isFail;
  var bg  = isDone ? "#4dff9118" : isFail ? "#ff6b6b18" : col+"22";
  var brd = isDone ? "#4dff9144" : isFail ? "#ff6b6b44" : col+"55";
  return (
    <div style={{
      width:40,height:40,borderRadius:12,flexShrink:0,
      background:bg,border:"1.5px solid "+brd,
      display:"flex",alignItems:"center",justifyContent:"center",fontSize:21,
      boxShadow:"0 2px 8px rgba(0,0,0,0.3)",
    }}>{props.emoji}</div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// GOAL CARD
// ─────────────────────────────────────────────────────────────────────────────
function GoalCard(props) {
  var item   = props.item;
  var col    = CAT.goal;
  var isDone = item.status === "completed";
  var isFail = item.status === "failed";
  var brd    = isFail ? "#ff6b6b" : isDone ? "#4dff91" : col;
  var strip  = isFail ? "#ff6b6b" : isDone ? "#4dff91" : col+"44";
  var today  = todayDS();
  var selDS  = props.selDS || today;
  var selOcc = getOcc(item, selDS);
  // Cumulative total for ring (all time)
  var occAll  = item.occurrenceLog || {};
  var occVals = Object.keys(occAll).map(function(d){return occAll[d].value||0;});
  var occSum  = occVals.reduce(function(a,b){return a+b;},0);
  var numTgt  = item.targetValue || 1;
  // Streak pct: use ratio of done days to target (if set), else ratio of done to done+7
  var doneDays  = occDone(item).length;
  var streakPct = numTgt > 1
    ? Math.min(100, Math.round((doneDays / numTgt) * 100))
    : Math.min(100, Math.round((doneDays / Math.max(doneDays, 7)) * 100));
  var pct     = item.trackingType==="numeric"||item.trackingType==="duration"
    ? Math.min(100,Math.round((occSum/numTgt)*100))
    : item.trackingType==="streak" ? streakPct
    : Math.min(100, doneDays > 0 ? (item.status==="completed"?100:Math.round((doneDays/(numTgt||1))*100)) : 0);
  var dl   = fmtDeadline(item.deadline);
  var pri  = priCfg(item.priority);

  // Ring
  var rR = 20; var rC = 2*Math.PI*rR;
  var ringCol = isDone ? "#4dff91" : isFail ? "#ff6b6b" : col;

  function setProgress(v) {
    var val = Math.min(100,Math.max(0,v));
    props.setItems(function(prev){return setOcc(prev, item.id, todayDS(), {value:val, done:val>=100});});
  }
  function markDone() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"completed",completedAt:new Date(),progress:100}):x;});});
  }
  function markFail() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"failed",failedAt:new Date()}):x;});});
  }
  function undo() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"active",completedAt:null,failedAt:null}):x;});});
  }

  var tt         = item.trackingType || "streak";
  var numTarget  = item.targetValue || 1;
  var numUnit    = item.unit || "";
  var ringPct    = tt==="numeric"||tt==="duration" ? Math.min(100,Math.round((occSum/numTarget)*100)) : pct;
  var rDash2 = rC*(ringPct/100); var rGap2 = rC-rDash2;

  var header = (
    <>
      {/* Left: ring for numeric/duration, icon box for streak/milestone */}
      {(tt==="numeric"||tt==="duration") ? (
        <div style={{flexShrink:0}}>
          <svg width={46} height={46}>
            <circle cx={23} cy={23} r={rR} fill="none" stroke={BDR} strokeWidth={3.5}/>
            <circle cx={23} cy={23} r={rR} fill="none" stroke={ringCol} strokeWidth={3.5}
              strokeDasharray={rDash2+" "+rGap2} strokeLinecap="round" transform="rotate(-90 23 23)"/>
            <text x={23} y={23} textAnchor="middle" fill={ringCol} fontSize={9} fontWeight={700} dominantBaseline="middle">
              {isDone?"v":isFail?"x":tt==="numeric"||tt==="duration"?(String(occSum)):(tt==="streak"?String(doneDays)+" d":(pct+"%"))}
            </text>
          </svg>
        </div>
      ) : (
        <IconBox col={col} emoji={item.emoji||"+"} isDone={isDone} isFail={isFail}/>
      )}
      {/* Center */}
      <div style={{flex:1,minWidth:0}}>
        {dl && !isDone && !isFail && <div style={{fontSize:10,fontWeight:700,color:dl.c,marginBottom:2}}>{dl.l}</div>}
        <div style={{fontSize:15,fontWeight:700,color:isDone||isFail?MUTED:TXT,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",textDecoration:isDone||isFail?"line-through":"none"}}>{item.title}</div>
        <div style={{fontSize:10,color:MUTED,marginTop:1}}>{tt.charAt(0).toUpperCase()+tt.slice(1)}</div>
        <Tags tags={item.tags} col={col}/>
      </div>
      {/* Right: priority */}
      {item.priority && item.priority!=="none" && (
        <div style={{fontSize:9,fontWeight:700,color:pri.c,background:pri.c+"20",padding:"2px 6px",borderRadius:4,border:"1px solid "+pri.c+"33",flexShrink:0}}>{pri.l.toUpperCase()}</div>
      )}
    </>
  );
  var numTarget  = numTgt;
  var numCurrent = item.trackingType==="numeric"||item.trackingType==="duration" ? occSum : occDone(item).length;
  var selCurrent = selOcc.value || 0; // this day specific
  var numUnit    = item.unit || "";

  var footer = !isDone && !isFail ? (
    <div style={{display:"flex"}}>
      {(tt==="streak") && (
        <>
          <button onClick={markDone} style={{flex:3,padding:"7px 0",background:"#4dff9115",border:"none",borderRight:"1px solid "+BDR,color:"#4dff91",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Mark Done</button>
          <button onClick={markFail} style={{width:36,padding:"7px 0",background:"transparent",border:"none",color:"#ff6b6b44",fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>x</button>
        </>
      )}
      {(tt==="numeric") && (
        <>
          <button onClick={function(){setProgress(Math.max(0,numCurrent-1));}} style={{width:36,padding:"7px 0",background:"transparent",border:"none",borderRight:"1px solid "+BDR,color:MUTED,fontSize:16,cursor:"pointer",fontFamily:"inherit"}}>-</button>
          <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:numCurrent>=numTarget?"#4dff91":col,fontWeight:700}}>{selDS===today?(numCurrent+"/"+numTarget+(numUnit?" "+numUnit:"")):(selCurrent>0?selCurrent+(numUnit?" "+numUnit:"")+" this day":"—")}</div>
          <button onClick={function(){setProgress(numCurrent+1);}} style={{width:36,padding:"7px 0",background:col+"20",border:"none",borderRight:"1px solid "+BDR,color:col,fontSize:16,cursor:"pointer",fontFamily:"inherit"}}>+</button>
          <button onClick={markFail} style={{width:36,padding:"7px 0",background:"transparent",border:"none",color:"#ff6b6b44",fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>x</button>
        </>
      )}
      {(tt==="duration") && (
        <>
          <button onClick={function(){props.onOpen(item.id, props.selDS);}} style={{flex:1,padding:"7px 0",background:col+"15",border:"none",borderRight:"1px solid "+BDR,color:col,fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Start timer</button>
          <button onClick={markFail} style={{width:36,padding:"7px 0",background:"transparent",border:"none",color:"#ff6b6b44",fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>x</button>
        </>
      )}
      {(tt==="milestone") && (
        <>
          <button onClick={function(){props.onOpen(item.id, props.selDS);}} style={{flex:3,padding:"7px 0",background:"transparent",border:"none",borderRight:"1px solid "+BDR,color:col,fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{"View steps"}</button>
          <button onClick={markFail} style={{width:36,padding:"7px 0",background:"transparent",border:"none",color:"#ff6b6b44",fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>x</button>
        </>
      )}
    </div>
  ) : (
    <div style={{display:"flex",alignItems:"center",padding:"7px 14px"}}>
      <span style={{flex:1,fontSize:11,fontWeight:700,color:isDone?"#4dff91":"#ff6b6b"}}>{isDone?"Complete":"Failed"}</span>
      <button onClick={undo} style={{fontSize:10,color:MUTED,background:"transparent",border:"1px solid "+BDR,borderRadius:6,padding:"3px 10px",cursor:"pointer",fontFamily:"inherit"}}>Undo</button>
    </div>
  );

  return (
    <Card col={col} bgColor={item.bgColor||SURF2} borderColor={brd} strip={strip}
      onClick={function(){props.onOpen(item.id, props.selDS);}}
      header={header} footer={footer}/>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HABIT CARD
// ─────────────────────────────────────────────────────────────────────────────
function HabitCard(props) {
  var item   = props.item;
  var col    = CAT.habit;
  var isFail = item.status === "failed";
  var today  = todayDS();
  var selDS  = props.selDS || today;   // display date from parent screen
  var isViewingToday = selDS === today;
  var selOcc    = getOcc(item, selDS);
  var doneOnSel = selOcc.done;
  var failOnSel = selOcc.status === "failed";
  // Border/strip always reflects today's state (real status)
  var todayOcc  = getOcc(item, today);
  var doneToday = todayOcc.done;
  var brd  = isFail ? "#ff6b6b" : doneToday ? "#4dff91" : col;
  var strip = isFail ? "#ff6b6b" : doneToday ? "#4dff91" : col+"44";

  function toggleToday() {
    props.setItems(function(prev){return setOcc(prev, item.id, today, {done:!doneToday, value:doneToday?0:1, status:doneToday?null:"done"});});
  }
  function markFail() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"failed",failedAt:new Date()}):x;});});
  }
  function undo() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"active",failedAt:null}):x;});});
  }

  // Tracker type + data — display from selDS, writes go to today
  var tt          = item.trackingType || "streak";
  var habitTarget = item.targetValue || 1;
  var numUnit     = item.unit || "";
  var selVal      = selOcc.value || 0;  // value on selected day
  var todayVal    = todayOcc.value || 0; // value today (for write actions)
  var numPct      = Math.min(100, Math.round((selVal / habitTarget) * 100));
  var subs        = item.milestones || [];
  var subsDone    = subs.filter(function(s){return s.done;}).length;

  function logValue(val) {
    var v = Math.max(0, val);
    var hit = v >= habitTarget;
    props.setItems(function(prev){return setOcc(prev, item.id, today, {value:v, done:hit, status:hit?"done":null});});
  }

  // 7-day grid (used for streak)
  var now = new Date();
  var dow = now.getDay();
  var cells = [];
  for(var wi=0; wi<7; wi++) {
    var wd = new Date(now); wd.setDate(now.getDate()-dow+wi);
    var ds = toDS(wd);
    cells.push({ds:ds,done:getOcc(item,ds).done,isToday:ds===today,day:["Su","Mo","Tu","We","Th","Fr","Sa"][wi],date:wd.getDate()});
  }

  var header = (
    <>
      <IconBox col={col} emoji={item.emoji||"+"} isDone={false} isFail={isFail}/>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:15,fontWeight:700,color:isFail?MUTED:TXT,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",textDecoration:isFail?"line-through":"none"}}>{item.title}</div>
        <div style={{display:"flex",alignItems:"center",gap:6,marginTop:1}}>
          <span style={{fontSize:10,color:MUTED}}>{tt.charAt(0).toUpperCase()+tt.slice(1)}</span>
          {doneOnSel && !isViewingToday && <span style={{fontSize:9,fontWeight:700,color:"#4dff91",background:"#4dff9120",padding:"1px 6px",borderRadius:4}}>Done</span>}
          {failOnSel && !isViewingToday && <span style={{fontSize:9,fontWeight:700,color:"#ff6b6b",background:"#ff6b6b18",padding:"1px 6px",borderRadius:4}}>Failed</span>}
        </div>
        <Tags tags={item.tags} col={col}/>
      </div>
      <button onClick={function(e){e.stopPropagation();isFail?undo():markFail();}} style={{background:"none",border:"1px solid "+(isFail?BDR:"#ff6b6b33"),borderRadius:7,color:isFail?MUTED:"#ff6b6b55",fontSize:12,cursor:"pointer",padding:"4px 8px",fontFamily:"inherit"}}>{isFail?"Undo":"x"}</button>
    </>
  );

  var body = !isFail ? (
    <>
      {/* Streak: 7-day grid */}
      {tt==="streak" && (
        <div style={{display:"flex",gap:4}}>
          {cells.map(function(cell){
            var isFut   = cell.ds > today;
            var cellBg  = cell.done?(cell.isToday?col:col+"77"):cell.isToday?col+"22":isFut?BG:SURF3;
            var cellBrd = cell.isToday?"2px solid "+(cell.done?"#4dff91":col):isFut?"1px solid "+DIM:"1px solid "+(cell.done?col+"44":BDR);
            return (
              <div key={cell.ds} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}
                onClick={cell.isToday?function(e){e.stopPropagation();toggleToday();}:null}>
                <span style={{fontSize:7,fontWeight:cell.isToday?700:400,color:cell.isToday?col:isFut?DIM:MUTED}}>{cell.day}</span>
                <div style={{width:"100%",height:26,borderRadius:cell.isToday?8:5,background:cellBg,border:cellBrd,display:"flex",alignItems:"center",justifyContent:"center",cursor:cell.isToday?"pointer":"default",opacity:isFut?0.4:1}}>
                  {cell.done && <span style={{fontSize:8,color:"#fff",fontWeight:900}}>v</span>}
                  {!cell.done && cell.isToday && <span style={{fontSize:8,color:col,fontWeight:700}}>+</span>}
                  {isFut && <span style={{fontSize:7,color:DIM}}>-</span>}
                </div>
                <span style={{fontSize:7,color:cell.isToday?col:isFut?DIM:DIM}}>{cell.date}</span>
              </div>
            );
          })}
        </div>
      )}
      {/* Numeric: progress bar + count — shows selDS data */}
      {tt==="numeric" && (
        <div onClick={function(e){e.stopPropagation();}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
            <span style={{fontSize:11,color:selVal>=habitTarget?"#4dff91":col,fontWeight:700}}>{selVal+" / "+habitTarget+(numUnit?" "+numUnit:"")}</span>
            <span style={{fontSize:11,color:MUTED}}>{numPct+"%"}</span>
          </div>
          <div style={{height:4,background:BDR,borderRadius:2,marginBottom:8}}>
            <div style={{height:"100%",background:selVal>=habitTarget?"#4dff91":col,borderRadius:2,width:numPct+"%"}}/>
          </div>
        </div>
      )}
      {/* Duration: same as numeric */}
      {tt==="duration" && (
        <div onClick={function(e){e.stopPropagation();}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
            <span style={{fontSize:11,color:selVal>=habitTarget?"#4dff91":col,fontWeight:700}}>{selVal+" / "+habitTarget+(numUnit?" "+numUnit:"")}</span>
            <span style={{fontSize:11,color:MUTED}}>{numPct+"%"}</span>
          </div>
          <div style={{height:4,background:BDR,borderRadius:2,marginBottom:8}}>
            <div style={{height:"100%",background:selVal>=habitTarget?"#4dff91":col,borderRadius:2,width:numPct+"%"}}/>
          </div>
        </div>
      )}
      {/* Milestone: show selected day done indicator */}
      {tt==="milestone" && (
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div style={{flex:1,height:4,background:BDR,borderRadius:2}}>
            <div style={{height:"100%",background:doneOnSel?"#4dff91":failOnSel?"#ff6b6b":col,borderRadius:2,width:doneOnSel?100:failOnSel?100:0+"%"}}/>
          </div>
          <span style={{fontSize:11,color:doneOnSel?"#4dff91":failOnSel?"#ff6b6b":MUTED,flexShrink:0}}>{doneOnSel?"Done":failOnSel?"Failed":subsDone+"/"+subs.length+" steps"}</span>
        </div>
      )}
    </>
  ) : null;

  var footer = !isFail ? (
    <div onClick={function(e){e.stopPropagation();}}>
      {tt==="streak" && (
        isViewingToday ? (
          <button onClick={toggleToday} style={{width:"100%",padding:"8px 0",background:doneToday?"#4dff9110":"transparent",border:"none",color:doneToday?"#4dff91":MUTED,fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
            {doneToday?"Done today - tap to undo":"Mark done today"}
          </button>
        ) : (
          <div style={{padding:"8px 14px",textAlign:"center",fontSize:11,color:doneOnSel?"#4dff91":failOnSel?"#ff6b6b":MUTED}}>
            {doneOnSel?"Completed this day":failOnSel?"Failed this day":"Not logged — open to add entry"}
          </div>
        )
      )}
      {(tt==="numeric"||tt==="duration") && (
        isViewingToday ? (
          <div style={{display:"flex"}}>
            <button onClick={function(){logValue(Math.max(0,todayVal-1));}} style={{width:40,padding:"8px 0",background:"transparent",border:"none",borderRight:"1px solid "+BDR,color:MUTED,fontSize:16,cursor:"pointer",fontFamily:"inherit"}}>-</button>
            <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:todayVal>=habitTarget?"#4dff91":col,fontWeight:700}}>
              {todayVal>=habitTarget?"Done":"+"+(tt==="duration"?"10":"1")+" "+numUnit}
            </div>
            <button onClick={function(){logValue(todayVal+(tt==="duration"?10:1));}} style={{width:40,padding:"8px 0",background:col+"20",border:"none",color:col,fontSize:16,cursor:"pointer",fontFamily:"inherit"}}>+</button>
          </div>
        ) : (
          <div style={{padding:"8px 14px",textAlign:"center",fontSize:11,color:selVal>0?(selVal>=habitTarget?"#4dff91":col):MUTED}}>
            {selVal>0?(selVal+" / "+habitTarget+(numUnit?" "+numUnit:"")+" logged"):"Not logged — open to add entry"}
          </div>
        )
      )}
      {tt==="milestone" && (
        <button onClick={function(){props.onOpen(item.id, props.selDS);}} style={{width:"100%",padding:"8px 0",background:"transparent",border:"none",color:col,fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
          {doneOnSel?"All done - view":"View checklist"}
        </button>
      )}
    </div>
  ) : null;

  return (
    <Card col={col} bgColor={item.bgColor||SURF2} borderColor={brd} strip={strip}
      onClick={function(){props.onOpen(item.id, props.selDS);}}
      header={header} body={body} footer={footer}/>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TASK CARD
// ─────────────────────────────────────────────────────────────────────────────
function TaskCard(props) {
  var item = props.item;
  var col  = CAT.task;
  var isDone = item.status === "completed";
  var isFail = item.status === "failed";
  var dl   = fmtDeadline(item.deadline);
  var brd  = isFail ? "#ff6b6b" : isDone ? "#4dff91" : dl&&dl.c==="#ff6b6b"?"#ff6b6b":col;
  var strip = isFail ? "#ff6b6b" : isDone ? "#4dff91" : col+"44";
  var pri  = priCfg(item.priority);

  function markDone() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"completed",completedAt:new Date()}):x;});});
  }
  function markFail() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"failed",failedAt:new Date()}):x;});});
  }
  function undo() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"active",completedAt:null,failedAt:null}):x;});});
  }

  var header = (
    <>
      <IconBox col={col} emoji={item.emoji||"+"} isDone={isDone} isFail={isFail}/>
      <div style={{flex:1,minWidth:0}}>
        {dl && !isDone && !isFail && <div style={{fontSize:10,fontWeight:700,color:dl.c,marginBottom:2}}>{dl.l}</div>}
        <div style={{fontSize:15,fontWeight:700,color:isDone||isFail?MUTED:TXT,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",textDecoration:isDone||isFail?"line-through":"none"}}>{item.title}</div>
        {isDone && item.completedAt && <div style={{fontSize:10,color:"#4dff91",marginTop:1}}>{"Completed "+fmtShort(new Date(item.completedAt))}</div>}
        {isFail && item.failedAt   && <div style={{fontSize:10,color:"#ff6b6b88",marginTop:1}}>{"Failed "+fmtShort(new Date(item.failedAt))}</div>}
        <Tags tags={item.tags} col={col}/>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:4,alignItems:"flex-end",flexShrink:0}}>
        {item.priority && item.priority!=="none" && <div style={{fontSize:9,fontWeight:700,color:pri.c,background:pri.c+"20",padding:"2px 6px",borderRadius:4,border:"1px solid "+pri.c+"33"}}>{pri.l.toUpperCase()}</div>}
        {item.recurrence && item.recurrence.freq && item.recurrence.freq!=="none" && <div style={{fontSize:9,color:MUTED,background:SURF3,padding:"2px 6px",borderRadius:4}}>Repeat</div>}
      </div>
    </>
  );

  var footer = !isDone && !isFail ? (
    <div style={{display:"flex"}}>
      <button onClick={markDone} style={{flex:1,padding:"8px 0",background:"#4dff9115",border:"none",borderRight:"2px solid "+BDR,color:"#4dff91",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Mark Complete</button>
      <button onClick={markFail} style={{width:36,padding:"8px 0",background:"transparent",border:"none",color:"#ff6b6b44",fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>x</button>
    </div>
  ) : (
    <div style={{display:"flex",alignItems:"center",padding:"7px 14px"}}>
      <span style={{flex:1,fontSize:11,fontWeight:700,color:isDone?"#4dff91":"#ff6b6b"}}>{isDone?"Complete":"Failed"}</span>
      <button onClick={undo} style={{fontSize:10,color:MUTED,background:"transparent",border:"1px solid "+BDR,borderRadius:6,padding:"3px 10px",cursor:"pointer",fontFamily:"inherit"}}>Undo</button>
    </div>
  );

  return (
    <Card col={col} bgColor={item.bgColor||SURF2} borderColor={brd} strip={strip}
      onClick={function(){props.onOpen(item.id);}}
      header={header} footer={footer}/>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EVENT CARD
// ─────────────────────────────────────────────────────────────────────────────
function EventCard(props) {
  var item = props.item;
  var col  = CAT.event;
  var now  = new Date();
  var startD = item.startDate ? new Date(item.startDate) : null;
  var endD   = item.endDate   ? new Date(item.endDate)   : null;
  var happening = startD && endD && startD<=now && endD>=now;
  var isPast    = startD && startD<now && !happening;
  var brd  = happening ? "#4dff91" : isPast ? BDR : col;
  var strip = happening ? "#4dff91" : isPast ? BDR : col+"44";

  var minsUntil = startD && !isPast && !happening ? Math.round((startD-now)/60000) : null;
  var countdown = null;
  if(happening) countdown = {l:"Now",c:"#4dff91"};
  else if(minsUntil !== null) {
    if(minsUntil < 60) countdown = {l:"In "+minsUntil+"m",c:minsUntil<15?"#ffaa4d":col};
    else if(minsUntil < 1440) countdown = {l:"In "+Math.round(minsUntil/60)+"h",c:col};
    else countdown = {l:Math.ceil(minsUntil/1440)+"d away",c:MUTED};
  } else if(isPast) countdown = {l:"Past",c:MUTED};

  var durationMin = startD && endD ? Math.round((endD-startD)/60000) : null;
  var durLabel = null;
  if(durationMin) {
    if(durationMin<60) durLabel = durationMin+"m";
    else if(durationMin%60===0) durLabel = (durationMin/60)+"h";
    else durLabel = Math.floor(durationMin/60)+"h "+durationMin%60+"m";
  }

  var progressPct = happening && durationMin ? Math.min(100,Math.round(((now-startD)/(endD-startD))*100)) : 0;

  var header = (
    <>
      <IconBox col={col} emoji={item.emoji||"+"} isDone={false} isFail={false}/>
      <div style={{flex:1,minWidth:0}}>
        {startD && (
          <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:3,flexWrap:"wrap"}}>
            {item.allDay && endD && toDS(endD)!==toDS(startD) ? (
              <span style={{fontSize:11,fontWeight:700,color:happening?"#4dff91":isPast?MUTED:col}}>{fmtShort(startD)+" - "+fmtShort(endD)}</span>
            ) : item.allDay ? (
              <span style={{fontSize:11,fontWeight:700,color:happening?"#4dff91":isPast?MUTED:col}}>{fmtShort(startD)}</span>
            ) : (
              <span style={{fontSize:11,fontWeight:700,color:happening?"#4dff91":isPast?MUTED:col}}>{fmtShort(startD)+(item.startTime?" - "+item.startTime:"")}</span>
            )}
            {endD && item.endTime && !item.allDay && <span style={{fontSize:10,color:MUTED}}>{"-> "+item.endTime}</span>}
            {item.allDay && <span style={{fontSize:9,color:MUTED,background:SURF3,padding:"1px 5px",borderRadius:4}}>All day</span>}
            {durLabel && !item.allDay && <span style={{fontSize:9,color:MUTED,background:SURF3,padding:"1px 5px",borderRadius:4}}>{durLabel}</span>}
          </div>
        )}
        <div style={{fontSize:15,fontWeight:700,color:isPast?MUTED:TXT,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item.title}</div>
        <Tags tags={item.tags} col={col}/>
      </div>
      {item.status==="cancelled" && <div style={{fontSize:10,fontWeight:700,color:MUTED,background:SURF3,padding:"3px 8px",borderRadius:7,border:"1px solid "+BDR,flexShrink:0}}>Cancelled</div>}
      {item.status!=="cancelled" && countdown && <div style={{fontSize:10,fontWeight:700,color:countdown.c,background:countdown.c+"18",padding:"3px 8px",borderRadius:7,border:"1px solid "+countdown.c+"33",flexShrink:0,whiteSpace:"nowrap"}}>{countdown.l}</div>}
      {item.recurrence && item.recurrence.freq && item.recurrence.freq!=="none" && <div style={{fontSize:9,color:MUTED,background:SURF3,padding:"2px 6px",borderRadius:5,flexShrink:0}}>Repeat</div>}
    </>
  );

  var body = happening ? (
    <div style={{height:4,background:BDR,borderRadius:2}}>
      <div style={{height:"100%",background:"#4dff91",borderRadius:2,width:progressPct+"%",transition:"width 1s"}}/>
    </div>
  ) : (item.location ? (
    <div style={{fontSize:11,color:MUTED}}>{"@ "+item.location}</div>
  ) : null);

  return (
    <Card col={col} bgColor={item.bgColor||SURF2} borderColor={brd} strip={strip}
      onClick={function(){props.onOpen(item.id, todayDS());}}
      header={header} body={body}/>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// RECURRENCE ENGINE
// Pure function — given an item with recurrence rules, returns array of
// date strings (YYYY-MM-DD) that the item occurs on within [fromDS, toDS]
// ─────────────────────────────────────────────────────────────────────────────
function getRecurDates(item, fromDS, toDateDS) {
  var r = item.recurrence;
  if(!r || !r.freq || r.freq==="none") return [];

  // Start from item's base date
  var baseDate = null;
  if(item.type==="event" && item.startDate) baseDate = new Date(item.startDate);
  if(item.type==="task"  && item.deadline)  baseDate = new Date(item.deadline);
  if(!baseDate || isNaN(baseDate.getTime())) return [];

  var fromDate = new Date(fromDS+"T00:00:00");
  var toDate   = new Date(toDS+"T23:59:59");
  var endDate  = r.endType==="date" && r.endDate ? new Date(r.endDate+"T23:59:59") : null;
  var toDS_str = toDateDS; // the end date string bound (renamed to avoid shadowing global toDS)
  var maxCount = r.endType==="count" ? (r.endCount||1) : 9999;
  var interval = r.interval || 1;
  var results  = [];
  var count    = 0;

  // Walk from baseDate forward generating occurrences
  var cur = new Date(baseDate);
  // Clamp loop — max 3 years of occurrences to prevent infinite loop
  var limit = new Date(baseDate);
  limit.setFullYear(limit.getFullYear()+3);
  var loopEnd = endDate && endDate < limit ? endDate : limit;

  while(cur <= loopEnd && count < maxCount) {
    var curDS = toDS(cur);

    if(r.freq==="weekly" && r.days && r.days.length>0) {
      // Weekly with specific days — check each day of the current week
      // cur is the anchor week; check all selected weekdays in that week
      var weekStart = new Date(cur);
      weekStart.setDate(cur.getDate() - cur.getDay()); // Sunday of anchor week
      for(var di=0; di<7; di++) {
        var wd = new Date(weekStart);
        wd.setDate(weekStart.getDate()+di);
        if(r.days.indexOf(di)===-1) continue;
        if(wd < baseDate) continue; // before recurrence starts
        var wdDS = toDS(wd);
        if(endDate && wd > endDate) continue;
        if(count >= maxCount) break;
        var wdCancelled = item.cancelledDates || [];
        if(wdDS >= fromDS && wdDS <= toDS_str && wdCancelled.indexOf(wdDS)===-1) results.push(wdDS);
        count++;
      }
      // Advance by interval weeks
      cur.setDate(cur.getDate() + interval*7);
      continue;
    }

    // For non-weekly-multi-day: check if cur is in range
    if(cur >= baseDate) {
      var cancelled = item.cancelledDates || [];
      if(curDS >= fromDS && curDS <= toDS_str && cancelled.indexOf(curDS)===-1) {
        if(results.indexOf(curDS)===-1) results.push(curDS);
      }
      count++;
    }

    // Advance
    if(r.freq==="daily")   cur.setDate(cur.getDate()+interval);
    else if(r.freq==="weekly")  cur.setDate(cur.getDate()+interval*7);
    else if(r.freq==="monthly") cur.setMonth(cur.getMonth()+interval);
    else if(r.freq==="yearly")  cur.setFullYear(cur.getFullYear()+interval);
    else break;
  }

  return results;
}


// ─────────────────────────────────────────────────────────────────────────────
// RECURRENCE PICKER — shared UI component used by AddEventModal + AddTaskModal
// ─────────────────────────────────────────────────────────────────────────────
var RECUR_FREQS = [
  {v:"none",    l:"Does not repeat"},
  {v:"daily",   l:"Daily"},
  {v:"weekly",  l:"Weekly"},
  {v:"monthly", l:"Monthly"},
  {v:"yearly",  l:"Yearly"},
];
var RECUR_END = [
  {v:"never", l:"Never"},
  {v:"date",  l:"On date"},
  {v:"count", l:"After N times"},
];
var DAY_LABELS = ["Su","Mo","Tu","We","Th","Fr","Sa"];

function RecurrencePicker(props) {
  var col = props.col || ACC;
  var r   = props.value || {freq:"none",interval:1,days:[],endType:"never",endDate:"",endCount:10};

  function update(patch) {
    props.onChange(Object.assign({}, r, patch));
  }

  return (
    <Fld label="REPEAT">
      {/* Frequency */}
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}>
        {RECUR_FREQS.map(function(f){
          var on = (r.freq||"none")===f.v;
          return (
            <button key={f.v} onClick={function(){update({freq:f.v});}} style={{
              padding:"5px 11px",borderRadius:8,cursor:"pointer",fontFamily:"inherit",
              fontSize:12,fontWeight:700,
              border:"1.5px solid "+(on?col:BDR),
              background:on?col+"20":"transparent",
              color:on?col:MUTED,
            }}>{f.l}</button>
          );
        })}
      </div>

      {r.freq && r.freq!=="none" && (
        <>
          {/* Interval */}
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
            <span style={{fontSize:12,color:MUTED,flexShrink:0}}>Every</span>
            <input type="number" min={1} max={99} value={r.interval||1}
              onChange={function(e){update({interval:Math.max(1,Number(e.target.value)||1)});}}
              style={{width:52,background:SURF2,border:"1px solid "+BDR,borderRadius:7,padding:"6px 8px",color:TXT,fontSize:13,fontFamily:"inherit",outline:"none",textAlign:"center"}}/>
            <span style={{fontSize:12,color:MUTED,flexShrink:0}}>
              {r.freq==="daily"?"day(s)":r.freq==="weekly"?"week(s)":r.freq==="monthly"?"month(s)":"year(s)"}
            </span>
          </div>

          {/* Day picker for weekly */}
          {r.freq==="weekly" && (
            <div style={{display:"flex",gap:5,marginBottom:10}}>
              {DAY_LABELS.map(function(d,i){
                var on = (r.days||[]).indexOf(i)!==-1;
                return (
                  <button key={i} onClick={function(){
                    var cur = r.days||[];
                    var next = on ? cur.filter(function(x){return x!==i;}) : [...cur,i].sort();
                    update({days:next});
                  }} style={{
                    flex:1,padding:"6px 0",borderRadius:7,cursor:"pointer",fontFamily:"inherit",
                    fontSize:11,fontWeight:700,
                    border:"1.5px solid "+(on?col:BDR),
                    background:on?col+"20":"transparent",
                    color:on?col:MUTED,
                  }}>{d}</button>
                );
              })}
            </div>
          )}

          {/* End condition */}
          <div style={{display:"flex",gap:6,marginBottom:8}}>
            {RECUR_END.map(function(e){
              var on = (r.endType||"never")===e.v;
              return (
                <button key={e.v} onClick={function(){update({endType:e.v});}} style={{
                  flex:1,padding:"5px 0",borderRadius:7,cursor:"pointer",fontFamily:"inherit",
                  fontSize:11,fontWeight:700,
                  border:"1.5px solid "+(on?col:BDR),
                  background:on?col+"20":"transparent",
                  color:on?col:MUTED,
                }}>{e.l}</button>
              );
            })}
          </div>
          {r.endType==="date" && (
            <TIn type="date" value={r.endDate||""} onChange={function(v){update({endDate:v});}}/>
          )}
          {r.endType==="count" && (
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <span style={{fontSize:12,color:MUTED}}>After</span>
              <input type="number" min={1} max={999} value={r.endCount||10}
                onChange={function(e){update({endCount:Math.max(1,Number(e.target.value)||1)});}}
                style={{width:64,background:SURF2,border:"1px solid "+BDR,borderRadius:7,padding:"6px 8px",color:TXT,fontSize:13,fontFamily:"inherit",outline:"none",textAlign:"center"}}/>
              <span style={{fontSize:12,color:MUTED}}>occurrences</span>
            </div>
          )}
        </>
      )}
    </Fld>
  );
}



// ─────────────────────────────────────────────────────────────────────────────
// DELETE CONFIRM SHEET
// ─────────────────────────────────────────────────────────────────────────────
function DeleteConfirm(props) {
  var label = props.label || "item";
  return (
    <div style={{position:"absolute",top:0,left:0,right:0,bottom:0,zIndex:300,display:"flex",flexDirection:"column"}}>
      <div onClick={props.onClose} style={{flex:1,background:"rgba(0,0,0,0.6)"}}/>
      <div style={{background:SURF,borderTop:"2px solid #ff6b6b44",borderRadius:"20px 20px 0 0",padding:"24px 18px 40px",flexShrink:0}}>
        <div style={{width:36,height:4,borderRadius:2,background:BDR2,margin:"0 auto 20px"}}/>
        <div style={{fontSize:17,fontWeight:700,color:TXT,marginBottom:8,textAlign:"center"}}>Delete this {label}?</div>
        <div style={{fontSize:13,color:MUTED,textAlign:"center",marginBottom:24}}>This cannot be undone.</div>
        <div style={{display:"flex",gap:10}}>
          <button onClick={props.onClose} style={{flex:1,padding:"13px 0",background:SURF2,border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>Cancel</button>
          <button onClick={props.onConfirm} style={{flex:1,padding:"13px 0",background:"#ff6b6b20",border:"2px solid #ff6b6b55",borderRadius:12,color:"#ff6b6b",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Delete</button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CANCEL SHEET — for recurring events/tasks
// ─────────────────────────────────────────────────────────────────────────────
function CancelSheet(props) {
  var item = props.item;
  var today = todayDS();
  var [fromDS, setFromDS] = useState(today);
  var SHORT_MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  function fmtDS(ds) {
    if(!ds) return "";
    var d = new Date(ds+"T00:00:00");
    return SHORT_MONTHS[d.getMonth()]+" "+d.getDate()+", "+d.getFullYear();
  }

  return (
    <div style={{position:"absolute",top:0,left:0,right:0,bottom:0,zIndex:300,display:"flex",flexDirection:"column"}}>
      <div onClick={props.onClose} style={{flex:1,background:"rgba(0,0,0,0.6)"}}/>
      <div style={{background:SURF,borderTop:"2px solid "+BDR2,borderRadius:"20px 20px 0 0",padding:"20px 18px 40px",flexShrink:0}}>
        <div style={{width:36,height:4,borderRadius:2,background:BDR2,margin:"0 auto 18px"}}/>
        <div style={{fontSize:17,fontWeight:700,color:TXT,marginBottom:4}}>Cancel recurring {item.type}</div>
        <div style={{fontSize:13,color:MUTED,marginBottom:20}}>Choose what to cancel</div>

        {/* Option 1 — Cancel all */}
        <button onClick={function(){props.onCancel(item.id,"all",null);}} style={{
          width:"100%",padding:"14px 16px",borderRadius:12,border:"1px solid #ff6b6b33",
          background:"#ff6b6b08",cursor:"pointer",fontFamily:"inherit",textAlign:"left",marginBottom:8,display:"block"
        }}>
          <div style={{fontSize:14,fontWeight:700,color:"#ff6b6b"}}>Cancel all occurrences</div>
          <div style={{fontSize:11,color:MUTED,marginTop:2}}>End the entire recurring series now</div>
        </button>

        {/* Option 2 — Cancel from a date */}
        <div style={{padding:"14px 16px",borderRadius:12,border:"1px solid "+BDR,background:SURF2,marginBottom:8}}>
          <div style={{fontSize:14,fontWeight:700,color:TXT,marginBottom:4}}>Cancel from a date forward</div>
          <div style={{fontSize:11,color:MUTED,marginBottom:10}}>Keep entries before this date, cancel the rest</div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <input type="date" value={fromDS} onChange={function(e){setFromDS(e.target.value);}}
              style={{flex:1,background:SURF3,border:"1px solid "+BDR,borderRadius:8,padding:"8px 10px",color:TXT,fontSize:13,fontFamily:"inherit",outline:"none"}}/>
            <button onClick={function(){props.onCancel(item.id,"from",fromDS);}} style={{
              padding:"9px 14px",background:ACC+"20",border:"1px solid "+ACC+"44",borderRadius:9,
              color:ACC,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit",flexShrink:0
            }}>Apply</button>
          </div>
        </div>

        {/* Option 3 — Cancel single day */}
        <div style={{padding:"14px 16px",borderRadius:12,border:"1px solid "+BDR,background:SURF2,marginBottom:16}}>
          <div style={{fontSize:14,fontWeight:700,color:TXT,marginBottom:4}}>Cancel a single occurrence</div>
          <div style={{fontSize:11,color:MUTED,marginBottom:10}}>Skip one specific date, keep the rest</div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <input type="date" value={fromDS} onChange={function(e){setFromDS(e.target.value);}}
              style={{flex:1,background:SURF3,border:"1px solid "+BDR,borderRadius:8,padding:"8px 10px",color:TXT,fontSize:13,fontFamily:"inherit",outline:"none"}}/>
            <button onClick={function(){props.onCancel(item.id,"single",fromDS);}} style={{
              padding:"9px 14px",background:SURF3,border:"1px solid "+BDR,borderRadius:9,
              color:MUTED,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit",flexShrink:0
            }}>Skip</button>
          </div>
        </div>

        <button onClick={props.onClose} style={{width:"100%",padding:"12px 0",background:"transparent",border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>Back</button>
      </div>
    </div>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// OCCURRENCE BANNER — shown in recurring detail views between top bar and tabs
// ─────────────────────────────────────────────────────────────────────────────
function OccurrenceBanner(props) {
  var item    = props.item;
  var selDS   = props.selDS;
  var today   = todayDS();
  var col     = props.col || ACC;
  var onPrev  = props.onPrev;
  var onNext  = props.onNext;
  var occ     = getOcc(item, selDS);
  var status  = occ.status;

  var SHORT_MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var d = new Date(selDS+"T00:00:00");
  var dateLabel = SHORT_MONTHS[d.getMonth()]+" "+d.getDate()+", "+d.getFullYear();
  var isToday = selDS === today;
  var isFuture = selDS > today;

  var statusBg  = status==="done"   ? "#4dff9120" : status==="failed" ? "#ff6b6b18" : isFuture ? DIM+"44" : SURF3;
  var statusCol = status==="done"   ? "#4dff91"   : status==="failed" ? "#ff6b6b"   : isFuture ? MUTED    : MUTED;
  var statusTxt = status==="done"   ? "Done"      : status==="failed" ? "Failed"    :
                  status==="skipped"? "Partial"   : isFuture ? "Upcoming" : isToday ? "Today" : "Not logged";
  var statusBrd = status==="done"   ? "#4dff9133" : status==="failed" ? "#ff6b6b33" : BDR;

  return (
    <div style={{background:SURF2,borderBottom:"1px solid "+BDR,flexShrink:0,display:"flex",alignItems:"center",padding:"8px 12px",gap:8}}>
      <button onClick={onPrev} disabled={!onPrev} style={{background:"none",border:"none",color:onPrev?MUTED:DIM,fontSize:18,cursor:onPrev?"pointer":"default",padding:"4px 8px",fontFamily:"inherit",lineHeight:1,flexShrink:0}}>{"<"}</button>
      <div style={{flex:1,textAlign:"center"}}>
        <div style={{fontSize:13,fontWeight:700,color:isToday?col:TXT}}>{isToday?"Today — "+dateLabel:dateLabel}</div>
      </div>
      <div style={{padding:"3px 10px",borderRadius:20,background:statusBg,border:"1px solid "+statusBrd,flexShrink:0}}>
        <span style={{fontSize:11,fontWeight:700,color:statusCol}}>{statusTxt}</span>
      </div>
      <button onClick={onNext} disabled={!onNext} style={{background:"none",border:"none",color:onNext?MUTED:DIM,fontSize:18,cursor:onNext?"pointer":"default",padding:"4px 8px",fontFamily:"inherit",lineHeight:1,flexShrink:0}}>{">"}</button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// OCCURRENCE HISTORY — shown in stats tab for recurring items
// ─────────────────────────────────────────────────────────────────────────────
function OccurrenceHistory(props) {
  var item   = props.item;
  var col    = props.col || ACC;
  var onOpen = props.onOpen;
  var log    = item.occurrenceLog || {};
  var dates  = Object.keys(log).sort().reverse();
  var [expanded, setExpanded] = useState(true);
  var SHOW = 3;

  var SHORT_MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  function fmtD(ds) {
    var d = new Date(ds+"T00:00:00");
    return SHORT_MONTHS[d.getMonth()]+" "+d.getDate()+", "+d.getFullYear();
  }

  if(!dates.length) return (
    <div style={{textAlign:"center",padding:"24px 16px",background:SURF2,borderRadius:14,border:"1px solid "+BDR}}>
      <div style={{fontSize:13,color:MUTED}}>No entries logged yet</div>
    </div>
  );

  var visible = expanded ? dates : dates.slice(0, SHOW);

  return (
    <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,overflow:"hidden"}}>
      <div style={{display:"flex",alignItems:"center",padding:"12px 14px 8px"}}>
        <div style={{flex:1,fontSize:11,fontWeight:800,color:MUTED,letterSpacing:1}}>ENTRY HISTORY</div>
        {dates.length > SHOW && (
          <button onClick={function(){setExpanded(!expanded);}} style={{background:"none",border:"none",color:ACC,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit",padding:0}}>
            {expanded ? "Show less" : "Show all ("+dates.length+")"}
          </button>
        )}
      </div>
      {visible.map(function(ds, idx){
        var occ     = log[ds];
        var status  = occ.status;
        var value   = occ.value;
        var note    = occ.notes;
        var isLast  = idx === dates.length-1;
        var statusCol = status==="done"?"#4dff91":status==="failed"?"#ff6b6b":MUTED;
        var statusTxt = status==="done"?"Done":status==="failed"?"Failed":status==="skipped"?"Partial":"Logged";
        var icon      = status==="done"?"v":status==="failed"?"x":"-";
        var iconBg    = status==="done"?"#4dff9120":status==="failed"?"#ff6b6b18":SURF3;
        var iconBrd   = status==="done"?"#4dff9133":status==="failed"?"#ff6b6b33":BDR;
        return (
          <div key={ds} onClick={function(){onOpen(ds);}}
            style={{display:"flex",alignItems:"center",gap:12,padding:"11px 14px",borderBottom:isLast?"none":"1px solid "+BDR,cursor:"pointer"}}>
            {/* Status icon */}
            <div style={{width:32,height:32,borderRadius:10,background:iconBg,border:"1.5px solid "+iconBrd,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
              <span style={{fontSize:13,fontWeight:900,color:statusCol}}>{icon}</span>
            </div>
            {/* Date + note */}
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:13,fontWeight:700,color:TXT}}>{fmtD(ds)}</div>
              {note && <div style={{fontSize:11,color:MUTED,marginTop:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{note}</div>}
              {!note && value>0 && <div style={{fontSize:11,color:MUTED,marginTop:2}}>{String(value)+(props.unit?" "+props.unit:"")}</div>}
            </div>
            {/* Status pill */}
            <div style={{fontSize:10,fontWeight:700,color:statusCol,background:iconBg,padding:"2px 8px",borderRadius:10,border:"1px solid "+iconBrd,flexShrink:0}}>{statusTxt}</div>
            <div style={{fontSize:16,color:DIM,flexShrink:0}}>{">"}</div>
          </div>
        );
      })}
    </div>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// ADD MODALS
// ─────────────────────────────────────────────────────────────────────────────
function AddGoalModal(props) {
  var isEdit = props.initialItem != null;
  var init   = props.initialItem || {};
  var [deleteOpen, setDeleteOpen] = useState(false);
  var col    = CAT.goal;
  var [title,    setTitle]    = useState(init.title||"");
  var [titleErr, setTitleErr] = useState("");
  var [emoji,    setEmoji]    = useState(init.emoji||"");
  var [bgColor,  setBgColor]  = useState(init.bgColor||BGSWATCH[0]);
  var [tt,       setTt]       = useState(init.trackingType||"streak");
  var [why,      setWhy]      = useState(init.why||"");
  var [deadline, setDeadline] = useState(init.deadline?toDS(new Date(init.deadline)):"");
  var [priority, setPriority] = useState(init.priority||"none");
  var [target,   setTarget]   = useState(init.targetValue?String(init.targetValue):"");
  var [unit,     setUnit]     = useState(init.unit||"");
  var [resetMode,setResetMode]= useState(init.resetMode||"daily");
  var [subs,     setSubs]     = useState(init.subtasks||[]);
  var [subInput, setSubInput] = useState("");
  var [tags,     setTags]     = useState(init.tags||[]);
  var [notes,    setNotes]    = useState(init.notes||"");
  var [startDate,setStartDate]= useState(init.startDate?toDS(new Date(init.startDate)):"");

  function addSub() {
    var t = subInput.trim();
    if(!t) return;
    setSubs([...subs, {id:uid(), title:t, done:false}]);
    setSubInput("");
  }
  function save() {
    if(!title.trim()){ setTitleErr("Title required"); return; }
    props.onSave(Object.assign({}, init, {
      id:isEdit?init.id:uid(), type:"goal",
      title:title.trim(), emoji, bgColor, why, priority, tags, notes,
      trackingType:tt,
      deadline:deadline?new Date(deadline+"T23:59:59"):null,
      targetValue:tt==="numeric"||tt==="duration"?Number(target)||1:null,
      unit:tt==="numeric"||tt==="duration"?unit:null,
      resetMode:tt==="numeric"||tt==="duration"?resetMode:null,
      subtasks:tt==="milestone"?subs:[],
      occurrenceLog:isEdit?(init.occurrenceLog||{}):{},
      status:isEdit?(init.status||"active"):"active",
      createdAt:isEdit?init.createdAt:new Date(),
      startDate:startDate?new Date(startDate+"T00:00:00"):isEdit?init.startDate:new Date(),
      completedAt:isEdit?init.completedAt:null,
      failedAt:isEdit?init.failedAt:null,
    }));
    props.onClose();
  }
  return (
    <Sheet title={isEdit?"Edit Goal":"New Goal"} onClose={props.onClose}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20,padding:"10px 12px",background:col+"15",borderRadius:10,border:"1px solid "+col+"33"}}>
        <div style={{fontSize:22}}>{emoji||"🎯"}</div>
        <div><div style={{fontSize:13,fontWeight:700,color:col}}>Goal</div><div style={{fontSize:11,color:MUTED}}>Track progress toward a target</div></div>
      </div>
      <Fld label="TITLE">
        <TIn value={title} onChange={function(v){setTitle(v);if(v.trim())setTitleErr("");}} placeholder="What do you want to achieve?" border={titleErr?"#ff6b6b":null}/>
        {titleErr && <div style={{fontSize:11,color:"#ff6b6b",marginTop:3}}>{titleErr}</div>}
      </Fld>
      <EmojiPicker emoji={emoji} onEmoji={setEmoji} bgColor={bgColor} onBg={setBgColor}/>
      <Fld label="TRACKING TYPE">
        <select value={tt} onChange={function(e){setTt(e.target.value);}} style={selectStyle()}>
          {TRACKER_TYPES.map(function(t){return <option key={t.v} value={t.v}>{t.l+" — "+t.d}</option>;})}
        </select>
      </Fld>
      {(tt==="numeric"||tt==="duration") && (
        <div style={{display:"flex",gap:10}}>
          <Fld label={tt==="duration"?"TARGET TIME":"TARGET"}><TIn value={target} onChange={setTarget} placeholder={tt==="duration"?"60":"10"}/></Fld>
          <Fld label="UNIT"><TIn value={unit} onChange={setUnit} placeholder={tt==="duration"?"min":"books"}/></Fld>
        </div>
      )}
      {(tt==="numeric"||tt==="duration") && (
        <Fld label="RESET">
          <select value={resetMode} onChange={function(e){setResetMode(e.target.value);}} style={selectStyle()}>
            {RESET_OPTS.map(function(r){return <option key={r.v} value={r.v}>{r.l}</option>;})}
          </select>
        </Fld>
      )}
      {tt==="milestone" && (
        <Fld label="STEPS">
          {subs.map(function(s){
            return (
              <div key={s.id} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                <div style={{flex:1,fontSize:13,color:TXT,padding:"7px 10px",background:SURF3,borderRadius:7,border:"1px solid "+BDR}}>{s.title}</div>
                <button onClick={function(){setSubs(subs.filter(function(x){return x.id!==s.id;}));}} style={{background:"none",border:"none",color:MUTED,fontSize:16,cursor:"pointer",padding:"0 4px"}}>x</button>
              </div>
            );
          })}
          <div style={{display:"flex",gap:8}}>
            <input value={subInput} onChange={function(e){setSubInput(e.target.value);}}
              onKeyDown={function(e){if(e.key==="Enter"){e.preventDefault();addSub();}}}
              placeholder="Add a step..." style={{flex:1,background:SURF2,border:"1px solid "+BDR,borderRadius:8,padding:"8px 10px",color:TXT,fontSize:13,fontFamily:"inherit",outline:"none"}}/>
            <button onClick={addSub} style={{padding:"8px 14px",background:col+"20",border:"1px solid "+col+"44",borderRadius:8,color:col,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Add</button>
          </div>
        </Fld>
      )}
      <div style={{display:"flex",gap:10}}>
        <Fld label="START DATE"><TIn type="date" value={startDate} onChange={setStartDate}/></Fld>
        <Fld label="DEADLINE"><TIn type="date" value={deadline} onChange={setDeadline}/></Fld>
      </div>
      <Fld label="WHY"><TIn value={why} onChange={setWhy} placeholder="Your motivation"/></Fld>
      <Fld label="PRIORITY">
        <select value={priority} onChange={function(e){setPriority(e.target.value);}} style={selectStyle()}>
          {PRIS.map(function(p){return <option key={p.v} value={p.v}>{p.l}</option>;})}
        </select>
      </Fld>
      <TagInput tags={tags} setTags={setTags}/>
      <Fld label="DESCRIPTION"><TArea value={notes} onChange={setNotes} placeholder="Any details..."/></Fld>
      <Btn onClick={save} label={isEdit?"Save Changes":"Add Goal"} color={col}/>
      {isEdit && props.onDelete && (
        <button onClick={function(){setDeleteOpen(true);}} style={{width:"100%",marginTop:8,padding:"13px 0",background:"transparent",border:"1.5px solid #ff6b6b44",borderRadius:12,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Delete Permanently</button>
      )}
      {deleteOpen && <DeleteConfirm onConfirm={props.onDelete} onClose={function(){setDeleteOpen(false);}} label="goal"/>}
    </Sheet>
  );
}
function AddHabitModal(props) {
  var isEdit = props.initialItem != null;
  var init   = props.initialItem || {};
  var [deleteOpen, setDeleteOpen] = useState(false);
  var col    = CAT.habit;
  var [title,    setTitle]    = useState(init.title||"");
  var [titleErr, setTitleErr] = useState("");
  var [emoji,    setEmoji]    = useState(init.emoji||"");
  var [bgColor,  setBgColor]  = useState(init.bgColor||BGSWATCH[0]);
  var [tt,       setTt]       = useState(init.trackingType||"streak");
  var [freq,     setFreq]     = useState(init.frequency||"daily");
  var [target,   setTarget]   = useState(init.targetValue?String(init.targetValue):"");
  var [unit,     setUnit]     = useState(init.unit||"");
  var [resetMode,setResetMode]= useState(init.resetMode||"daily");
  var [subs,     setSubs]     = useState(init.milestones||[]);
  var [subInput, setSubInput] = useState("");
  var [tags,     setTags]     = useState(init.tags||[]);
  var [notes,    setNotes]    = useState(init.notes||"");
  var [startDate,setStartDate]= useState(init.startDate?toDS(new Date(init.startDate)):"");

  function addSub() {
    var t = subInput.trim();
    if(!t) return;
    setSubs([...subs, {id:uid(), title:t, done:false}]);
    setSubInput("");
  }
  function save() {
    if(!title.trim()){ setTitleErr("Title required"); return; }
    props.onSave(Object.assign({}, init, {
      id:isEdit?init.id:uid(), type:"habit",
      title:title.trim(), emoji, bgColor,
      trackingType:tt, frequency:freq, tags, notes,
      targetValue:tt==="numeric"||tt==="duration"?Number(target)||1:null,
      unit:tt==="numeric"||tt==="duration"?unit:null,
      resetMode:tt==="numeric"||tt==="duration"?resetMode:"daily",
      milestones:tt==="milestone"?subs:[],
      occurrenceLog:isEdit?(init.occurrenceLog||{}):{},
      status:isEdit?(init.status||"active"):"active",
      createdAt:isEdit?init.createdAt:new Date(),
      startDate:startDate?new Date(startDate+"T00:00:00"):isEdit?init.startDate:new Date(),
      failedAt:isEdit?init.failedAt:null,
    }));
    props.onClose();
  }
  return (
    <Sheet title={isEdit?"Edit Habit":"New Habit"} onClose={props.onClose}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20,padding:"10px 12px",background:col+"15",borderRadius:10,border:"1px solid "+col+"33"}}>
        <div style={{fontSize:22}}>{emoji||"🔥"}</div>
        <div><div style={{fontSize:13,fontWeight:700,color:col}}>Habit</div><div style={{fontSize:11,color:MUTED}}>Build a daily routine</div></div>
      </div>
      <Fld label="HABIT NAME">
        <TIn value={title} onChange={function(v){setTitle(v);if(v.trim())setTitleErr("");}} placeholder="What habit do you want to build?" border={titleErr?"#ff6b6b":null}/>
        {titleErr && <div style={{fontSize:11,color:"#ff6b6b",marginTop:3}}>{titleErr}</div>}
      </Fld>
      <EmojiPicker emoji={emoji} onEmoji={setEmoji} bgColor={bgColor} onBg={setBgColor}/>
      <Fld label="TRACKING TYPE">
        <select value={tt} onChange={function(e){setTt(e.target.value);}} style={selectStyle()}>
          {TRACKER_TYPES.map(function(t){return <option key={t.v} value={t.v}>{t.l+" — "+t.d}</option>;})}
        </select>
      </Fld>
      {(tt==="numeric"||tt==="duration") && (
        <div style={{display:"flex",gap:10}}>
          <Fld label={tt==="duration"?"TARGET TIME":"TARGET"}><TIn value={target} onChange={setTarget} placeholder={tt==="duration"?"60":"8"}/></Fld>
          <Fld label="UNIT"><TIn value={unit} onChange={setUnit} placeholder={tt==="duration"?"min":"glasses"}/></Fld>
        </div>
      )}
      {(tt==="numeric"||tt==="duration") && (
        <Fld label="RESET">
          <select value={resetMode} onChange={function(e){setResetMode(e.target.value);}} style={selectStyle()}>
            {RESET_OPTS.map(function(r){return <option key={r.v} value={r.v}>{r.l}</option>;})}
          </select>
        </Fld>
      )}
      {tt==="milestone" && (
        <Fld label="CHECKLIST ITEMS">
          {subs.map(function(s){
            return (
              <div key={s.id} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                <div style={{flex:1,fontSize:13,color:TXT,padding:"7px 10px",background:SURF3,borderRadius:7,border:"1px solid "+BDR}}>{s.title}</div>
                <button onClick={function(){setSubs(subs.filter(function(x){return x.id!==s.id;}));}} style={{background:"none",border:"none",color:MUTED,fontSize:16,cursor:"pointer",padding:"0 4px"}}>x</button>
              </div>
            );
          })}
          <div style={{display:"flex",gap:8}}>
            <input value={subInput} onChange={function(e){setSubInput(e.target.value);}}
              onKeyDown={function(e){if(e.key==="Enter"){e.preventDefault();addSub();}}}
              placeholder="Add item..." style={{flex:1,background:SURF2,border:"1px solid "+BDR,borderRadius:8,padding:"8px 10px",color:TXT,fontSize:13,fontFamily:"inherit",outline:"none"}}/>
            <button onClick={addSub} style={{padding:"8px 14px",background:col+"20",border:"1px solid "+col+"44",borderRadius:8,color:col,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Add</button>
          </div>
        </Fld>
      )}
      <Fld label="START DATE"><TIn type="date" value={startDate} onChange={setStartDate}/></Fld>
      <Fld label="FREQUENCY">
        <select value={freq} onChange={function(e){setFreq(e.target.value);}} style={selectStyle()}>
          {FREQ_OPTS.map(function(f){return <option key={f.v} value={f.v}>{f.l}</option>;})}
        </select>
      </Fld>
      <TagInput tags={tags} setTags={setTags}/>
      <Fld label="DESCRIPTION"><TArea value={notes} onChange={setNotes} placeholder="Why you are building this..."/></Fld>
      <Btn onClick={save} label={isEdit?"Save Changes":"Add Habit"} color={col}/>
      {isEdit && props.onDelete && (
        <button onClick={function(){setDeleteOpen(true);}} style={{width:"100%",marginTop:8,padding:"13px 0",background:"transparent",border:"1.5px solid #ff6b6b44",borderRadius:12,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Delete Permanently</button>
      )}
      {deleteOpen && <DeleteConfirm onConfirm={props.onDelete} onClose={function(){setDeleteOpen(false);}} label="habit"/>}
    </Sheet>
  );
}

function AddTaskModal(props) {
  var isEdit = props.initialItem != null;
  var init   = props.initialItem || {};
  var [deleteOpen, setDeleteOpen] = useState(false);
  var col    = CAT.task;
  var [title,    setTitle]    = useState(init.title||"");
  var [titleErr, setTitleErr] = useState("");
  var [emoji,    setEmoji]    = useState(init.emoji||"");
  var [bgColor,  setBgColor]  = useState(init.bgColor||BGSWATCH[0]);
  var [deadline, setDeadline] = useState(init.deadline?toDS(new Date(init.deadline)):"");
  var [priority, setPriority] = useState(init.priority||"none");
  var [tags,     setTags]     = useState(init.tags||[]);
  var [notes,    setNotes]    = useState(init.notes||"");
  var [startDate,setStartDate]= useState(init.startDate?toDS(new Date(init.startDate)):"");
  var [recur,    setRecur]    = useState(init.recurrence||{freq:"none",interval:1,days:[],endType:"never",endDate:"",endCount:10});

  function save() {
    if(!title.trim()){ setTitleErr("Title required"); return; }
    props.onSave(Object.assign({}, init, {
      id:isEdit?init.id:uid(), type:"task",
      title:title.trim(), emoji, bgColor, priority, tags, notes,
      deadline:deadline?new Date(deadline+"T23:59:59"):null,
      recurrence:recur.freq==="none"?null:recur,
      startDate:startDate?new Date(startDate+"T00:00:00"):isEdit?init.startDate:new Date(),
      status:isEdit?(init.status||"active"):"active",
      createdAt:isEdit?init.createdAt:new Date(),
      completedAt:isEdit?init.completedAt:null,
      failedAt:isEdit?init.failedAt:null,
    }));
    props.onClose();
  }

  return (
    <Sheet title={isEdit?"Edit Task":"New Task"} onClose={props.onClose}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20,padding:"10px 12px",background:col+"15",borderRadius:10,border:"1px solid "+col+"33"}}>
        <div style={{fontSize:22}}>{emoji||"+"}</div>
        <div><div style={{fontSize:13,fontWeight:700,color:col}}>Task</div><div style={{fontSize:11,color:MUTED}}>To-do with a deadline</div></div>
      </div>
      <Fld label="TITLE">
        <TIn value={title} onChange={function(v){setTitle(v);if(v.trim())setTitleErr("");}} placeholder="What needs to be done?" border={titleErr?"#ff6b6b":null}/>
        {titleErr && <div style={{fontSize:11,color:"#ff6b6b",marginTop:3}}>{titleErr}</div>}
      </Fld>
      <EmojiPicker emoji={emoji} onEmoji={setEmoji} bgColor={bgColor} onBg={setBgColor}/>
      <div style={{display:"flex",gap:10}}>
        <Fld label="START DATE"><TIn type="date" value={startDate} onChange={setStartDate}/></Fld>
        <Fld label="DEADLINE"><TIn type="date" value={deadline} onChange={setDeadline}/></Fld>
      </div>
      <RecurrencePicker value={recur} onChange={setRecur} col={col}/>
      <Fld label="PRIORITY">
        <select value={priority} onChange={function(e){setPriority(e.target.value);}} style={selectStyle()}>
          {PRIS.map(function(p){return <option key={p.v} value={p.v}>{p.l}</option>;})}
        </select>
      </Fld>
      <TagInput tags={tags} setTags={setTags}/>
      <Fld label="DESCRIPTION"><TArea value={notes} onChange={setNotes} placeholder="Additional details..."/></Fld>
      <Btn onClick={save} label={isEdit?"Save Changes":"Add Task"} color={col}/>
      {isEdit && props.onDelete && (
        <button onClick={function(){setDeleteOpen(true);}} style={{width:"100%",marginTop:8,padding:"13px 0",background:"transparent",border:"1.5px solid #ff6b6b44",borderRadius:12,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Delete Permanently</button>
      )}
      {deleteOpen && <DeleteConfirm onConfirm={props.onDelete} onClose={function(){setDeleteOpen(false);}} label="task"/>}
    </Sheet>
  );
}

function AddEventModal(props) {
  var isEdit = props.initialItem != null;
  var init   = props.initialItem || {};
  var [deleteOpen, setDeleteOpen] = useState(false);
  var col    = CAT.event;
  function pds(d){ if(!d) return ""; var dt=new Date(d); return isNaN(dt.getTime())?"":toDS(dt); }
  var [title,     setTitle]     = useState(init.title||"");
  var [titleErr,  setTitleErr]  = useState("");
  var [emoji,     setEmoji]     = useState(init.emoji||"");
  var [bgColor,   setBgColor]   = useState(init.bgColor||BGSWATCH[0]);
  var [startDate, setStartDate] = useState(pds(init.startDate));
  var [startTime, setStartTime] = useState(init.startTime||"");
  var [endDate,   setEndDate]   = useState(pds(init.endDate));
  var [endTime,   setEndTime]   = useState(init.endTime||"");
  var [allDay,    setAllDay]    = useState(init.allDay||false);
  var [location,  setLocation]  = useState(init.location||"");
  var [tags,      setTags]      = useState(init.tags||[]);
  var [notes,     setNotes]     = useState(init.notes||"");
  var [recur,     setRecur]     = useState(init.recurrence||{freq:"none",interval:1,days:[],endType:"never",endDate:"",endCount:10});

  function save() {
    if(!title.trim()){ setTitleErr("Title required"); return; }
    var sd = startDate ? new Date(startDate+"T"+(startTime||"00:00")) : null;
    var ed = endDate   ? new Date(endDate+"T"+(endTime||"23:59"))     : null;
    props.onSave(Object.assign({}, init, {
      id:isEdit?init.id:uid(), type:"event",
      title:title.trim(), emoji, bgColor,
      startDate:sd, startTime, endDate:ed, endTime, allDay, location, tags, notes,
      recurrence:recur.freq==="none"?null:recur,
      status:"upcoming", createdAt:isEdit?init.createdAt:new Date(),
    }));
    props.onClose();
  }

  return (
    <Sheet title={isEdit?"Edit Event":"New Event"} onClose={props.onClose}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20,padding:"10px 12px",background:col+"15",borderRadius:10,border:"1px solid "+col+"33"}}>
        <div style={{fontSize:22}}>{emoji||"+"}</div>
        <div><div style={{fontSize:13,fontWeight:700,color:col}}>Event</div><div style={{fontSize:11,color:MUTED}}>Meeting, appointment or activity</div></div>
      </div>
      <Fld label="TITLE">
        <TIn value={title} onChange={function(v){setTitle(v);if(v.trim())setTitleErr("");}} placeholder="Event name?" border={titleErr?"#ff6b6b":null}/>
        {titleErr && <div style={{fontSize:11,color:"#ff6b6b",marginTop:3}}>{titleErr}</div>}
      </Fld>
      <EmojiPicker emoji={emoji} onEmoji={setEmoji} bgColor={bgColor} onBg={setBgColor}/>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,padding:"10px 12px",background:SURF2,borderRadius:9,border:"1px solid "+BDR}}>
        <div><div style={{fontSize:12,fontWeight:700,color:TXT}}>All-day</div><div style={{fontSize:11,color:MUTED}}>No specific time</div></div>
        <Toggle value={allDay} onChange={setAllDay} color={col}/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
        <Fld label="START DATE"><TIn type="date" value={startDate} onChange={setStartDate}/></Fld>
        {!allDay && <Fld label="START TIME"><TIn type="time" value={startTime} onChange={setStartTime}/></Fld>}
        <Fld label="END DATE"><TIn type="date" value={endDate} onChange={setEndDate}/></Fld>
        {!allDay && <Fld label="END TIME"><TIn type="time" value={endTime} onChange={setEndTime}/></Fld>}
      </div>
      <Fld label="LOCATION"><TIn value={location} onChange={setLocation} placeholder="Where is it?"/></Fld>
      <RecurrencePicker value={recur} onChange={setRecur} col={col}/>
      <TagInput tags={tags} setTags={setTags}/>
      <Fld label="DESCRIPTION"><TArea value={notes} onChange={setNotes} placeholder="Description..."/></Fld>
      <Btn onClick={save} label={isEdit?"Save Changes":"Add Event"} color={col}/>
      {isEdit && props.onDelete && (
        <button onClick={function(){setDeleteOpen(true);}} style={{width:"100%",marginTop:8,padding:"13px 0",background:"transparent",border:"1.5px solid #ff6b6b44",borderRadius:12,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Delete Permanently</button>
      )}
      {deleteOpen && <DeleteConfirm onConfirm={props.onDelete} onClose={function(){setDeleteOpen(false);}} label="event"/>}
    </Sheet>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TYPE PICKER
// ─────────────────────────────────────────────────────────────────────────────
function TypePicker(props) {
  var types = [
    {k:"goal",  e:"🎯", l:"Goal",  d:"Track progress toward a target",  c:CAT.goal},
    {k:"habit", e:"🔥", l:"Habit", d:"Build a daily routine",            c:CAT.habit},
    {k:"task",  e:"+",  l:"Task",  d:"To-do with a deadline",            c:CAT.task},
    {k:"event", e:"+",  l:"Event", d:"Meeting or appointment",           c:CAT.event},
  ];
  return (
    <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,background:"rgba(0,0,0,0.8)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:400}}
      onClick={props.onClose}>
      <div onClick={function(e){e.stopPropagation();}} style={{background:SURF,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,padding:"20px 16px 48px",border:"1px solid "+BDR}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div style={{fontSize:17,fontWeight:700,color:TXT}}>What are you adding?</div>
          <button onClick={props.onClose} style={{background:"none",border:"none",color:MUTED,fontSize:22,cursor:"pointer",padding:"4px 8px"}}>x</button>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {types.map(function(t){
            return (
              <button key={t.k} onClick={function(){props.onSelect(t.k);}} style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",borderRadius:14,border:"1.5px solid "+t.c+"44",background:t.c+"08",cursor:"pointer",fontFamily:"inherit",textAlign:"left"}}>
                <div style={{width:44,height:44,borderRadius:12,background:t.c+"20",border:"1.5px solid "+t.c+"55",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>{t.e}</div>
                <div style={{flex:1}}>
                  <div style={{fontSize:15,fontWeight:700,color:TXT,marginBottom:2}}>{t.l}</div>
                  <div style={{fontSize:12,color:MUTED}}>{t.d}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CALENDAR SCREEN
// ─────────────────────────────────────────────────────────────────────────────
function CalendarScreen(props) {
  var now = new Date();
  var [viewYear,  setViewYear]  = useState(now.getFullYear());
  var [viewMonth, setViewMonth] = useState(now.getMonth());
  var [selDay,    setSelDay]    = useState(now.getDate());

  var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  var SHORT_MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var [pickerOpen,  setPickerOpen]  = useState(false);
  var [pickerYear,  setPickerYear]  = useState(now.getFullYear());
  var [pickerMonth, setPickerMonth] = useState(now.getMonth());

  function openPicker() {
    setPickerYear(viewYear); setPickerMonth(viewMonth);
    setPickerOpen(true);
  }
  function pickDay(y, m, d) {
    setViewYear(y); setViewMonth(m); setSelDay(d);
    setPickerOpen(false);
  }

  var pickerFirstDow    = new Date(pickerYear, pickerMonth, 1).getDay();
  var pickerDaysInMonth = new Date(pickerYear, pickerMonth+1, 0).getDate();
  var pickerCells = [];
  for(var pci=0; pci<pickerFirstDow; pci++) pickerCells.push(null);
  for(var pdi=1; pdi<=pickerDaysInMonth; pdi++) pickerCells.push(pdi);
  while(pickerCells.length%7!==0) pickerCells.push(null);

  var todayD = now.getDate();
  var todayM = now.getMonth();
  var todayY = now.getFullYear();
  var isViewingToday = viewMonth===todayM && viewYear===todayY;

  function prevMonth() {
    var newYear  = viewMonth===0 ? viewYear-1 : viewYear;
    var newMonth = viewMonth===0 ? 11 : viewMonth-1;
    var maxDay   = new Date(newYear, newMonth+1, 0).getDate();
    setViewYear(newYear); setViewMonth(newMonth);
    setSelDay(selDay ? Math.min(selDay, maxDay) : null);
  }
  function nextMonth() {
    var newYear  = viewMonth===11 ? viewYear+1 : viewYear;
    var newMonth = viewMonth===11 ? 0 : viewMonth+1;
    var maxDay   = new Date(newYear, newMonth+1, 0).getDate();
    setViewYear(newYear); setViewMonth(newMonth);
    setSelDay(selDay ? Math.min(selDay, maxDay) : null);
  }
  function goToday() {
    setViewYear(todayY); setViewMonth(todayM); setSelDay(todayD);
  }
  function prevDay() {
    if(!selDay) return;
    var cur = new Date(viewYear, viewMonth, selDay);
    cur.setDate(cur.getDate()-1);
    setViewYear(cur.getFullYear()); setViewMonth(cur.getMonth()); setSelDay(cur.getDate());
  }
  function nextDay() {
    if(!selDay) return;
    var cur = new Date(viewYear, viewMonth, selDay);
    cur.setDate(cur.getDate()+1);
    setViewYear(cur.getFullYear()); setViewMonth(cur.getMonth()); setSelDay(cur.getDate());
  }

  var firstDow    = new Date(viewYear, viewMonth, 1).getDay();
  var daysInMonth = new Date(viewYear, viewMonth+1, 0).getDate();
  var cells = [];
  for(var ci=0; ci<firstDow; ci++) cells.push(null);
  for(var di=1; di<=daysInMonth; di++) cells.push(di);
  while(cells.length%7!==0) cells.push(null);

  // Build dot map filtered by calFilters (includes recurring dates)
  var filters = props.calFilters || {event:true,task:true,habit:true,goal:true};
  var monthFromDS = viewYear+"-"+String(viewMonth+1).padStart(2,"0")+"-01";
  var monthToDS   = viewYear+"-"+String(viewMonth+1).padStart(2,"0")+"-"+String(new Date(viewYear,viewMonth+1,0).getDate()).padStart(2,"0");

  // Helper: push a dot for every day in [fromDS..toDS] that falls in current month view
  function addRangeDots(days, startDS, endDS) {
    var cur = new Date(startDS+"T00:00:00");
    var end = new Date(endDS+"T00:00:00");
    var limit = new Date(monthToDS+"T00:00:00");
    var floor = new Date(monthFromDS+"T00:00:00");
    if(cur < floor) cur = new Date(floor);
    if(end > limit) end = new Date(limit);
    while(cur <= end) {
      if(cur.getFullYear()===viewYear && cur.getMonth()===viewMonth) {
        var dd = cur.getDate();
        if(days.indexOf(dd)===-1) days.push(dd);
      }
      cur.setDate(cur.getDate()+1);
    }
  }

  var dotMap = {};
  props.items.forEach(function(item){
    if(!filters[item.type]) return;
    var days = [];
    var today = todayDS();

    if(item.type==="task") {
      var taskStart = item.startDate ? toDS(new Date(item.startDate)) : (item.createdAt ? toDS(new Date(item.createdAt)) : today);
      var taskEnd   = item.deadline  ? toDS(new Date(item.deadline))  : today;
      // Show across full active range
      addRangeDots(days, taskStart, taskEnd);
      // Recurring task dates override/extend
      getRecurDates(item, monthFromDS, monthToDS).forEach(function(ds){
        var d = parseInt(ds.split("-")[2]);
        if(days.indexOf(d)===-1) days.push(d);
      });
    }

    if(item.type==="goal") {
      var goalStart = item.startDate ? toDS(new Date(item.startDate)) : (item.createdAt ? toDS(new Date(item.createdAt)) : today);
      var goalEnd   = item.deadline  ? toDS(new Date(item.deadline))  : today;
      if(item.status==="active") addRangeDots(days, goalStart, goalEnd);
      // Always mark deadline day
      if(item.deadline) {
        var gdt = new Date(item.deadline);
        if(gdt.getFullYear()===viewYear && gdt.getMonth()===viewMonth) {
          if(days.indexOf(gdt.getDate())===-1) days.push(gdt.getDate());
        }
      }
    }

    if(item.type==="habit") {
      // Show on all days from startDate to today (active range) — plus logged days
      var habStart = item.startDate ? toDS(new Date(item.startDate)) : (item.createdAt ? toDS(new Date(item.createdAt)) : today);
      var habEnd   = item.status==="failed" && item.failedAt ? toDS(new Date(item.failedAt)) : today;
      if(item.status==="active" || item.status==="failed") addRangeDots(days, habStart, habEnd);
      // Also mark days with logged data
      occDone(item).forEach(function(d){
        var dt = new Date(d+"T00:00:00");
        if(dt.getFullYear()===viewYear && dt.getMonth()===viewMonth) {
          if(days.indexOf(dt.getDate())===-1) days.push(dt.getDate());
        }
      });
    }

    if(item.type==="event") {
      if(item.startDate) {
        var eStart = toDS(new Date(item.startDate));
        var eEnd   = item.endDate ? toDS(new Date(item.endDate)) : eStart;
        addRangeDots(days, eStart, eEnd);
      }
      // Recurring event dates
      getRecurDates(item, monthFromDS, monthToDS).forEach(function(ds){
        var d = parseInt(ds.split("-")[2]);
        if(days.indexOf(d)===-1) days.push(d);
      });
    }

    var col = CAT[item.type] || ACC;
    days.forEach(function(d){
      if(!dotMap[d]) dotMap[d] = [];
      if(dotMap[d].indexOf(col)===-1) dotMap[d].push(col);
    });
  });

  // Selected day items filtered by calFilters
  var selDS = selDay ? viewYear+"-"+String(viewMonth+1).padStart(2,"0")+"-"+String(selDay).padStart(2,"0") : null;
  var selItems = [];
  if(selDS) {
    var todayForSel = todayDS();
    props.items.forEach(function(item){
      if(!filters[item.type]) return;
      var match = false;
      if(item.type==="goal" && item.status==="active") {
        var gStart = item.startDate ? toDS(new Date(item.startDate)) : (item.createdAt ? toDS(new Date(item.createdAt)) : todayForSel);
        var gEnd   = item.deadline  ? toDS(new Date(item.deadline))  : todayForSel;
        match = selDS >= gStart && selDS <= gEnd;
        if(!match && item.deadline && toDS(new Date(item.deadline))===selDS) match=true;
      }
      if(item.type==="task") {
        var tStart = item.startDate ? toDS(new Date(item.startDate)) : (item.createdAt ? toDS(new Date(item.createdAt)) : todayForSel);
        var tEnd   = item.deadline  ? toDS(new Date(item.deadline))  : todayForSel;
        match = selDS >= tStart && selDS <= tEnd;
        if(!match && item.recurrence) match = getRecurDates(item,selDS,selDS).length>0;
      }
      if(item.type==="habit") {
        var hStart = item.startDate ? toDS(new Date(item.startDate)) : (item.createdAt ? toDS(new Date(item.createdAt)) : todayForSel);
        var hEnd   = item.status==="failed" && item.failedAt ? toDS(new Date(item.failedAt)) : todayForSel;
        match = selDS >= hStart && selDS <= hEnd;
        if(!match) match = getOcc(item,selDS).done; // always show logged days
      }
      if(item.type==="event") {
        if(item.startDate) {
          var eStart2 = toDS(new Date(item.startDate));
          var eEnd2   = item.endDate ? toDS(new Date(item.endDate)) : eStart2;
          match = selDS >= eStart2 && selDS <= eEnd2;
        }
        if(!match && item.recurrence) match = getRecurDates(item,selDS,selDS).length>0;
      }
      if(match) selItems.push(item);
    });
  }

  // Week strip — row containing selected day
  var selWeekRow = -1;
  if(selDay) {
    for(var ri=0; ri<Math.ceil(cells.length/7); ri++) {
      var slice = cells.slice(ri*7, ri*7+7);
      if(slice.indexOf(selDay) !== -1) { selWeekRow = ri; break; }
    }
  }
  var collapsed  = selDay !== null;
  var stripCells = selWeekRow >= 0 ? cells.slice(selWeekRow*7, selWeekRow*7+7) : [];
  var selLabel   = selDay
    ? (isViewingToday && selDay===todayD ? "Today" : MONTHS[viewMonth].slice(0,3)+" "+selDay+", "+viewYear)
    : "";

  function renderCell(day, idx, mini) {
    if(!day) return <div key={idx} style={{flex:mini?1:0,background:mini?"transparent":BG}}/>;
    var isToday = day===todayD && isViewingToday;
    var isSel   = day===selDay;
    var dots    = dotMap[day] || [];
    var bg      = isSel ? ACC+"25" : isToday&&!mini ? ACC+"18" : mini ? "transparent" : SURF;
    return (
      <div key={idx} onClick={function(){setSelDay(isSel?null:day);}}
        style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",
          padding:mini?"6px 2px":"7px 4px 5px",
          background:bg,
          border:mini ? (isSel?"2px solid "+ACC:"2px solid transparent") : "1px solid "+BDR,
          outline:!mini&&isSel?"2px solid "+ACC:"none",
          outlineOffset:"-2px",
          cursor:"pointer",boxSizing:"border-box"}}>
        {isToday ? (
          <div style={{width:mini?22:26,height:mini?22:26,borderRadius:13,background:ACC,
            display:"flex",alignItems:"center",justifyContent:"center",marginBottom:3}}>
            <span style={{fontSize:mini?11:13,fontWeight:700,color:"#fff"}}>{day}</span>
          </div>
        ) : (
          <div style={{fontSize:mini?12:14,fontWeight:isSel?700:400,color:isSel?ACC:TXT,
            marginBottom:3,lineHeight:1.3}}>{day}</div>
        )}
        <div style={{display:"flex",gap:2,justifyContent:"center"}}>
          {dots.slice(0,mini?2:4).map(function(dc,di){
            return <div key={di} style={{width:mini?4:6,height:mini?4:6,borderRadius:"50%",background:dc}}/>;
          })}
        </div>
      </div>
    );
  }

  var calSwipe = useSwipe({
    onLeft:  function(){ if(collapsed) nextDay(); else nextMonth(); },
    onRight: function(){ if(collapsed) prevDay(); else prevMonth(); },
  });

  return (
    <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}
      onTouchStart={calSwipe.onTouchStart} onTouchMove={calSwipe.onTouchMove} onTouchEnd={calSwipe.onTouchEnd}>

      {/* Month nav */}
      <div style={{display:"flex",alignItems:"center",padding:"10px 8px 8px",background:SURF,borderBottom:"1px solid "+BDR,flexShrink:0}}>
        <button onClick={prevMonth} style={{background:"none",border:"none",color:MUTED,fontSize:22,cursor:"pointer",padding:"4px 12px",fontFamily:"inherit"}}>{"<"}</button>
        <button onClick={openPicker} style={{flex:1,background:"transparent",border:"none",cursor:"pointer",fontFamily:"inherit",textAlign:"center",padding:"0 4px"}}>
          <div style={{fontSize:17,fontWeight:700,color:TXT,lineHeight:1}}>{MONTHS[viewMonth]}</div>
          <div style={{fontSize:11,color:ACC,marginTop:2}}>{"pick a date"}</div>
        </button>
        <button onClick={nextMonth} style={{background:"none",border:"none",color:MUTED,fontSize:22,cursor:"pointer",padding:"4px 12px",fontFamily:"inherit"}}>{">"}</button>
        {!collapsed && (!isViewingToday||selDay!==todayD) && (
          <button onClick={goToday} style={{background:ACC+"20",border:"1px solid "+ACC+"44",borderRadius:8,color:ACC,fontSize:11,fontWeight:700,cursor:"pointer",padding:"5px 10px",fontFamily:"inherit",marginLeft:4}}>Today</button>
        )}
      </div>

      {/* Day labels */}
      <div style={{display:"flex",padding:"6px 6px 4px",background:SURF,flexShrink:0}}>
        {["Su","Mo","Tu","We","Th","Fr","Sa"].map(function(d){
          return <div key={d} style={{flex:1,textAlign:"center",fontSize:10,fontWeight:700,color:MUTED}}>{d}</div>;
        })}
      </div>

      {/* COLLAPSED: week strip */}
      {collapsed && (
        <div style={{display:"flex",background:SURF,borderBottom:"2px solid "+ACC+"44",padding:"0 6px 6px",flexShrink:0}}>
          {stripCells.map(function(day,idx){return renderCell(day,idx,true);})}
        </div>
      )}

      {/* EXPANDED: full month grid */}
      {!collapsed && (
        <div style={{flex:1,display:"grid",gridTemplateColumns:"repeat(7,1fr)",gridAutoRows:"1fr",gap:0,padding:"4px 6px 6px",background:BG}}>
          {cells.map(function(day,idx){return renderCell(day,idx,false);})}
        </div>
      )}

      {/* Day panel — fills remaining space when collapsed */}
      {collapsed && (
        <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <div style={{padding:"10px 12px 10px",borderBottom:"1px solid "+BDR,flexShrink:0}}>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <button onClick={prevDay} style={{background:"none",border:"none",color:MUTED,fontSize:20,cursor:"pointer",padding:"4px 8px",fontFamily:"inherit",lineHeight:1}}>{"<"}</button>
              <button onClick={openPicker} style={{flex:1,background:"transparent",border:"none",cursor:"pointer",fontFamily:"inherit",textAlign:"center",padding:0}}>
                <div style={{fontSize:17,fontWeight:700,color:TXT}}>{selLabel}</div>
                <div style={{fontSize:10,color:ACC,marginTop:1}}>{"pick a date"}</div>
              </button>
              <button onClick={nextDay} style={{background:"none",border:"none",color:MUTED,fontSize:20,cursor:"pointer",padding:"4px 8px",fontFamily:"inherit",lineHeight:1}}>{">"}</button>
              <button onClick={props.onAdd} style={{background:ACC,border:"none",borderRadius:10,padding:"6px 12px",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit",flexShrink:0}}>+ Add</button>
            </div>
            <div style={{fontSize:11,color:MUTED,marginTop:4,paddingLeft:2}}>
              {selItems.length===0?"Nothing scheduled":selItems.length+" item"+(selItems.length!==1?"s":"")}
            </div>
          </div>
          <div style={{flex:1,overflow:"auto",padding:"12px 14px 80px"}}>
            {selItems.length===0 && (
              <div style={{textAlign:"center",paddingTop:40,color:MUTED}}>
                <div style={{fontSize:15,fontWeight:700,color:TXT,marginBottom:6}}>Nothing here</div>
                <div style={{fontSize:13}}>No items on this day</div>
              </div>
            )}
            {selItems.map(function(item){
              var c = CAT[item.type] || ACC;
              var typeLabel = item.type.charAt(0).toUpperCase()+item.type.slice(1);
              var sub = "";
              if(item.type==="event"&&item.startTime) sub = item.startTime+(item.endTime?" - "+item.endTime:"");
              if(item.type==="task"&&item.deadline&&fmtDeadline(item.deadline)) sub = fmtDeadline(item.deadline).l;
              if(item.type==="habit") sub = "Completed";
              if(item.type==="goal") sub = "Deadline";
              return (
                <div key={item.id} onClick={function(){props.onOpen(item.id,selDS);}}
                  style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:14,border:"1px solid "+c+"33",background:c+"08",marginBottom:8,cursor:"pointer"}}>
                  <div style={{width:44,height:44,borderRadius:12,background:c+"22",border:"1.5px solid "+c+"55",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>
                    {item.emoji||"+"}
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:15,fontWeight:700,color:TXT,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item.title}</div>
                    <div style={{display:"flex",alignItems:"center",gap:6,marginTop:4}}>
                      <span style={{fontSize:10,fontWeight:700,color:c,background:c+"20",padding:"2px 8px",borderRadius:5}}>{typeLabel}</span>
                      {sub && <span style={{fontSize:11,color:MUTED}}>{sub}</span>}
                    </div>
                  </div>
                  <div style={{fontSize:18,color:MUTED}}>{">"}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Date picker overlay */}
      {pickerOpen && (
        <div style={{position:"absolute",top:0,left:0,right:0,bottom:0,zIndex:100,display:"flex",flexDirection:"column"}}>
          <div onClick={function(){setPickerOpen(false);}} style={{flex:1,background:"rgba(0,0,0,0.5)"}}/>
          <div style={{background:SURF,borderTop:"2px solid "+BDR2,borderRadius:"20px 20px 0 0",padding:"16px 14px 32px",flexShrink:0}}>
            <div style={{display:"flex",alignItems:"center",marginBottom:12}}>
              <button onClick={function(){if(pickerMonth===0){setPickerMonth(11);setPickerYear(pickerYear-1);}else setPickerMonth(pickerMonth-1);}} style={{background:"none",border:"none",color:MUTED,fontSize:20,cursor:"pointer",padding:"4px 10px",fontFamily:"inherit"}}>{"<"}</button>
              <div style={{flex:1,textAlign:"center",fontSize:15,fontWeight:700,color:TXT}}>{MONTHS[pickerMonth]+" "+pickerYear}</div>
              <button onClick={function(){if(pickerMonth===11){setPickerMonth(0);setPickerYear(pickerYear+1);}else setPickerMonth(pickerMonth+1);}} style={{background:"none",border:"none",color:MUTED,fontSize:20,cursor:"pointer",padding:"4px 10px",fontFamily:"inherit"}}>{">"}</button>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",marginBottom:6}}>
              {["Su","Mo","Tu","We","Th","Fr","Sa"].map(function(d){
                return <div key={d} style={{textAlign:"center",fontSize:10,fontWeight:700,color:MUTED}}>{d}</div>;
              })}
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2}}>
              {pickerCells.map(function(day, idx){
                if(!day) return <div key={idx}/>;
                var ds = pickerYear+"-"+String(pickerMonth+1).padStart(2,"0")+"-"+String(day).padStart(2,"0");
                var isSel = selDay===day && viewMonth===pickerMonth && viewYear===pickerYear;
                var isTod = ds === toDS(now);
                var bg   = isSel ? ACC : isTod ? ACC+"22" : "transparent";
                var txtC = isSel ? "#fff" : isTod ? ACC : TXT;
                return (
                  <div key={idx} onClick={function(){pickDay(pickerYear,pickerMonth,day);}}
                    style={{padding:"7px 0",borderRadius:8,background:bg,textAlign:"center",cursor:"pointer"}}>
                    <span style={{fontSize:13,fontWeight:isSel||isTod?700:400,color:txtC}}>{day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function EmptyState(props) {
  return (
    <div style={{textAlign:"center",paddingTop:72,paddingLeft:32,paddingRight:32,color:MUTED}}>
      <div style={{width:80,height:80,borderRadius:24,background:(props.col||ACC)+"18",border:"1.5px solid "+(props.col||ACC)+"33",display:"flex",alignItems:"center",justifyContent:"center",fontSize:38,margin:"0 auto 20px"}}>
        {props.icon}
      </div>
      <div style={{fontSize:19,fontWeight:700,color:TXT,marginBottom:8}}>{props.title}</div>
      <div style={{fontSize:13,marginBottom:32,color:MUTED,lineHeight:1.5}}>{props.sub}</div>
      <button onClick={props.onAdd} style={{background:props.col||ACC,border:"none",borderRadius:14,padding:"13px 32px",color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit",boxShadow:"0 4px 16px "+(props.col||ACC)+"44"}}>{"+ Add"}</button>
    </div>
  );
}

function SectionLabel(props) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:8,margin:"18px 0 10px",paddingLeft:2}}>
      <span style={{fontSize:10,color:MUTED,fontWeight:800,letterSpacing:1.2}}>{props.label}</span>
      <div style={{flex:1,height:1,background:BDR}}/>
    </div>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// TAB DATE HEADER — shared across Events, Tasks, Habits, Goals
// ─────────────────────────────────────────────────────────────────────────────
function ScreenHeader(props) {
  var col       = props.col || ACC;
  var filter    = props.filter;
  var filters   = props.filters || [];
  var setFilter = props.setFilter;
  var onAdd     = props.onAdd;
  var title     = props.title;
  var count     = props.count;

  return (
    <div style={{background:SURF,borderBottom:"1px solid "+BDR,flexShrink:0}}>
      <div style={{display:"flex",alignItems:"center",padding:"14px 14px 10px",gap:10}}>
        <div style={{flex:1}}>
          <div style={{fontSize:22,fontWeight:800,color:TXT,letterSpacing:-0.5}}>{title}</div>
          {count!==undefined && <div style={{fontSize:11,color:MUTED,marginTop:1}}>{count}</div>}
        </div>
        <button onClick={onAdd} style={{background:col,border:"none",borderRadius:12,padding:"8px 16px",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit",flexShrink:0}}>+ Add</button>
      </div>
      {filters.length > 0 && (
        <div style={{display:"flex",gap:6,padding:"0 14px 12px",overflowX:"auto"}}>
          {filters.map(function(f){
            var on = filter===f.k;
            return (
              <button key={f.k} onClick={function(){setFilter(on?"all":f.k);}} style={{
                padding:"5px 14px",borderRadius:20,border:"1.5px solid "+(on?col:BDR),
                background:on?col+"20":"transparent",color:on?col:MUTED,
                fontSize:12,fontWeight:on?700:400,cursor:"pointer",fontFamily:"inherit",
                flexShrink:0,whiteSpace:"nowrap",
              }}>{f.l}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}


function GoalsScreen(props) {
  var today = todayDS();
  var [filter, setFilter] = useState("all");
  var goals   = props.items.filter(function(i){return i.type==="goal";});
  var filters = [{k:"active",l:"Active"},{k:"completed",l:"Completed"},{k:"failed",l:"Failed"}];

  var filtered = goals.filter(function(i){
    if(filter==="active")    return i.status==="active";
    if(filter==="completed") return i.status==="completed";
    if(filter==="failed")    return i.status==="failed";
    return true;
  });

  var active    = filtered.filter(function(i){return i.status==="active";}).sort(function(a,b){
    var ad = a.deadline?new Date(a.deadline):new Date(9999,0,1);
    var bd = b.deadline?new Date(b.deadline):new Date(9999,0,1);
    return ad-bd;
  });
  var completed = filtered.filter(function(i){return i.status==="completed";});
  var failed    = filtered.filter(function(i){return i.status==="failed";});

  var countLabel = goals.length===0?"No goals":active.length+" active"+(completed.length>0?", "+completed.length+" done":"")+(failed.length>0?", "+failed.length+" failed":"");

  return (
    <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
      <ScreenHeader title="Goals" col={CAT.goal} count={countLabel} filter={filter} filters={filters} setFilter={setFilter} onAdd={props.onAdd}/>
      <div style={{flex:1,overflow:"auto",padding:"12px 14px 80px"}}>
        {!goals.length && <EmptyState icon="🎯" title="No goals yet" sub="Set a goal and track your progress" onAdd={props.onAdd} col={CAT.goal}/>}
        {active.map(function(item){return <GoalCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen} selDS={today}/>;}) }
        {completed.length>0 && <SectionLabel label="COMPLETED"/>}
        {completed.map(function(item){return <GoalCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen} selDS={today}/>;}) }
        {failed.length>0 && <SectionLabel label="FAILED"/>}
        {failed.map(function(item){return <GoalCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen} selDS={today}/>;}) }
      </div>
    </div>
  );
}


function HabitsScreen(props) {
  var today  = todayDS();
  var habits = props.items.filter(function(i){return i.type==="habit";});
  var active = habits.filter(function(i){return i.status==="active";});
  var failed = habits.filter(function(i){return i.status==="failed";});

  var doneToday = active.filter(function(i){return getOcc(i,today).done;}).length;
  var countLabel = habits.length===0?"No habits":doneToday+"/"+active.length+" done today"+(failed.length>0?", "+failed.length+" failed":"");

  return (
    <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
      <ScreenHeader title="Habits" col={CAT.habit} count={countLabel} filter="all" filters={[]} setFilter={function(){}} onAdd={props.onAdd}/>
      <div style={{flex:1,overflow:"auto",padding:"12px 14px 80px"}}>
        {!habits.length && <EmptyState icon="🔥" title="No habits yet" sub="Build your first daily routine" onAdd={props.onAdd} col={CAT.habit}/>}
        {active.map(function(item){return <HabitCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen} selDS={today}/>;}) }
        {failed.length>0 && <SectionLabel label="FAILED"/>}
        {failed.map(function(item){return <HabitCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen} selDS={today}/>;}) }
      </div>
    </div>
  );
}


function TasksScreen(props) {
  var now     = new Date();
  var today   = todayDS();
  var [filter, setFilter] = useState("all");
  var tasks   = props.items.filter(function(i){return i.type==="task";});
  var filters = [{k:"active",l:"Active"},{k:"overdue",l:"Overdue"},{k:"completed",l:"Completed"},{k:"failed",l:"Failed"}];

  var filtered = tasks.filter(function(i){
    if(filter==="active")    return i.status==="active" && !(i.deadline && new Date(i.deadline)<now);
    if(filter==="overdue")   return i.status==="active" && i.deadline && new Date(i.deadline)<now;
    if(filter==="completed") return i.status==="completed";
    if(filter==="failed")    return i.status==="failed";
    return true;
  });

  var overdue = filtered.filter(function(i){
    return i.status==="active" && i.deadline && new Date(i.deadline)<now;
  }).sort(function(a,b){return new Date(a.deadline)-new Date(b.deadline);});

  var active = filtered.filter(function(i){
    return i.status==="active" && !(i.deadline && new Date(i.deadline)<now);
  }).sort(function(a,b){
    var ad = a.deadline?new Date(a.deadline):new Date(9999,0,1);
    var bd = b.deadline?new Date(b.deadline):new Date(9999,0,1);
    return ad-bd;
  });

  var done   = filtered.filter(function(i){return i.status==="completed";});
  var failed = filtered.filter(function(i){return i.status==="failed";});

  var overdueCount = tasks.filter(function(i){return i.status==="active"&&i.deadline&&new Date(i.deadline)<now;}).length;
  var activeCount  = tasks.filter(function(i){return i.status==="active"&&!(i.deadline&&new Date(i.deadline)<now);}).length;
  var countLabel   = tasks.length===0?"No tasks":(overdueCount>0?overdueCount+" overdue, ":"")+activeCount+" active";

  return (
    <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
      <ScreenHeader title="Tasks" col={CAT.task} count={countLabel} filter={filter} filters={filters} setFilter={setFilter} onAdd={props.onAdd}/>
      <div style={{flex:1,overflow:"auto",padding:"12px 14px 80px"}}>
        {!tasks.length && <EmptyState icon={"📌"} title="No tasks yet" sub="Add tasks with deadlines to stay on track" onAdd={props.onAdd} col={CAT.task}/>}
        {overdue.length>0 && <SectionLabel label={"OVERDUE ("+overdue.length+")"}/>}
        {overdue.map(function(item){return <TaskCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen}/>;}) }
        {active.length>0 && (overdue.length>0?<SectionLabel label="UPCOMING"/>:null)}
        {active.map(function(item){return <TaskCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen}/>;}) }
        {done.length>0 && <SectionLabel label="COMPLETED"/>}
        {done.map(function(item){return <TaskCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen}/>;}) }
        {failed.length>0 && <SectionLabel label="FAILED"/>}
        {failed.map(function(item){return <TaskCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen}/>;}) }
      </div>
    </div>
  );
}


function EventsScreen(props) {
  var now     = new Date();
  var [filter, setFilter] = useState("all");
  var events  = props.items.filter(function(i){return i.type==="event";});
  var filters = [{k:"upcoming",l:"Upcoming"},{k:"past",l:"Past"},{k:"cancelled",l:"Cancelled"}];

  var filtered = events.filter(function(i){
    if(filter==="upcoming")  { var s=i.startDate?new Date(i.startDate):null; return s&&s>now; }
    if(filter==="past")      { var s2=i.startDate?new Date(i.startDate):null; return s2&&s2<=now&&i.status!=="cancelled"; }
    if(filter==="cancelled") return i.status==="cancelled";
    return i.status!=="cancelled";
  });

  var live     = filtered.filter(function(i){var s=i.startDate?new Date(i.startDate):null;var e=i.endDate?new Date(i.endDate):null;return s&&e&&s<=now&&e>=now;});
  var upcoming = filtered.filter(function(i){var s=i.startDate?new Date(i.startDate):null;var e=i.endDate?new Date(i.endDate):null;var lv=s&&e&&s<=now&&e>=now;return s&&s>now&&!lv;}).sort(function(a,b){return new Date(a.startDate)-new Date(b.startDate);});
  var past     = filtered.filter(function(i){var s=i.startDate?new Date(i.startDate):null;var e=i.endDate?new Date(i.endDate):null;var lv=s&&e&&s<=now&&e>=now;return (!s||(s<=now&&!lv));}).sort(function(a,b){return new Date(b.startDate)-new Date(a.startDate);});
  var cancelled = events.filter(function(i){return i.status==="cancelled";});

  var countLabel = events.length===0?"No events":upcoming.length+" upcoming"+(live.length>0?", "+live.length+" live":"");

  return (
    <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
      <ScreenHeader title="Events" col={CAT.event} count={countLabel} filter={filter} filters={filters} setFilter={setFilter} onAdd={props.onAdd}/>
      <div style={{flex:1,overflow:"auto",padding:"12px 14px 80px"}}>
        {!events.length && <EmptyState icon={"🗓"} title="No events yet" sub="Track meetings and appointments" onAdd={props.onAdd} col={CAT.event}/>}
        {live.length>0 && filter==="all" && <SectionLabel label="HAPPENING NOW"/>}
        {live.length>0 && filter==="all" && live.map(function(item){return <EventCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen}/>;}) }
        {upcoming.length>0 && <SectionLabel label="UPCOMING"/>}
        {upcoming.map(function(item){return <EventCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen}/>;}) }
        {past.length>0 && filter!=="upcoming" && <SectionLabel label="PAST"/>}
        {filter!=="upcoming" && past.map(function(item){return <EventCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen}/>;}) }
        {(filter==="cancelled"||filter==="all") && cancelled.length>0 && <SectionLabel label="CANCELLED"/>}
        {(filter==="cancelled"||filter==="all") && cancelled.map(function(item){return <EventCard key={item.id} item={item} setItems={props.setItems} onOpen={props.onOpen}/>;}) }
      </div>
    </div>
  );
}



// ─────────────────────────────────────────────────────────────────────────────
// NAV BAR — Calendar · Events · Tasks · Habits · Goals
// ─────────────────────────────────────────────────────────────────────────────
function NavBar(props) {
  var items   = props.items || [];
  var today   = todayDS();
  var now     = new Date();

  // Badge counts
  var overdueCount  = items.filter(function(i){return i.type==="task"&&i.status==="active"&&i.deadline&&new Date(i.deadline)<now;}).length;
  var habitsActive  = items.filter(function(i){return i.type==="habit"&&i.status==="active";});
  var habitsDone    = habitsActive.filter(function(i){return getOcc(i,today).done;}).length;
  var habitsTotal   = habitsActive.length;

  var badges = {
    tasks:  overdueCount > 0 ? String(overdueCount) : null,
    habits: habitsTotal > 0  ? habitsDone+"/"+habitsTotal : null,
  };

  var tabs = [
    {k:"calendar", l:"Calendar", e:"📅", c:CAT.calendar},
    {k:"events",   l:"Events",   e:"\uD83D\uDDD3\uFE0F", c:CAT.event},
    {k:"tasks",    l:"Tasks",    e:"\uD83D\uDCCC", c:CAT.task},
    {k:"habits",   l:"Habits",   e:"🔥", c:CAT.habit},
    {k:"goals",    l:"Goals",    e:"🎯", c:CAT.goal},
  ];
  return (
    <div style={{display:"flex",background:SURF,borderTop:"1px solid "+BDR,flexShrink:0,paddingBottom:4}}>
      {tabs.map(function(t){
        var on    = props.screen===t.k;
        var badge = badges[t.k];
        var badgeCol = t.k==="tasks" ? "#ff6b6b" : CAT.habit;
        return (
          <button key={t.k} onClick={function(){props.setScreen(t.k);}} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"10px 4px 6px",border:"none",background:"transparent",cursor:"pointer",fontFamily:"inherit"}}>
            <div style={{position:"relative",display:"flex",flexDirection:"column",alignItems:"center",padding:"5px 10px 4px",borderRadius:12,background:on?t.c+"18":"transparent"}}>
              <span style={{fontSize:20,lineHeight:1,marginBottom:2,opacity:on?1:0.45}}>{t.e}</span>
              <span style={{fontSize:9,fontWeight:700,color:on?t.c:MUTED,letterSpacing:0.3}}>{t.l}</span>
              {badge && (
                <div style={{position:"absolute",top:-4,right:-6,background:badgeCol,borderRadius:10,minWidth:16,height:16,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 4px",boxSizing:"border-box"}}>
                  <span style={{fontSize:8,fontWeight:800,color:"#fff",lineHeight:1}}>{badge}</span>
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SCREEN HEADER
// ─────────────────────────────────────────────────────────────────────────────
function Header(props) {
  var filterDots = [
    {k:"event", c:CAT.event},
    {k:"task",  c:CAT.task},
    {k:"habit", c:CAT.habit},
    {k:"goal",  c:CAT.goal},
  ];
  return (
    <div style={{padding:"14px 16px 12px",background:SURF,borderBottom:"1px solid "+BDR,flexShrink:0}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:22,fontWeight:700,color:TXT}}>{props.title}</div>
          {props.calFilters ? (
            <div style={{display:"flex",gap:14,marginTop:7,alignItems:"center"}}>
              {filterDots.map(function(ft){
                var on = props.calFilters[ft.k];
                return (
                  <button key={ft.k} onClick={function(){
                    var next = Object.assign({}, props.calFilters);
                    next[ft.k] = !next[ft.k];
                    props.setCalFilters(next);
                  }} style={{
                    width:16,height:16,borderRadius:"50%",border:"none",
                    cursor:"pointer",padding:0,flexShrink:0,
                    background:on?ft.c:MUTED+"44",
                    boxShadow:on?"0 0 0 4px "+ft.c+"33":"none",
                    transition:"all 0.15s",
                  }}/>
                );
              })}
              <span style={{fontSize:10,color:MUTED,marginLeft:2}}>
                {Object.keys(props.calFilters).filter(function(k){return props.calFilters[k];}).length===4?"All":"Filtered"}
              </span>
            </div>
          ) : (
            props.sub && <div style={{fontSize:11,color:MUTED,marginTop:2}}>{props.sub}</div>
          )}
        </div>
        <button onClick={props.onAdd} style={{background:props.col||ACC,border:"none",borderRadius:14,padding:"7px 16px",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>+ Add</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SEED DATA
// ─────────────────────────────────────────────────────────────────────────────
function makeSeeds() {
  function ds(offsetDays) {
    var d = new Date(); d.setDate(d.getDate()+offsetDays); return d;
  }
  function pastLog(n) {
    var log = [];
    for(var i=n; i>=1; i--) {
      var d = new Date(); d.setDate(d.getDate()-i);
      log.push(toDS(d));
    }
    return log;
  }
  function makeOccLog(dates, value) {
    var log = {};
    dates.forEach(function(d){ log[d] = {value:value||1, done:true, status:"done", notes:""}; });
    return log;
  }
  return [
    // Goals
    {id:1,type:"goal",title:"Run a 5K",emoji:"🏃",bgColor:"#0d1f3c",trackingType:"numeric",targetValue:5,unit:"km",resetMode:"cumulative",status:"active",priority:"high",why:"Build endurance",deadline:ds(18),createdAt:ds(-30),subtasks:[],occurrenceLog:makeOccLog(pastLog(4),1),tags:["fitness","health"],notes:"",reminders:[],completedAt:null,failedAt:null},
    // Habits
    {id:5,type:"habit",title:"Morning Meditation",emoji:"🧘",bgColor:"#1e0d30",trackingType:"streak",frequency:"daily",status:"active",occurrenceLog:makeOccLog(pastLog(6),1),milestones:[],tags:["wellness"],notes:"",reminders:[],failedAt:null,createdAt:ds(-90)},
    // Tasks
    {id:9,type:"task",title:"Submit Q2 Report",emoji:"📊",bgColor:"#0d1f3c",priority:"urgent",status:"active",deadline:ds(1),tags:["work"],notes:"Include revenue breakdown",reminders:[],createdAt:ds(-3),completedAt:null,failedAt:null},
    // Events
    {id:13,type:"event",title:"Team standup",emoji:"💼",bgColor:"#0d1f3c",allDay:false,startDate:new Date(Date.now()-25*60000),startTime:"",endDate:new Date(Date.now()+35*60000),endTime:"",location:"Zoom",tags:["work"],notes:"Sprint planning",reminders:[],status:"upcoming",createdAt:new Date()},
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
// APP
// ─────────────────────────────────────────────────────────────────────────────

// ─── Task Detail View ─────────────────────────────────────────────────────────
function TaskDetailView(props) {
  var item     = props.item;
  var col      = CAT.task;
  var today    = todayDS();
  var isDone   = item.status === "completed";
  var isFail   = item.status === "failed";
  var isActive = !isDone && !isFail;
  var hasRecur = item.recurrence && item.recurrence.freq && item.recurrence.freq!=="none";
  var [tab,       setTab]       = useState("detail");
  var [editOpen,  setEditOpen]  = useState(false);
  var [deleteOpen,setDeleteOpen]= useState(false);
  var [cancelOpen,setCancelOpen]= useState(false);
  var [selDSState, setSelDSState] = useState(props.selDS||today);
  var selDS    = selDSState;
  var selOcc   = getOcc(item, selDS);
  var occStatus = selOcc.status;
  var [occNote,   setOccNote]   = useState(selOcc.notes||"");
  var [editingNote,setEditingNote] = useState(false);

  function saveOccNote() {
    props.setItems(function(prev){return setOcc(prev, item.id, selDS, {notes:occNote});});
    setEditingNote(false);
  }
  function markOccDone() {
    props.setItems(function(prev){return setOcc(prev, item.id, selDS, {done:true, status:"done", value:1});});
  }
  function markOccFailed() {
    props.setItems(function(prev){return setOcc(prev, item.id, selDS, {done:false, status:"failed", value:0});});
  }
  function clearOcc() {
    props.setItems(function(prev){
      return prev.map(function(x){
        if(x.id!==item.id) return x;
        var log = Object.assign({}, x.occurrenceLog||{});
        delete log[selDS];
        return Object.assign({},x,{occurrenceLog:log});
      });
    });
  }

  var now         = new Date();
  var dl          = fmtDeadline(item.deadline);
  var pri         = priCfg(item.priority);
  var daysElapsed = item.createdAt ? Math.floor((now - new Date(item.createdAt)) / 86400000) : 0;
  var daysLeft    = item.deadline  ? Math.ceil((new Date(item.deadline) - now) / 86400000)   : null;
  var isOverdue   = daysLeft !== null && daysLeft < 0 && isActive;

  function markDone() {
    props.setItems(function(p){return p.map(function(x){return x.id===item.id?Object.assign({},x,{status:"completed",completedAt:new Date()}):x;});});
  }
  function markFail() {
    props.setItems(function(p){return p.map(function(x){return x.id===item.id?Object.assign({},x,{status:"failed",failedAt:new Date()}):x;});});
  }
  function undo() {
    props.setItems(function(p){return p.map(function(x){return x.id===item.id?Object.assign({},x,{status:"active",completedAt:null,failedAt:null}):x;});});
  }
  function saveEdit(updated) {
    props.setItems(function(p){return p.map(function(x){return x.id===updated.id?updated:x;});});
    setSelDSState(todayDS());
    setEditOpen(false);
  }
  var occNavDates = (function(){
    if(!hasRecur) return [];
    var base = new Date(selDS+"T00:00:00");
    var from = new Date(base); from.setFullYear(from.getFullYear()-1);
    var to   = new Date(base); to.setFullYear(to.getFullYear()+1);
    var dates = getRecurDates(item, toDS(from), toDS(to));
    // Also include any logged dates not in recurrence (manual entries)
    var logged = Object.keys(item.occurrenceLog||{});
    logged.forEach(function(d){ if(dates.indexOf(d)===-1) dates.push(d); });
    return dates.sort();
  })();
  var occNavIdx  = occNavDates.indexOf(selDS);
  var prevOccDS  = occNavIdx > 0 ? occNavDates[occNavIdx-1] : null;
  var nextOccDS  = occNavIdx >= 0 && occNavIdx < occNavDates.length-1 ? occNavDates[occNavIdx+1] : null;

  var headerBg  = isOverdue ? "#ff6b6b10" : isDone ? "#4dff9108" : col+"12";
  var headerBrd = isOverdue ? "#ff6b6b22" : isDone ? "#4dff9122" : col+"22";

  var detailSwipe = useSwipe({
    onDown:  function(){ props.onClose(); },
    onLeft:  function(){ nextOccDS&&setSelDSState(nextOccDS); },
    onRight: function(){ prevOccDS&&setSelDSState(prevOccDS); },
  });

  return (

    <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,background:BG,zIndex:200,display:"flex",flexDirection:"column",maxWidth:480,margin:"0 auto",overflow:"hidden"}}
      onTouchStart={detailSwipe.onTouchStart} onTouchMove={detailSwipe.onTouchMove} onTouchEnd={detailSwipe.onTouchEnd}>

      {/* Top bar */}
      <div style={{background:headerBg,borderBottom:"1px solid "+headerBrd,flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:12,padding:"14px 16px 12px"}}>
          <button onClick={props.onClose} style={{background:"none",border:"none",color:MUTED,fontSize:22,cursor:"pointer",lineHeight:1,padding:"0 6px 0 0",fontFamily:"inherit"}}>{"<"}</button>
          <div style={{width:38,height:38,borderRadius:10,background:isDone?"#4dff9118":isFail?"#ff6b6b18":col+"22",border:"1.5px solid "+(isDone?"#4dff9144":isFail?"#ff6b6b44":col+"55"),display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{item.emoji||"+"}</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:17,fontWeight:700,color:isDone||isFail?MUTED:TXT,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",textDecoration:isDone||isFail?"line-through":"none"}}>{item.title}</div>
            {hasRecur && <div style={{fontSize:11,color:col,marginTop:1,fontWeight:700}}>{"Repeating task"}</div>}
            {!hasRecur && isActive && dl && <div style={{fontSize:11,color:dl.c,marginTop:1,fontWeight:700}}>{dl.l}</div>}
            {isDone && item.completedAt && <div style={{fontSize:11,color:"#4dff91",marginTop:1}}>{"Completed "+fmtShort(new Date(item.completedAt))}</div>}
            {isFail && item.failedAt   && <div style={{fontSize:11,color:"#ff6b6b88",marginTop:1}}>{"Failed "+fmtShort(new Date(item.failedAt))}</div>}
          </div>
          <button onClick={function(){setEditOpen(true);}} style={{background:col+"20",border:"1px solid "+col+"44",borderRadius:8,color:col,fontSize:12,fontWeight:700,cursor:"pointer",padding:"6px 14px",fontFamily:"inherit",flexShrink:0}}>Edit</button>
        </div>
        <div style={{display:"flex",borderTop:"1px solid "+BDR}}>
          {[{k:"detail",l:"Detail"},{k:"stats",l:"Statistics"}].map(function(t){
            var on = tab===t.k;
            return (
              <button key={t.k} onClick={function(){setTab(t.k);}} style={{flex:1,padding:"10px 0",background:"transparent",border:"none",cursor:"pointer",fontFamily:"inherit",fontSize:13,fontWeight:on?700:400,color:on?col:MUTED,borderBottom:on?"2px solid "+col:"2px solid transparent"}}>
                {t.l}
              </button>
            );
          })}
        </div>
      </div>

      {/* Occurrence banner — recurring items only */}
      {hasRecur && <OccurrenceBanner item={item} selDS={selDS} col={col}
        onPrev={prevOccDS?function(){setSelDSState(prevOccDS);setOccNote(getOcc(item,prevOccDS).notes||"");}:null}
        onNext={nextOccDS?function(){setSelDSState(nextOccDS);setOccNote(getOcc(item,nextOccDS).notes||"");}:null}/>}

      {/* Detail tab */}
      {tab==="detail" && (
        <div style={{flex:1,overflow:"auto",padding:"20px 16px 110px"}}>

          {/* Status chips */}
          <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:16}}>
            <span style={{fontSize:11,fontWeight:700,color:col,background:col+"20",padding:"4px 10px",borderRadius:6,border:"1px solid "+col+"44"}}>Task</span>
            {item.priority && item.priority!=="none" && (
              <span style={{fontSize:11,fontWeight:700,color:pri.c,background:pri.c+"18",padding:"4px 10px",borderRadius:6,border:"1px solid "+pri.c+"33"}}>{pri.l}</span>
            )}
            {isDone && <span style={{fontSize:11,fontWeight:700,color:"#4dff91",background:"#4dff9120",padding:"4px 10px",borderRadius:6,border:"1px solid #4dff9144"}}>Complete</span>}
            {isFail && <span style={{fontSize:11,fontWeight:700,color:"#ff6b6b",background:"#ff6b6b20",padding:"4px 10px",borderRadius:6,border:"1px solid #ff6b6b44"}}>Failed</span>}
            {isOverdue && <span style={{fontSize:11,fontWeight:700,color:"#ff6b6b",background:"#ff6b6b20",padding:"4px 10px",borderRadius:6,border:"1px solid #ff6b6b44"}}>Overdue</span>}
          </div>

          {/* Deadline hero */}
          {item.deadline && (
            <div style={{background:isOverdue?"#ff6b6b0a":SURF2,borderRadius:14,border:"1px solid "+(isOverdue?"#ff6b6b33":col+"33"),padding:"18px 20px",marginBottom:16}}>
              <div style={{display:"flex",alignItems:"center",gap:16}}>
                <div style={{textAlign:"center",minWidth:56}}>
                  <div style={{fontSize:38,fontWeight:700,color:isDone?"#4dff91":isOverdue?"#ff6b6b":col,lineHeight:1}}>
                    {isDone?"v":isFail?"x":isOverdue?"!":daysLeft===0?"0":String(Math.abs(daysLeft))}
                  </div>
                  <div style={{fontSize:10,fontWeight:700,color:isDone?"#4dff91":isOverdue?"#ff6b6b":MUTED,marginTop:4}}>
                    {isDone?"DONE":isFail?"FAIL":isOverdue?"OVERDUE":daysLeft===0?"TODAY":daysLeft===1?"TOMORROW":"DAYS LEFT"}
                  </div>
                </div>
                <div style={{flex:1,borderLeft:"1px solid "+BDR,paddingLeft:16}}>
                  <div style={{fontSize:15,fontWeight:700,color:isDone||isFail?MUTED:TXT}}>{fmtShort(new Date(item.deadline))}</div>
                  {isActive && dl && <div style={{fontSize:12,color:dl.c,marginTop:4,fontWeight:isOverdue?700:400}}>{dl.l}</div>}
                </div>
              </div>
            </div>
          )}

          {/* Info table */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
            {[
              daysElapsed !== null ? {label:"Open for",  val:daysElapsed+"d"}                                          : null,
              item.createdAt      ? {label:"Created",    val:fmtShort(new Date(item.createdAt||Date.now()))}                       : null,
              isDone && item.completedAt ? {label:"Completed", val:fmtShort(new Date(item.completedAt)), c:"#4dff91"} : null,
              isFail && item.failedAt   ? {label:"Failed",     val:fmtShort(new Date(item.failedAt)),    c:"#ff6b6b"} : null,
            ].filter(function(r){return r!==null;}).map(function(row, ri, arr){
              return (
                <div key={row.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:ri<arr.length-1?"1px solid "+BDR:"none"}}>
                  <span style={{fontSize:13,color:MUTED}}>{row.label}</span>
                  <span style={{fontSize:13,fontWeight:600,color:row.c||TXT}}>{row.val}</span>
                </div>
              );
            })}
          </div>

          {/* Tags */}
          {item.tags && item.tags.length > 0 && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,marginBottom:10}}>TAGS</div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {item.tags.map(function(t){
                  return <span key={t} style={{fontSize:12,color:col+"cc",fontWeight:600}}>{"#"+t.charAt(0).toUpperCase()+t.slice(1)}</span>;
                })}
              </div>
            </div>
          )}

          {/* Item notes (description) */}
          {item.notes ? (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,marginBottom:8}}>DESCRIPTION</div>
              <div style={{fontSize:13,color:TXT,lineHeight:1.6,whiteSpace:"pre-wrap"}}>{item.notes}</div>
            </div>
          ) : null}

          {/* Occurrence note for selected day */}
          {hasRecur && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8}}>
                  {"NOTE — "+(function(){var d=new Date(selDS+"T00:00:00");var M=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];return M[d.getMonth()]+" "+d.getDate();})()}
                </div>
                <button onClick={function(){setEditingNote(!editingNote);}} style={{background:"none",border:"none",color:ACC,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{editingNote?"Cancel":"Edit"}</button>
              </div>
              {editingNote ? (
                <>
                  <textarea value={occNote} onChange={function(e){setOccNote(e.target.value);}} rows={3}
                    placeholder="Note for this occurrence..."
                    style={{width:"100%",background:SURF3,border:"1px solid "+BDR,borderRadius:8,padding:"8px 10px",color:TXT,fontSize:13,fontFamily:"inherit",outline:"none",resize:"vertical",boxSizing:"border-box"}}/>
                  <button onClick={saveOccNote} style={{marginTop:8,padding:"8px 16px",background:ACC,border:"none",borderRadius:8,color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Save</button>
                </>
              ) : (
                <div style={{fontSize:13,color:selOcc.notes?TXT:MUTED,lineHeight:1.6,fontStyle:selOcc.notes?"normal":"italic"}}>
                  {selOcc.notes||"No note for this day"}
                </div>
              )}
            </div>
          )}

          {/* Occurrence status for recurring tasks */}
          {hasRecur && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,marginBottom:12}}>
                {"THIS OCCURRENCE — "+(function(){var d=new Date(selDS+"T00:00:00");var M=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];return M[d.getMonth()]+" "+d.getDate()+", "+d.getFullYear();})()}
              </div>
              <div style={{display:"flex",gap:8}}>
                <button onClick={markOccDone} style={{flex:1,padding:"10px 0",background:occStatus==="done"?"#4dff9120":"transparent",border:"2px solid "+(occStatus==="done"?"#4dff91":"#4dff9133"),borderRadius:10,color:"#4dff91",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                  {occStatus==="done"?"v Done":"Mark Done"}
                </button>
                <button onClick={markOccFailed} style={{flex:1,padding:"10px 0",background:occStatus==="failed"?"#ff6b6b18":"transparent",border:"2px solid "+(occStatus==="failed"?"#ff6b6b":"#ff6b6b33"),borderRadius:10,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                  {occStatus==="failed"?"x Failed":"Mark Failed"}
                </button>
                {occStatus && <button onClick={clearOcc} style={{padding:"10px 12px",background:SURF3,border:"1px solid "+BDR,borderRadius:10,color:MUTED,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>Clear</button>}
              </div>
            </div>
          )}

        </div>
      )}

      {/* Stats tab */}
      {tab==="stats" && (
        <div style={{flex:1,overflow:"auto",padding:"20px 16px 120px"}}>

          {/* Occurrence history for recurring */}
          {hasRecur && <div style={{marginBottom:16}}><OccurrenceHistory item={item} col={col} unit={item.unit||""} onOpen={function(ds){setSelDSState(ds);setOccNote(getOcc(item,ds).notes||"");setTab("detail");}}/></div>}

          {/* Status summary */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px",marginBottom:16}}>
            <div style={{fontSize:12,fontWeight:700,color:MUTED,background:SURF3,padding:"3px 10px",borderRadius:20,border:"1px solid "+BDR,display:"inline-block",marginBottom:14}}>Status</div>
            <div style={{display:"flex"}}>
              <div style={{flex:1,textAlign:"center",paddingRight:16,borderRight:"1px solid "+BDR}}>
                <div style={{fontSize:11,color:MUTED,marginBottom:6}}>State</div>
                <div style={{fontSize:18,fontWeight:700,color:isDone?"#4dff91":isFail?"#ff6b6b":isOverdue?"#ffaa4d":col,lineHeight:1.2}}>
                  {isDone?"Complete":isFail?"Failed":isOverdue?"Overdue":"Active"}
                </div>
              </div>
              <div style={{flex:1,textAlign:"center",paddingLeft:16}}>
                <div style={{fontSize:11,color:MUTED,marginBottom:6}}>Days open</div>
                <div style={{fontSize:32,fontWeight:700,color:MUTED,lineHeight:1}}>{daysElapsed !== null ? daysElapsed : "--"}</div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px"}}>
            <div style={{fontSize:12,fontWeight:700,color:MUTED,background:SURF3,padding:"3px 10px",borderRadius:20,border:"1px solid "+BDR,display:"inline-block",marginBottom:14}}>Timeline</div>
            {[
              item.createdAt ? {label:"Created",   val:fmtShort(new Date(item.createdAt))} : null,
              item.deadline  ? {label:"Deadline",  val:fmtShort(new Date(item.deadline)),  c:isOverdue?"#ff6b6b":dl?dl.c:col} : null,
              isDone && item.completedAt ? {label:"Completed", val:fmtShort(new Date(item.completedAt)), c:"#4dff91"} : null,
              isFail && item.failedAt   ? {label:"Failed",     val:fmtShort(new Date(item.failedAt)),    c:"#ff6b6b"} : null,
              daysLeft !== null && isActive ? {label:"Days left", val:daysLeft<0?"Overdue":daysLeft===0?"Today":daysLeft+"d", c:daysLeft<0?"#ff6b6b":daysLeft<=3?"#ffaa4d":col} : null,
            ].filter(function(r){return r!==null;}).map(function(row, ri, arr){
              return (
                <div key={row.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 0",borderBottom:ri<arr.length-1?"1px solid "+BDR:"none"}}>
                  <span style={{fontSize:14,color:TXT}}>{row.label}</span>
                  <span style={{fontSize:14,fontWeight:700,color:row.c||col}}>{row.val}</span>
                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* Bottom action bar */}
      {tab==="detail" && (
        <div style={{position:"absolute",bottom:0,left:0,right:0,maxWidth:480,margin:"0 auto",background:SURF,borderTop:"1px solid "+BDR,padding:"10px 16px 28px",display:"flex",gap:8,flexWrap:"wrap"}}>
          {isActive && (
            <>
              <button onClick={markDone} style={{flex:2,padding:"12px 0",background:"#4dff9120",border:"2px solid #4dff9155",borderRadius:12,color:"#4dff91",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Complete</button>
              <button onClick={markFail} style={{flex:1,padding:"12px 0",background:"#ff6b6b10",border:"1px solid #ff6b6b33",borderRadius:12,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Fail</button>
            </>
          )}
          {!isActive && (
            <button onClick={undo} style={{flex:2,padding:"12px 0",background:SURF2,border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Undo</button>
          )}
          {hasRecur ? (
            <button onClick={function(){setCancelOpen(true);}} style={{flex:1,padding:"12px 0",background:"#ff6b6b10",border:"1px solid #ff6b6b33",borderRadius:12,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Cancel Series</button>
          ) : (
            <button onClick={function(){setDeleteOpen(true);}} style={{padding:"12px 14px",background:SURF2,border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Delete</button>
          )}
        </div>
      )}

      {/* Delete confirm */}
      {deleteOpen && <DeleteConfirm onConfirm={props.onDelete} onClose={function(){setDeleteOpen(false);}} label="task"/>}

      {/* Cancel sheet for recurring */}
      {cancelOpen && <CancelSheet item={item} onCancel={props.onCancel} onClose={function(){setCancelOpen(false);}}/>}

      {editOpen && (
        <AddTaskModal initialItem={item} onClose={function(){setEditOpen(false);}} onSave={saveEdit} onDelete={function(){props.onDelete&&props.onDelete();props.onClose();}}/>
      )}
    </div>
  );
}


// ─── Event Detail View ────────────────────────────────────────────────────────
function EventDetailView(props) {
  var item   = props.item;
  var col    = CAT.event;
  var today  = todayDS();
  var hasRecur   = item.recurrence && item.recurrence.freq && item.recurrence.freq!=="none";
  var [tab,       setTab]       = useState("detail");
  var [editOpen,  setEditOpen]  = useState(false);
  var [deleteOpen,setDeleteOpen]= useState(false);
  var [cancelOpen,setCancelOpen]= useState(false);
  var [selDSState, setSelDSState] = useState(props.selDS||today);
  var selDS  = selDSState;
  var selOcc = getOcc(item, selDS);
  var [occNote,   setOccNote]   = useState(selOcc.notes||"");
  var [editingNote,setEditingNote] = useState(false);

  function saveOccNote() {
    props.setItems(function(prev){return setOcc(prev, item.id, selDS, {notes:occNote});});
    setEditingNote(false);
  }

  // Occurrence navigation
  var occNavDates = (function(){
    if(!hasRecur) return [];
    var base = new Date(selDS+"T00:00:00");
    var from = new Date(base); from.setFullYear(from.getFullYear()-1);
    var to   = new Date(base); to.setFullYear(to.getFullYear()+1);
    var dates = getRecurDates(item, toDS(from), toDS(to));
    var logged = Object.keys(item.occurrenceLog||{});
    logged.forEach(function(d){ if(dates.indexOf(d)===-1) dates.push(d); });
    return dates.sort();
  })();
  var occNavIdx = occNavDates.indexOf(selDS);
  var prevOccDS = occNavIdx > 0 ? occNavDates[occNavIdx-1] : null;
  var nextOccDS = occNavIdx >= 0 && occNavIdx < occNavDates.length-1 ? occNavDates[occNavIdx+1] : null;

  var now      = new Date();
  var startD   = item.startDate ? new Date(item.startDate) : null;
  var endD     = item.endDate   ? new Date(item.endDate)   : null;
  var happening = startD && endD && startD <= now && endD >= now;
  var isPast    = startD && startD < now && !happening;
  var upcoming  = startD && startD > now;

  var durationMin = startD && endD ? Math.round((endD - startD) / 60000) : null;
  var durLabel = null;
  if(durationMin) {
    if(durationMin < 60)          durLabel = durationMin+"m";
    else if(durationMin % 60 === 0) durLabel = (durationMin/60)+"h";
    else                          durLabel = Math.floor(durationMin/60)+"h "+durationMin%60+"m";
  }

  var progressPct = happening && durationMin ? Math.min(100, Math.round(((now-startD)/(endD-startD))*100)) : 0;
  var minsUntil   = upcoming && startD ? Math.round((startD - now) / 60000) : null;

  var countdown = null;
  var countdownCol = col;
  if(happening)            { countdown = "Happening now"; countdownCol = "#4dff91"; }
  else if(minsUntil !== null) {
    if(minsUntil < 60)       { countdown = "In "+minsUntil+"m";                       countdownCol = minsUntil<15?"#ffaa4d":col; }
    else if(minsUntil < 1440){ countdown = "In "+Math.round(minsUntil/60)+"h";        countdownCol = col; }
    else                     { countdown = Math.ceil(minsUntil/1440)+"d away";        countdownCol = MUTED; }
  } else if(isPast)          { countdown = "Past";                                    countdownCol = MUTED; }

  function saveEdit(updated) {
    props.setItems(function(p){return p.map(function(x){return x.id===updated.id?updated:x;});});
    setSelDSState(todayDS());
    setEditOpen(false);
  }

  var headerBg  = happening ? "#4dff9108" : isPast ? "transparent" : col+"12";
  var headerBrd = happening ? "#4dff9122" : isPast ? BDR           : col+"22";

  var detailSwipe = useSwipe({
    onDown:  function(){ props.onClose(); },
    onLeft:  function(){ nextOccDS&&setSelDSState(nextOccDS); },
    onRight: function(){ prevOccDS&&setSelDSState(prevOccDS); },
  });

  return (

    <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,background:BG,zIndex:200,display:"flex",flexDirection:"column",maxWidth:480,margin:"0 auto",overflow:"hidden"}}
      onTouchStart={detailSwipe.onTouchStart} onTouchMove={detailSwipe.onTouchMove} onTouchEnd={detailSwipe.onTouchEnd}>

      {/* Top bar */}
      <div style={{background:headerBg,borderBottom:"1px solid "+headerBrd,flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:12,padding:"14px 16px 12px"}}>
          <button onClick={props.onClose} style={{background:"none",border:"none",color:MUTED,fontSize:22,cursor:"pointer",lineHeight:1,padding:"0 6px 0 0",fontFamily:"inherit"}}>{"<"}</button>
          <div style={{width:38,height:38,borderRadius:10,background:happening?"#4dff9118":isPast?SURF3:col+"22",border:"1.5px solid "+(happening?"#4dff9144":isPast?BDR:col+"55"),display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{item.emoji||"+"}</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:17,fontWeight:700,color:isPast?MUTED:TXT,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item.title}</div>
            {hasRecur && <div style={{fontSize:11,fontWeight:700,color:col,marginTop:1}}>{"Repeating event"}</div>}
            {!hasRecur && countdown && <div style={{fontSize:11,fontWeight:700,color:countdownCol,marginTop:1}}>{countdown}</div>}
          </div>
          <button onClick={function(){setEditOpen(true);}} style={{background:col+"20",border:"1px solid "+col+"44",borderRadius:8,color:col,fontSize:12,fontWeight:700,cursor:"pointer",padding:"6px 14px",fontFamily:"inherit",flexShrink:0}}>Edit</button>
        </div>
        {happening && (
          <div style={{height:3,background:BDR}}>
            <div style={{height:"100%",background:"#4dff91",width:progressPct+"%",transition:"width 1s"}}/>
          </div>
        )}
        <div style={{display:"flex",borderTop:"1px solid "+BDR}}>
          {[{k:"detail",l:"Detail"},{k:"stats",l:"Statistics"}].map(function(t){
            var on = tab===t.k;
            return (
              <button key={t.k} onClick={function(){setTab(t.k);}} style={{flex:1,padding:"10px 0",background:"transparent",border:"none",cursor:"pointer",fontFamily:"inherit",fontSize:13,fontWeight:on?700:400,color:on?col:MUTED,borderBottom:on?"2px solid "+col:"2px solid transparent"}}>
                {t.l}
              </button>
            );
          })}
        </div>
      </div>

      {/* Occurrence banner */}
      {hasRecur && <OccurrenceBanner item={item} selDS={selDS} col={col}
        onPrev={prevOccDS?function(){setSelDSState(prevOccDS);setOccNote(getOcc(item,prevOccDS).notes||"");}:null}
        onNext={nextOccDS?function(){setSelDSState(nextOccDS);setOccNote(getOcc(item,nextOccDS).notes||"");}:null}/>}

      {/* Detail tab */}
      {tab==="detail" && (
        <div style={{flex:1,overflow:"auto",padding:"20px 16px 40px"}}>

          {/* Status chips */}
          <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:16}}>
            <span style={{fontSize:11,fontWeight:700,color:col,background:col+"20",padding:"4px 10px",borderRadius:6,border:"1px solid "+col+"44"}}>Event</span>
            {happening && <span style={{fontSize:11,fontWeight:700,color:"#4dff91",background:"#4dff9120",padding:"4px 10px",borderRadius:6,border:"1px solid #4dff9144"}}>Live</span>}
            {item.allDay && <span style={{fontSize:11,color:MUTED,background:SURF2,padding:"4px 10px",borderRadius:6,border:"1px solid "+BDR}}>All day</span>}
            {isPast && <span style={{fontSize:11,color:MUTED,background:SURF2,padding:"4px 10px",borderRadius:6,border:"1px solid "+BDR}}>Past</span>}
            {durLabel && <span style={{fontSize:11,color:MUTED,background:SURF2,padding:"4px 10px",borderRadius:6,border:"1px solid "+BDR}}>{durLabel}</span>}
          </div>

          {/* Per-day note */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8}}>
                {"NOTE — "+(function(){var d=new Date(selDS+"T00:00:00");var M=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];return M[d.getMonth()]+" "+d.getDate();})()}
              </div>
              <button onClick={function(){setEditingNote(!editingNote);}} style={{background:"none",border:"none",color:ACC,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{editingNote?"Cancel":"Edit"}</button>
            </div>
            {editingNote ? (
              <>
                <textarea value={occNote} onChange={function(e){setOccNote(e.target.value);}} rows={3}
                  placeholder="Note for this occurrence..."
                  style={{width:"100%",background:SURF3,border:"1px solid "+BDR,borderRadius:8,padding:"8px 10px",color:TXT,fontSize:13,fontFamily:"inherit",outline:"none",resize:"vertical",boxSizing:"border-box"}}/>
                <button onClick={saveOccNote} style={{marginTop:8,padding:"8px 16px",background:ACC,border:"none",borderRadius:8,color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Save</button>
              </>
            ) : (
              <div style={{fontSize:13,color:selOcc.notes?TXT:MUTED,lineHeight:1.6,fontStyle:selOcc.notes?"normal":"italic"}}>
                {selOcc.notes||"No note for this day — tap Edit to add"}
              </div>
            )}
          </div>


          {/* When block */}
          {startD && (
            <div style={{background:happening?"#4dff9108":SURF2,borderRadius:14,border:"1px solid "+(happening?"#4dff9133":col+"33"),padding:"16px",marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,marginBottom:12}}>WHEN</div>
              <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:endD?10:0}}>
                <div style={{width:8,height:8,borderRadius:"50%",background:happening?"#4dff91":col,flexShrink:0}}/>
                <div>
                  <div style={{fontSize:15,fontWeight:700,color:TXT}}>{fmtShort(startD)}{!item.allDay&&item.startTime?" - "+item.startTime:""}</div>
                  <div style={{fontSize:11,color:MUTED,marginTop:2}}>Start</div>
                </div>
              </div>
              {endD && (
                <div style={{display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:8,height:8,borderRadius:"50%",background:BDR2,flexShrink:0}}/>
                  <div>
                    <div style={{fontSize:15,fontWeight:700,color:TXT}}>{fmtShort(endD)}{!item.allDay&&item.endTime?" - "+item.endTime:""}</div>
                    <div style={{fontSize:11,color:MUTED,marginTop:2}}>End</div>
                  </div>
                </div>
              )}
              {happening && durationMin && (
                <div style={{marginTop:14}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                    <span style={{fontSize:11,color:"#4dff91",fontWeight:700}}>{progressPct+"% elapsed"}</span>
                    <span style={{fontSize:11,color:MUTED}}>{Math.round((1-progressPct/100)*durationMin)+"m remaining"}</span>
                  </div>
                  <div style={{height:5,background:BDR,borderRadius:3}}>
                    <div style={{height:"100%",background:"#4dff91",borderRadius:3,width:progressPct+"%",transition:"width 1s"}}/>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Location */}
          {item.location && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px 16px",marginBottom:16,display:"flex",alignItems:"center",gap:12}}>
              <div style={{fontSize:20,flexShrink:0}}>{">"}</div>
              <div>
                <div style={{fontSize:11,fontWeight:700,color:MUTED,marginBottom:3,letterSpacing:0.6}}>LOCATION</div>
                <div style={{fontSize:14,color:TXT}}>{item.location}</div>
              </div>
            </div>
          )}

          {/* Tags */}
          {item.tags && item.tags.length > 0 && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,marginBottom:10}}>TAGS</div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {item.tags.map(function(t){
                  return <span key={t} style={{fontSize:12,color:col+"cc",fontWeight:600}}>{"#"+t.charAt(0).toUpperCase()+t.slice(1)}</span>;
                })}
              </div>
            </div>
          )}

          {/* Notes */}
          {item.notes ? (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,marginBottom:8}}>DESCRIPTION</div>
              <div style={{fontSize:13,color:TXT,lineHeight:1.6,whiteSpace:"pre-wrap"}}>{item.notes}</div>
            </div>
          ) : null}


        </div>
      )}

      {/* Stats tab */}
      {tab==="stats" && (
        <div style={{flex:1,overflow:"auto",padding:"20px 16px 100px"}}>

          {hasRecur && <div style={{marginBottom:16}}><OccurrenceHistory item={item} col={col} unit="" onOpen={function(ds){setSelDSState(ds);setOccNote(getOcc(item,ds).notes||"");setTab("detail");}}/></div>}

          {/* Timing summary */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px",marginBottom:16}}>
            <div style={{display:"flex"}}>
              <div style={{flex:1,textAlign:"center",paddingRight:16,borderRight:"1px solid "+BDR}}>
                <div style={{fontSize:11,color:MUTED,marginBottom:6}}>Status</div>
                <div style={{fontSize:16,fontWeight:700,color:happening?"#4dff91":isPast?MUTED:col,lineHeight:1.2}}>
                  {happening?"Now":isPast?"Past":"Upcoming"}
                </div>
              </div>
              <div style={{flex:1,textAlign:"center",paddingLeft:16}}>
                <div style={{fontSize:11,color:MUTED,marginBottom:6}}>Duration</div>
                <div style={{fontSize:20,fontWeight:700,color:MUTED,lineHeight:1}}>{durLabel||"--"}</div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px"}}>
            <div style={{fontSize:12,fontWeight:700,color:MUTED,background:SURF3,padding:"3px 10px",borderRadius:20,border:"1px solid "+BDR,display:"inline-block",marginBottom:14}}>Details</div>
            {[
              startD ? {label:"Starts",   val:fmtShort(startD)+(item.startTime?" - "+item.startTime:""), c:happening?"#4dff91":col} : null,
              endD   ? {label:"Ends",     val:fmtShort(endD)+(item.endTime?" - "+item.endTime:""),       c:MUTED} : null,
              item.location ? {label:"Location",  val:item.location} : null,
              item.allDay   ? {label:"Type",      val:"All day"} : null,
              minsUntil !== null ? {label:"Starts in", val:minsUntil<60?minsUntil+"m":Math.round(minsUntil/60)+"h", c:minsUntil<60?"#ffaa4d":col} : null,
            ].filter(function(r){return r!==null;}).map(function(row, ri, arr){
              return (
                <div key={row.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 0",borderBottom:ri<arr.length-1?"1px solid "+BDR:"none"}}>
                  <span style={{fontSize:14,color:TXT}}>{row.label}</span>
                  <span style={{fontSize:14,fontWeight:700,color:row.c||col}}>{row.val}</span>
                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* Edit modal */}
      {editOpen && (
        <AddEventModal initialItem={item} onClose={function(){setEditOpen(false);}} onSave={saveEdit} onDelete={function(){props.onDelete&&props.onDelete();props.onClose();}}/>
      )}

      {/* Delete/Cancel bar */}
      <div style={{position:"absolute",bottom:0,left:0,right:0,maxWidth:480,margin:"0 auto",background:SURF,borderTop:"1px solid "+BDR,padding:"10px 16px 28px",display:"flex",gap:8}}>
        {hasRecur ? (
          <button onClick={function(){setCancelOpen(true);}} style={{flex:1,padding:"12px 0",background:"#ff6b6b10",border:"1px solid #ff6b6b33",borderRadius:12,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Cancel Series</button>
        ) : (
          <button onClick={function(){setDeleteOpen(true);}} style={{flex:1,padding:"12px 0",background:SURF2,border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Delete</button>
        )}
      </div>

      {deleteOpen && <DeleteConfirm onConfirm={props.onDelete} onClose={function(){setDeleteOpen(false);}} label="event"/>}
      {cancelOpen && <CancelSheet item={item} onCancel={props.onCancel} onClose={function(){setCancelOpen(false);}}/>}
    </div>
  );
}


// ─── Goal Detail View ─────────────────────────────────────────────────────────
function GoalDetailView(props) {
  var item  = props.item;
  var col   = CAT.goal;
  var tt      = item.trackingType || "streak";
  var gLog    = occDone(item);
  var allOcc  = item.occurrenceLog || {};
  var occVals = Object.keys(allOcc).map(function(d){return allOcc[d].value||0;});
  var occSum  = occVals.reduce(function(a,b){return a+b;},0);
  var today    = todayDS();
  var isDone = item.status === "completed";
  var isFail = item.status === "failed";
  var isActive = !isDone && !isFail;
  var [tab,       setTab]       = useState("detail");
  var [editOpen,  setEditOpen]  = useState(false);
  var [deleteOpen,setDeleteOpen]= useState(false);
  var [selDSState, setSelDSState] = useState(props.selDS||today);
  var selDS    = selDSState;
  var selOcc   = getOcc(item, selDS);
  var todayOcc = getOcc(item, today);
  var [occNote,   setOccNote]   = useState(selOcc.notes||"");
  var [editingNote,setEditingNote] = useState(false);

  function saveOccNote() {
    props.setItems(function(prev){return setOcc(prev, item.id, selDS, {notes:occNote});});
    setEditingNote(false);
  }

  var now  = new Date();
  var dl   = fmtDeadline(item.deadline);
  var pri  = priCfg(item.priority);

  var daysElapsed  = item.createdAt ? Math.floor((now - new Date(item.createdAt)) / 86400000) : null;
  var daysLeft     = item.deadline  ? Math.ceil((new Date(item.deadline) - now) / 86400000)   : null;
  var daysTotal    = (daysElapsed !== null && daysLeft !== null) ? daysElapsed + Math.max(0, daysLeft) : null;
  var timeProgress = daysTotal ? Math.min(100, Math.round((daysElapsed / daysTotal) * 100)) : null;

  // Numeric tracker
  var numTarget  = item.targetValue || 100;
  var numUnit    = item.unit || "";
  var numCurrent = item.resetMode==="cumulative" ? occSum : (selOcc.value||0);
  var numPct     = numTarget > 0 ? Math.min(100, Math.round((numCurrent / numTarget) * 100)) : 0;
  var pct        = tt==="numeric"||tt==="duration" ? numPct : Math.min(100, gLog.length>0?(item.status==="completed"?100:Math.round((gLog.length/(numTarget||1))*100)):0);

  // Milestone tracker
  var subs     = item.subtasks || [];
  var subsDone = subs.filter(function(s){return s.done;}).length;
  var subsTotal = subs.length;
  var allSubsDone = subsTotal > 0 && subsDone === subsTotal;

  // Ring (percent + numeric share ring)
  var rR = 52; var rC = 2 * Math.PI * rR;
  var ringPct = tt==="numeric" ? numPct : pct;
  var ringCol = isDone ? "#4dff91" : isFail ? "#ff6b6b" : col;
  var rDash = rC * (ringPct / 100);
  var rGap  = rC - rDash;

  function setProgress(val) {
    var v = Math.min(100, Math.max(0, val));
    props.setItems(function(prev){return setOcc(prev, item.id, today, {value:v, done:v>=100});});
  }
  function setNumeric(val) {
    var v = Math.max(0, val);
    var hit = v >= numTarget;
    props.setItems(function(prev){
      var next = setOcc(prev, item.id, today, {value:v, done:hit});
      if(hit && item.autoComplete) {
        return next.map(function(x){
          if(x.id!==item.id) return x;
          return Object.assign({},x,{status:"completed",completedAt:new Date()});
        });
      }
      return next;
    });
  }
  function toggleSub(subId) {
    var newSubs = subs.map(function(s){
      if(s.id !== subId) return s;
      return Object.assign({}, s, {done: !s.done});
    });
    var done  = newSubs.filter(function(s){return s.done;}).length;
    var total = newSubs.length;
    var allDone = total > 0 && done === total;
    props.setItems(function(prev){
      var next = prev.map(function(x){
        if(x.id !== item.id) return x;
        return Object.assign({}, x, {subtasks: newSubs});
      });
      return setOcc(next, item.id, today, {value:done, done:allDone, status:allDone?"done":null});
    });
  }
  function markYesNo() {
    var nowDone = item.status === "completed";
    props.setItems(function(prev){
      var next = setOcc(prev, item.id, today, {done:!nowDone, value:nowDone?0:1});
      return next.map(function(x){
        if(x.id!==item.id) return x;
        return Object.assign({},x,{
          status: nowDone?"active":"completed",
          completedAt: nowDone?null:new Date(),
        });
      });
    });
  }
  function markDone() {
    props.setItems(function(prev){
      var next = setOcc(prev, item.id, today, {done:true, value:numTarget||1});
      return next.map(function(x){return x.id===item.id?Object.assign({},x,{status:"completed",completedAt:new Date()}):x;});
    });
  }
  function markFail() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"failed",failedAt:new Date()}):x;});});
  }
  function undo() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"active",completedAt:null,failedAt:null}):x;});});
  }
  function saveEdit(updated) {
    props.setItems(function(prev){return prev.map(function(x){return x.id===updated.id?updated:x;});});
    setEditOpen(false);
  }

  var detailSwipe = useSwipe({
    onDown:  function(){ props.onClose(); },
    onLeft:  function(){ null; },
    onRight: function(){ null; },
  });

  return (

    <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,background:BG,zIndex:200,display:"flex",flexDirection:"column",maxWidth:480,margin:"0 auto",overflow:"hidden"}}
      onTouchStart={detailSwipe.onTouchStart} onTouchMove={detailSwipe.onTouchMove} onTouchEnd={detailSwipe.onTouchEnd}>

      {/* Top bar */}
      <div style={{background:col+"12",borderBottom:"1px solid "+col+"22",flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:12,padding:"14px 16px 12px"}}>
          <button onClick={props.onClose} style={{background:"none",border:"none",color:MUTED,fontSize:22,cursor:"pointer",lineHeight:1,padding:"0 6px 0 0",fontFamily:"inherit"}}>{"<"}</button>
          <div style={{width:38,height:38,borderRadius:10,background:col+"22",border:"1.5px solid "+col+"55",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{item.emoji||"+"}</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:17,fontWeight:700,color:isDone||isFail?MUTED:TXT,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",textDecoration:isDone||isFail?"line-through":"none"}}>{item.title}</div>
            {dl && !isDone && !isFail && <div style={{fontSize:11,color:dl.c,marginTop:1,fontWeight:700}}>{dl.l}</div>}
            {isDone && <div style={{fontSize:11,color:"#4dff91",marginTop:1}}>Completed</div>}
            {isFail && <div style={{fontSize:11,color:"#ff6b6b88",marginTop:1}}>Failed</div>}
          </div>
          <button onClick={function(){setEditOpen(true);}} style={{background:col+"20",border:"1px solid "+col+"44",borderRadius:8,color:col,fontSize:12,fontWeight:700,cursor:"pointer",padding:"6px 14px",fontFamily:"inherit",flexShrink:0}}>Edit</button>
        </div>
        <div style={{display:"flex",borderTop:"1px solid "+BDR}}>
          {[{k:"detail",l:"Detail"},{k:"stats",l:"Statistics"}].map(function(t){
            var on = tab===t.k;
            return (
              <button key={t.k} onClick={function(){setTab(t.k);}} style={{flex:1,padding:"10px 0",background:"transparent",border:"none",cursor:"pointer",fontFamily:"inherit",fontSize:13,fontWeight:on?700:400,color:on?col:MUTED,borderBottom:on?"2px solid "+col:"2px solid transparent"}}>
                {t.l}
              </button>
            );
          })}
        </div>
      </div>

      {/* Detail tab */}
      {tab==="detail" && (
        <div style={{flex:1,overflow:"auto",padding:"24px 16px 110px"}}>

          {/* ── Tracker hero — type-aware ── */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+(isDone?"#4dff9144":isFail?"#ff6b6b44":col+"33"),padding:"24px 16px",marginBottom:16,display:"flex",flexDirection:"column",alignItems:"center"}}>

            {/* PERCENT */}
            {tt==="percent" && (
              <>
                <svg width={120} height={120} style={{marginBottom:12}}>
                  <circle cx={60} cy={60} r={rR} fill="none" stroke={BDR} strokeWidth={8}/>
                  <circle cx={60} cy={60} r={rR} fill="none" stroke={ringCol} strokeWidth={8}
                    strokeDasharray={rDash+" "+rGap} strokeLinecap="round" transform="rotate(-90 60 60)"/>
                  <text x={60} y={54} textAnchor="middle" fill={ringCol} fontSize={24} fontWeight={700} dominantBaseline="middle">
                    {isDone?"v":isFail?"x":pct+"%"}
                  </text>
                  <text x={60} y={74} textAnchor="middle" fill={MUTED} fontSize={11} dominantBaseline="middle">
                    {isDone?"Complete":isFail?"Failed":"progress"}
                  </text>
                </svg>
                {isActive && (
                  <div style={{display:"flex",gap:8,width:"100%",maxWidth:300}}>
                    <button onClick={function(){setProgress(pct-10);}} style={{flex:1,padding:"9px 0",background:"transparent",border:"1px solid "+BDR,borderRadius:9,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>-10%</button>
                    <button onClick={function(){setProgress(pct+10);}} style={{flex:2,padding:"9px 0",background:col+"20",border:"1px solid "+col+"44",borderRadius:9,color:col,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>+10%</button>
                    <button onClick={function(){setProgress(pct+25);}} style={{flex:2,padding:"9px 0",background:col+"30",border:"1px solid "+col+"66",borderRadius:9,color:col,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>+25%</button>
                  </div>
                )}
                {isActive && (
                  <input type="range" min={0} max={100} value={pct}
                    onChange={function(e){setProgress(Number(e.target.value));}}
                    style={{width:"100%",maxWidth:300,marginTop:12,accentColor:col}}/>
                )}
              </>
            )}

            {/* NUMERIC */}
            {tt==="numeric" && (
              <>
                <svg width={120} height={120} style={{marginBottom:12}}>
                  <circle cx={60} cy={60} r={rR} fill="none" stroke={BDR} strokeWidth={8}/>
                  <circle cx={60} cy={60} r={rR} fill="none" stroke={ringCol} strokeWidth={8}
                    strokeDasharray={rDash+" "+rGap} strokeLinecap="round" transform="rotate(-90 60 60)"/>
                  <text x={60} y={50} textAnchor="middle" fill={ringCol} fontSize={22} fontWeight={700} dominantBaseline="middle">
                    {isDone?numTarget:numCurrent}
                  </text>
                  <text x={60} y={68} textAnchor="middle" fill={MUTED} fontSize={10} dominantBaseline="middle">
                    {"of "+numTarget+(numUnit?" "+numUnit:"")}
                  </text>
                </svg>
                {isActive && (
                  <div style={{display:"flex",alignItems:"center",gap:12,width:"100%",maxWidth:280}}>
                    <button onClick={function(){setNumeric(numCurrent-1);}} style={{width:44,height:44,borderRadius:22,background:"transparent",border:"1px solid "+BDR,color:MUTED,fontSize:22,cursor:"pointer",fontFamily:"inherit",flexShrink:0}}>-</button>
                    <input type="number" min={0} value={numCurrent}
                      onChange={function(e){setNumeric(Number(e.target.value));}}
                      style={{flex:1,background:"transparent",border:"none",outline:"none",textAlign:"center",fontSize:28,fontWeight:700,color:col,fontFamily:"inherit"}}/>
                    <button onClick={function(){setNumeric(numCurrent+1);}} style={{width:44,height:44,borderRadius:22,background:col+"20",border:"1px solid "+col+"55",color:col,fontSize:22,cursor:"pointer",fontFamily:"inherit",flexShrink:0}}>+</button>
                  </div>
                )}
              </>
            )}

            {/* MILESTONE */}
            {tt==="milestone" && (
              <div style={{width:"100%"}}>
                <div style={{textAlign:"center",marginBottom:16}}>
                  <div style={{fontSize:32,fontWeight:700,color:allSubsDone?"#4dff91":col,lineHeight:1}}>{subsDone+"/"+subsTotal}</div>
                  <div style={{fontSize:12,color:MUTED,marginTop:4}}>steps complete</div>
                </div>
                <div style={{height:6,background:BDR,borderRadius:3,marginBottom:16}}>
                  <div style={{height:"100%",background:allSubsDone?"#4dff91":col,borderRadius:3,width:(subsTotal>0?Math.round((subsDone/subsTotal)*100):0)+"%"}}/>
                </div>
                {subs.map(function(s, si){
                  var locked = item.requireOrder && si > 0 && !subs[si-1].done;
                  return (
                    <div key={s.id} onClick={isActive&&!locked?function(){toggleSub(s.id);}:null}
                      style={{display:"flex",alignItems:"center",gap:12,padding:"11px 12px",borderRadius:10,background:s.done?"#4dff9108":locked?SURF3:"transparent",border:"1px solid "+(s.done?"#4dff9122":locked?BDR:BDR),marginBottom:si<subs.length-1?6:0,cursor:isActive&&!locked?"pointer":"default"}}>
                      <div style={{width:20,height:20,borderRadius:6,border:"2px solid "+(s.done?"#4dff91":locked?DIM:col),background:s.done?"#4dff9120":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                        {s.done && <span style={{fontSize:11,color:"#4dff91",fontWeight:900}}>v</span>}
                      </div>
                      <span style={{fontSize:13,color:s.done?MUTED:locked?DIM:TXT,textDecoration:s.done?"line-through":"none",flex:1}}>{s.title}</span>
                      {locked && <span style={{fontSize:10,color:DIM}}>locked</span>}
                    </div>
                  );
                })}
              </div>
            )}

            {/* STREAK (yes/no daily) */}
            {tt==="streak" && (
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:12}}>
                <div style={{width:90,height:90,borderRadius:45,background:isDone?"#4dff9120":col+"15",border:"3px solid "+(isDone?"#4dff91":col+"44"),display:"flex",alignItems:"center",justifyContent:"center"}}>
                  <span style={{fontSize:36,color:isDone?"#4dff91":col}}>{isDone?"v":"?"}</span>
                </div>
                <div style={{fontSize:15,fontWeight:700,color:isDone?"#4dff91":isFail?"#ff6b6b":MUTED}}>
                  {isDone?"Completed":isFail?"Failed":"Not done yet"}
                </div>
                {isActive && (
                  <button onClick={markYesNo} style={{padding:"10px 28px",background:isDone?"#4dff9120":col+"20",border:"2px solid "+(isDone?"#4dff9155":col+"55"),borderRadius:12,color:isDone?"#4dff91":col,fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                    {isDone?"Mark undone":"Mark as done"}
                  </button>
                )}
              </div>
            )}

            {/* DURATION */}
            {tt==="duration" && (
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:12,width:"100%"}}>
                <div style={{fontSize:11,color:MUTED,marginBottom:4}}>{(item.resetMode==="cumulative"?"Running total":"Today")+" vs "+numTarget+(numUnit?" "+numUnit:"")}</div>
                <div style={{fontSize:42,fontWeight:700,color:numCurrent>=numTarget?"#4dff91":col,lineHeight:1}}>
                  {numCurrent}<span style={{fontSize:16,color:MUTED,fontWeight:400}}>{numUnit?" "+numUnit:""}</span>
                </div>
                <div style={{height:8,background:BDR,borderRadius:4,width:"100%",maxWidth:260}}>
                  <div style={{height:"100%",background:numCurrent>=numTarget?"#4dff91":col,borderRadius:4,width:Math.min(100,Math.round((numCurrent/numTarget)*100))+"%"}}/>
                </div>
                <div style={{fontSize:12,color:MUTED}}>{numCurrent>=numTarget?"Target reached":""+Math.round((numCurrent/numTarget)*100)+"% of goal"}</div>
                {isActive && (
                  <div style={{display:"flex",gap:8,marginTop:4}}>
                    <button onClick={function(){setNumeric(Math.max(0,numCurrent-1));}} style={{padding:"8px 16px",background:"transparent",border:"1px solid "+BDR,borderRadius:9,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>-1</button>
                    <button onClick={function(){setNumeric(numCurrent+5);}} style={{padding:"8px 16px",background:col+"20",border:"1px solid "+col+"44",borderRadius:9,color:col,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>+5</button>
                    <button onClick={function(){setNumeric(numCurrent+15);}} style={{padding:"8px 16px",background:col+"30",border:"1px solid "+col+"66",borderRadius:9,color:col,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>+15</button>
                  </div>
                )}
              </div>
            )}

            {/* YES / NO - kept for backward compat */}
            {tt==="yesno" && (
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:16}}>
                <div style={{width:90,height:90,borderRadius:45,background:isDone?"#4dff9120":"transparent",border:"3px solid "+(isDone?"#4dff91":BDR2),display:"flex",alignItems:"center",justifyContent:"center"}}>
                  <span style={{fontSize:36,color:isDone?"#4dff91":MUTED}}>{isDone?"v":"?"}</span>
                </div>
                <div style={{fontSize:15,fontWeight:700,color:isDone?"#4dff91":isFail?"#ff6b6b":MUTED}}>
                  {isDone?"Completed":isFail?"Failed":"Not done yet"}
                </div>
                {isActive && (
                  <button onClick={markYesNo} style={{padding:"10px 28px",background:isDone?"#4dff9120":col+"20",border:"2px solid "+(isDone?"#4dff9155":col+"55"),borderRadius:12,color:isDone?"#4dff91":col,fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                    {isDone?"Mark undone":"Mark as done"}
                  </button>
                )}
              </div>
            )}

          </div>

          {/* Deadline + time progress */}
          {item.deadline && !isDone && !isFail && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px 16px",marginBottom:16}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                <div>
                  <div style={{fontSize:11,color:MUTED,marginBottom:2}}>DEADLINE</div>
                  <div style={{fontSize:14,fontWeight:700,color:dl?dl.c:TXT}}>{fmtShort(new Date(item.deadline))}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:11,color:MUTED,marginBottom:2}}>DAYS LEFT</div>
                  <div style={{fontSize:14,fontWeight:700,color:daysLeft<0?"#ff6b6b":daysLeft<=7?"#ffaa4d":TXT}}>{daysLeft<0?"Overdue":daysLeft===0?"Today":String(daysLeft)}</div>
                </div>
              </div>
              {timeProgress !== null && (
                <div>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                    <span style={{fontSize:10,color:MUTED}}>Time elapsed</span>
                    <span style={{fontSize:10,color:MUTED}}>{timeProgress+"%"}</span>
                  </div>
                  <div style={{height:4,background:BDR,borderRadius:2}}>
                    <div style={{height:"100%",background:timeProgress>pct?"#ffaa4d":ACC,borderRadius:2,width:timeProgress+"%"}}/>
                  </div>
                  <div style={{fontSize:10,color:MUTED,marginTop:4}}>
                    {timeProgress>pct?"Behind pace":"On track"}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Info table */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
            {[
              item.why        ? {label:"Why",      val:item.why}                                  : null,
              item.priority && item.priority!=="none" ? {label:"Priority", val:pri.l, col:pri.c} : null,
              daysElapsed !== null ? {label:"Running",   val:daysElapsed+"d"}                     : null,
              item.createdAt  ? {label:"Started",   val:fmtShort(new Date(item.createdAt))}       : null,
              isDone && item.completedAt ? {label:"Completed", val:fmtShort(new Date(item.completedAt)), col:"#4dff91"} : null,
              isFail && item.failedAt   ? {label:"Failed",     val:fmtShort(new Date(item.failedAt)),    col:"#ff6b6b"} : null,
            ].filter(function(r){return r!==null;}).map(function(row, ri, arr){
              return (
                <div key={row.label} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"10px 0",borderBottom:ri<arr.length-1?"1px solid "+BDR:"none"}}>
                  <span style={{fontSize:13,color:MUTED,flexShrink:0,paddingRight:12}}>{row.label}</span>
                  <span style={{fontSize:13,fontWeight:600,color:row.col||TXT,textAlign:"right",wordBreak:"break-word"}}>{row.val}</span>
                </div>
              );
            })}
          </div>

          {/* Tags */}
          {item.tags && item.tags.length > 0 && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,marginBottom:10}}>TAGS</div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {item.tags.map(function(t){
                  return <span key={t} style={{fontSize:12,color:col+"cc",fontWeight:600}}>{"#"+t.charAt(0).toUpperCase()+t.slice(1)}</span>;
                })}
              </div>
            </div>
          )}

          {/* Notes */}
          {item.notes ? (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,marginBottom:8}}>WHY / NOTES</div>
              <div style={{fontSize:13,color:TXT,lineHeight:1.6,whiteSpace:"pre-wrap"}}>{item.notes}</div>
            </div>
          ) : null}

          {/* Per-day note */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8}}>
                {"NOTE — "+(function(){var d=new Date(selDS+"T00:00:00");var M=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];return M[d.getMonth()]+" "+d.getDate();})()}
              </div>
              <button onClick={function(){setEditingNote(!editingNote);}} style={{background:"none",border:"none",color:ACC,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{editingNote?"Cancel":"Edit"}</button>
            </div>
            {editingNote ? (
              <>
                <textarea value={occNote} onChange={function(e){setOccNote(e.target.value);}} rows={3}
                  placeholder={"Note for "+(function(){var d=new Date(selDS+"T00:00:00");var M=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];return M[d.getMonth()]+" "+d.getDate();})()+  "..."}
                  style={{width:"100%",background:SURF3,border:"1px solid "+BDR,borderRadius:8,padding:"8px 10px",color:TXT,fontSize:13,fontFamily:"inherit",outline:"none",resize:"vertical",boxSizing:"border-box"}}/>
                <button onClick={saveOccNote} style={{marginTop:8,padding:"8px 16px",background:ACC,border:"none",borderRadius:8,color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Save</button>
              </>
            ) : (
              <div style={{fontSize:13,color:selOcc.notes?TXT:MUTED,lineHeight:1.6,fontStyle:selOcc.notes?"normal":"italic"}}>
                {selOcc.notes||"No note for this day — tap Edit to add"}
              </div>
            )}
          </div>

        </div>
      )}

      {/* Stats tab */}
      {tab==="stats" && (
        <div style={{flex:1,overflow:"auto",padding:"20px 16px 100px"}}>

          <div style={{marginBottom:16}}><OccurrenceHistory item={item} col={col} unit={item.unit||""} onOpen={function(ds){setSelDSState(ds);setOccNote(getOcc(item,ds).notes||"");setTab("detail");}}/></div>

          {/* No data state */}
          {!isDone && !isFail && occDates(item).length===0 && (
            <div style={{textAlign:"center",padding:"32px 16px",background:SURF2,borderRadius:14,border:"1px solid "+BDR,marginBottom:16}}>
              <div style={{fontSize:32,marginBottom:10}}>{"+"}</div>
              <div style={{fontSize:15,fontWeight:700,color:TXT,marginBottom:6}}>No data yet</div>
              <div style={{fontSize:13,color:MUTED}}>Start tracking to see stats here</div>
            </div>
          )}
          {/* Progress summary — type-aware */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px",marginBottom:16}}>
            <div style={{fontSize:12,fontWeight:700,color:MUTED,background:SURF3,padding:"3px 10px",borderRadius:20,border:"1px solid "+BDR,display:"inline-block",marginBottom:14}}>Progress</div>
            {tt==="percent" && (
              <div style={{display:"flex"}}>
                <div style={{flex:1,textAlign:"center",paddingRight:16,borderRight:"1px solid "+BDR}}>
                  <div style={{fontSize:11,color:MUTED,marginBottom:6}}>Current</div>
                  <div style={{fontSize:32,fontWeight:700,color:isDone?"#4dff91":isFail?"#ff6b6b":col,lineHeight:1}}>{isDone?100:pct}</div>
                  <div style={{fontSize:12,color:MUTED,marginTop:4}}>PERCENT</div>
                </div>
                <div style={{flex:1,textAlign:"center",paddingLeft:16}}>
                  <div style={{fontSize:11,color:MUTED,marginBottom:6}}>Remaining</div>
                  <div style={{fontSize:32,fontWeight:700,color:isDone?"#4dff91":MUTED,lineHeight:1}}>{isDone?0:100-pct}</div>
                  <div style={{fontSize:12,color:MUTED,marginTop:4}}>PERCENT</div>
                </div>
              </div>
            )}
            {tt==="numeric" && (
              <div style={{display:"flex"}}>
                <div style={{flex:1,textAlign:"center",paddingRight:16,borderRight:"1px solid "+BDR}}>
                  <div style={{fontSize:11,color:MUTED,marginBottom:6}}>Done</div>
                  <div style={{fontSize:32,fontWeight:700,color:isDone?"#4dff91":col,lineHeight:1}}>{isDone?numTarget:numCurrent}</div>
                  <div style={{fontSize:12,color:MUTED,marginTop:4}}>{numUnit||"COUNT"}</div>
                </div>
                <div style={{flex:1,textAlign:"center",paddingLeft:16}}>
                  <div style={{fontSize:11,color:MUTED,marginBottom:6}}>Target</div>
                  <div style={{fontSize:32,fontWeight:700,color:MUTED,lineHeight:1}}>{numTarget}</div>
                  <div style={{fontSize:12,color:MUTED,marginTop:4}}>{numUnit||"COUNT"}</div>
                </div>
              </div>
            )}
            {tt==="milestone" && (
              <div style={{display:"flex"}}>
                <div style={{flex:1,textAlign:"center",paddingRight:16,borderRight:"1px solid "+BDR}}>
                  <div style={{fontSize:11,color:MUTED,marginBottom:6}}>Done</div>
                  <div style={{fontSize:32,fontWeight:700,color:allSubsDone?"#4dff91":col,lineHeight:1}}>{subsDone}</div>
                  <div style={{fontSize:12,color:MUTED,marginTop:4}}>STEPS</div>
                </div>
                <div style={{flex:1,textAlign:"center",paddingLeft:16}}>
                  <div style={{fontSize:11,color:MUTED,marginBottom:6}}>Total</div>
                  <div style={{fontSize:32,fontWeight:700,color:MUTED,lineHeight:1}}>{subsTotal}</div>
                  <div style={{fontSize:12,color:MUTED,marginTop:4}}>STEPS</div>
                </div>
              </div>
            )}
            {tt==="yesno" && (
              <div style={{textAlign:"center",padding:"8px 0"}}>
                <div style={{fontSize:32,fontWeight:700,color:isDone?"#4dff91":isFail?"#ff6b6b":MUTED,lineHeight:1}}>{isDone?"Done":isFail?"Failed":"Pending"}</div>
                {isDone && item.completedAt && <div style={{fontSize:12,color:"#4dff91",marginTop:8}}>{"Completed "+fmtShort(new Date(item.completedAt))}</div>}
              </div>
            )}
          </div>

          {/* Timeline stats */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px",marginBottom:16}}>
            <div style={{fontSize:12,fontWeight:700,color:MUTED,background:SURF3,padding:"3px 10px",borderRadius:20,border:"1px solid "+BDR,display:"inline-block",marginBottom:14}}>Timeline</div>
            {[
              daysElapsed !== null ? {label:"Days running",  val:daysElapsed+"d"} : null,
              daysLeft    !== null && !isDone && !isFail ? {label:"Days remaining", val:daysLeft<0?"Overdue":daysLeft+"d"} : null,
              item.createdAt  ? {label:"Started",       val:fmtShort(new Date(item.createdAt))} : null,
              item.deadline   ? {label:"Deadline",       val:fmtShort(new Date(item.deadline))} : null,
              isDone && item.completedAt ? {label:"Completed",    val:fmtShort(new Date(item.completedAt)), c:"#4dff91"} : null,
              isFail && item.failedAt   ? {label:"Failed on",     val:fmtShort(new Date(item.failedAt)),    c:"#ff6b6b"} : null,
            ].filter(function(r){return r!==null;}).map(function(row, ri, arr){
              return (
                <div key={row.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 0",borderBottom:ri<arr.length-1?"1px solid "+BDR:"none"}}>
                  <span style={{fontSize:14,color:TXT}}>{row.label}</span>
                  <span style={{fontSize:14,fontWeight:700,color:row.c||col}}>{row.val}</span>
                </div>
              );
            })}
          </div>

          {/* Pace bar */}
          {timeProgress !== null && !isDone && !isFail && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px"}}>
              <div style={{fontSize:12,fontWeight:700,color:MUTED,background:SURF3,padding:"3px 10px",borderRadius:20,border:"1px solid "+BDR,display:"inline-block",marginBottom:14}}>Pace</div>
              <div style={{marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                  <span style={{fontSize:12,color:MUTED}}>Progress</span>
                  <span style={{fontSize:12,fontWeight:700,color:col}}>{pct+"%"}</span>
                </div>
                <div style={{height:8,background:BDR,borderRadius:4}}>
                  <div style={{height:"100%",background:col,borderRadius:4,width:pct+"%"}}/>
                </div>
              </div>
              <div style={{marginBottom:4}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                  <span style={{fontSize:12,color:MUTED}}>Time elapsed</span>
                  <span style={{fontSize:12,fontWeight:700,color:timeProgress>pct?"#ffaa4d":ACC}}>{timeProgress+"%"}</span>
                </div>
                <div style={{height:8,background:BDR,borderRadius:4}}>
                  <div style={{height:"100%",background:timeProgress>pct?"#ffaa4d":ACC,borderRadius:4,width:timeProgress+"%"}}/>
                </div>
              </div>
              <div style={{fontSize:12,color:timeProgress>pct?"#ffaa4d":"#4dff91",fontWeight:700,marginTop:10,textAlign:"center"}}>
                {timeProgress>pct?"Behind pace - push harder":"On pace - keep it up"}
              </div>
            </div>
          )}

        </div>
      )}

      {/* Bottom action bar — detail tab only */}
      {tab==="detail" && (
        <div style={{position:"absolute",bottom:0,left:0,right:0,maxWidth:480,margin:"0 auto",background:SURF,borderTop:"1px solid "+BDR,padding:"10px 16px 28px",display:"flex",gap:8}}>
          {!isDone && !isFail && tt==="streak" && (
            <>
              <button onClick={markYesNo} style={{flex:2,padding:"12px 0",background:col+"20",border:"2px solid "+col+"55",borderRadius:12,color:col,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Mark as Done</button>
              <button onClick={markFail} style={{flex:1,padding:"12px 0",background:"#ff6b6b10",border:"1px solid #ff6b6b33",borderRadius:12,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Fail</button>
            </>
          )}
          {!isDone && !isFail && tt!=="streak" && (
            <>
              <button onClick={markDone} style={{flex:2,padding:"12px 0",background:"#4dff9120",border:"2px solid #4dff9155",borderRadius:12,color:"#4dff91",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Complete</button>
              <button onClick={markFail} style={{flex:1,padding:"12px 0",background:"#ff6b6b10",border:"1px solid #ff6b6b33",borderRadius:12,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Fail</button>
            </>
          )}
          {(isDone || isFail) && (
            <button onClick={undo} style={{flex:2,padding:"12px 0",background:SURF2,border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Undo</button>
          )}
          <button onClick={function(){setDeleteOpen(true);}} style={{padding:"12px 14px",background:SURF2,border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Delete</button>
        </div>
      )}

      {deleteOpen && <DeleteConfirm onConfirm={props.onDelete} onClose={function(){setDeleteOpen(false);}} label="goal"/>}

      {/* Edit modal on top */}
      {editOpen && (
        <AddGoalModal initialItem={item} onClose={function(){setEditOpen(false);}} onSave={saveEdit} onDelete={function(){props.onDelete&&props.onDelete();props.onClose();}}/>
      )}
    </div>
  );
}


// ─── Habit Detail View ────────────────────────────────────────────────────────
function HabitDetailView(props) {
  var item  = props.item;
  var col   = CAT.habit;
  var today = todayDS();
  var log   = occDone(item);   // sorted array of done date strings
  var allOcc = item.occurrenceLog || {};
  var todayOcc = getOcc(item, today);
  var [tab,      setTab]      = useState("detail");
  var [editOpen, setEditOpen] = useState(false);
  var [deleteOpen,setDeleteOpen] = useState(false);
  var [selOccDS, setSelOccDS] = useState(props.selDS||today);
  var [weekOffset, setWeekOffset] = useState(0); // 0=this week, -1=last week, etc
  var [entryDS,  setEntryDS]  = useState(null);   // which day the entry sheet is open for
  var [entryVal, setEntryVal] = useState("");     // numeric input value

  var now       = new Date();
  var [calYear,  setCalYear]  = useState(now.getFullYear());
  var [calMonth, setCalMonth] = useState(now.getMonth());
  var doneToday = todayOcc.done;
  var isFail    = item.status === "failed";
  var freqLabel = item.frequency==="daily"?"Every day":item.frequency==="weekdays"?"Weekdays":item.frequency==="weekly"?"Weekly":"Custom";
  var tt          = item.trackingType || "streak";
  var subs        = item.milestones || [];
  var subsDone    = subs.filter(function(s){return s.done;}).length;
  var habitTarget = item.targetValue || 1;
  var numUnit     = item.unit || "";
  var selOcc      = getOcc(item, selOccDS);
  var todayVal    = todayOcc.value || 0;
  var selVal      = selOcc.value || 0;
  var isTodaySel  = selOccDS === today;
  var isPastSel   = selOccDS < today;
  var isFutureSel = selOccDS > today;
  var canEdit     = isTodaySel; // only today is editable

  function logValue(val) {
    var v = Math.max(0, val);
    var hit = v >= habitTarget;
    props.setItems(function(prev){return setOcc(prev, item.id, today, {value:v, done:hit, status:hit?"done":null});});
  }
  function logForDay(ds, val, status) {
    if(ds > today) return; // future locked
    var v = Math.max(0, Number(val)||0);
    var done = status==="done";
    props.setItems(function(prev){return setOcc(prev, item.id, ds, {value:v, done:done, status:status});});
    setEntryDS(null);
  }
  function clearDay(ds) {
    props.setItems(function(prev){
      return prev.map(function(x){
        if(x.id !== item.id) return x;
        var log2 = Object.assign({}, x.occurrenceLog || {});
        delete log2[ds];
        return Object.assign({}, x, {occurrenceLog:log2});
      });
    });
    setEntryDS(null);
  }

  function countInRange(from, to) {
    return log.filter(function(d){
      var dt = new Date(d+"T00:00:00");
      return dt >= from && dt <= to;
    }).length;
  }
  // log is already occDone(item) — sorted done dates — no change needed
  var wkStart = new Date(now); wkStart.setDate(now.getDate()-now.getDay()); wkStart.setHours(0,0,0,0);
  var moStart = new Date(now.getFullYear(), now.getMonth(), 1);
  var yrStart = new Date(now.getFullYear(), 0, 1);
  var thisWeek  = countInRange(wkStart, now);
  var thisMonth = countInRange(moStart, now);
  var thisYear  = countInRange(yrStart, now);
  var allTime   = log.length; // log is now occDone array

  // Monthly rate
  var daysInMonth = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate();
  var dayOfMonth  = now.getDate();
  var monthRate   = dayOfMonth > 0 ? Math.round((thisMonth / dayOfMonth) * 100) : 0;

  function calcStreak() {
    if(!log.length) return 0;
    var sorted = log.slice().sort().reverse();
    var yest = new Date(now); yest.setDate(now.getDate()-1);
    if(sorted[0] !== today && sorted[0] !== toDS(yest)) return 0;
    var s = 1;
    for(var i=1; i<sorted.length; i++) {
      var prev = new Date(sorted[i-1]+"T00:00:00");
      var curr = new Date(sorted[i]+"T00:00:00");
      var diff = Math.round((prev-curr)/86400000);
      // skip cancelled single dates
      var hasFailedInGap = false;
      for(var gi=1; gi<diff; gi++) {
        var gd = new Date(sorted[i-1]+"T00:00:00"); gd.setDate(gd.getDate()-gi);
        if(getOcc(item, toDS(gd)).status==="failed") { hasFailedInGap=true; break; }
      }
      if(diff === 1 && !hasFailedInGap) { s++; } else { break; }
    }
    return s;
  }
  function calcBest() {
    if(!log.length) return 0;
    var sorted = log.slice().sort();
    var best = 1; var cur = 1;
    for(var i=1; i<sorted.length; i++) {
      var prev = new Date(sorted[i-1]+"T00:00:00");
      var curr = new Date(sorted[i]+"T00:00:00");
      if(Math.round((curr-prev)/86400000) === 1) { cur++; if(cur>best) best=cur; } else { cur=1; }
    }
    return best;
  }
  var streak = calcStreak();
  var best   = calcBest();

  // Yearly bars
  var currentYear = now.getFullYear();
  var yearBars = [];
  for(var yi=currentYear-2; yi<=currentYear+2; yi++) {
    yearBars.push({year:yi, count:countInRange(new Date(yi,0,1), new Date(yi,11,31))});
  }
  var maxBar = Math.max.apply(null, yearBars.map(function(b){return b.count;})) || 1;

  // 7-day week cells
  var dow = now.getDay();
  var weekCells = [];
  for(var wi=0; wi<7; wi++) {
    var wd = new Date(now); wd.setDate(now.getDate()-dow+wi+(weekOffset*7));
    var ds = toDS(wd);
    weekCells.push({ds:ds,done:getOcc(item,ds).done,failed:getOcc(item,ds).status==="failed",isToday:ds===today,isFuture:ds>today,day:["Su","Mo","Tu","We","Th","Fr","Sa"][wi],date:wd.getDate()});
  }

  // 7-day bar chart (last 7 days, oldest left)
  var barCells = [];
  for(var bi=6; bi>=0; bi--) {
    var bd = new Date(now); bd.setDate(now.getDate()-bi);
    var bds = toDS(bd);
    barCells.push({ds:bds, done:log.indexOf(bds)!==-1, isToday:bds===today, day:["Su","Mo","Tu","We","Th","Fr","Sa"][bd.getDay()]});
  }

  // Actions
  function toggleToday() {
    props.setItems(function(prev){return setOcc(prev, item.id, today, {done:!doneToday, value:doneToday?0:1, status:doneToday?null:"done"});});
  }
  function toggleSub(subId) {
    var newSubs = subs.map(function(s){
      if(s.id !== subId) return s;
      return Object.assign({}, s, {done:!s.done});
    });
    var done  = newSubs.filter(function(s){return s.done;}).length;
    var total = newSubs.length;
    var allDone = total > 0 && done === total;
    props.setItems(function(prev){
      var next = prev.map(function(x){
        if(x.id !== item.id) return x;
        return Object.assign({}, x, {milestones:newSubs});
      });
      return setOcc(next, item.id, today, {done:allDone, value:allDone?1:0});
    });
  }
  function markFail() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"failed",failedAt:new Date()}):x;});});
  }
  function undoFail() {
    props.setItems(function(prev){return prev.map(function(x){return x.id===item.id?Object.assign({},x,{status:"active",failedAt:null}):x;});});
  }
  function saveEdit(updated) {
    props.setItems(function(prev){return prev.map(function(x){return x.id===updated.id?updated:x;});});
    setEditOpen(false);
  }

  var detailSwipe = useSwipe({
    onDown:  function(){ props.onClose(); },
    onLeft:  function(){ (function(){var d=occDates(item).sort();var i=d.indexOf(selOccDS);if(i>=0&&i<d.length-1)setSelOccDS(d[i+1]);})(); },
    onRight: function(){ (function(){var d=occDates(item).sort();var i=d.indexOf(selOccDS);if(i>0)setSelOccDS(d[i-1]);})(); },
  });

  return (

    <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,background:BG,zIndex:200,display:"flex",flexDirection:"column",maxWidth:480,margin:"0 auto",overflow:"hidden"}}
      onTouchStart={detailSwipe.onTouchStart} onTouchMove={detailSwipe.onTouchMove} onTouchEnd={detailSwipe.onTouchEnd}>

      <div style={{background:col+"12",borderBottom:"1px solid "+col+"22",flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:12,padding:"14px 16px 12px"}}>
          <button onClick={props.onClose} style={{background:"none",border:"none",color:MUTED,fontSize:22,cursor:"pointer",lineHeight:1,padding:"0 6px 0 0",fontFamily:"inherit"}}>{"<"}</button>
          <div style={{width:38,height:38,borderRadius:10,background:col+"22",border:"1.5px solid "+col+"55",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{item.emoji||"+"}</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:17,fontWeight:700,color:TXT,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item.title}</div>
            <div style={{fontSize:11,color:MUTED,marginTop:1}}>{freqLabel}</div>
          </div>
          <button onClick={function(){setEditOpen(true);}} style={{background:col+"20",border:"1px solid "+col+"44",borderRadius:8,color:col,fontSize:12,fontWeight:700,cursor:"pointer",padding:"6px 14px",fontFamily:"inherit",flexShrink:0}}>Edit</button>
        </div>
        <div style={{display:"flex",borderTop:"1px solid "+BDR}}>
          {[{k:"detail",l:"Detail"},{k:"stats",l:"Statistics"}].map(function(t){
            var on = tab===t.k;
            return (
              <button key={t.k} onClick={function(){setTab(t.k);}} style={{flex:1,padding:"10px 0",background:"transparent",border:"none",cursor:"pointer",fontFamily:"inherit",fontSize:13,fontWeight:on?700:400,color:on?col:MUTED,borderBottom:on?"2px solid "+col:"2px solid transparent"}}>
                {t.l}
              </button>
            );
          })}
        </div>
      </div>

      {/* Occurrence banner — always show for habits (every day is an occurrence) */}
      <OccurrenceBanner item={item} selDS={selOccDS} col={col}
        onPrev={(function(){
          var allDs = occDates(item).sort();
          var idx = allDs.indexOf(selOccDS);
          return idx>0 ? function(){setSelOccDS(allDs[idx-1]);} : null;
        })()}
        onNext={(function(){
          var allDs = occDates(item).sort();
          var idx = allDs.indexOf(selOccDS);
          return (idx>=0 && idx<allDs.length-1) ? function(){setSelOccDS(allDs[idx+1]);} : null;
        })()}/>

      {/* ── Detail tab ── */}
      {tab==="detail" && (
        <div style={{flex:1,overflow:"auto",padding:"20px 16px 110px"}}>

          {/* Tracker hero — type aware */}
          {(tt==="streak") && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+(doneToday?"#4dff9144":col+"33"),padding:"16px",marginBottom:16,textAlign:"center"}}>
              <div style={{fontSize:36,marginBottom:8}}>{item.emoji||"+"}</div>
              <div style={{fontSize:32,fontWeight:700,color:doneToday?"#4dff91":col,lineHeight:1}}>{streak}</div>
              <div style={{fontSize:13,color:MUTED,marginTop:4}}>day streak</div>
              <div style={{display:"flex",justifyContent:"center",gap:24,marginTop:14}}>
                <div style={{textAlign:"center"}}>
                  <div style={{fontSize:18,fontWeight:700,color:MUTED}}>{best}</div>
                  <div style={{fontSize:10,color:MUTED,marginTop:2}}>BEST</div>
                </div>
                <div style={{textAlign:"center"}}>
                  <div style={{fontSize:18,fontWeight:700,color:monthRate>=80?"#4dff91":monthRate>=50?col:"#ffaa4d"}}>{monthRate+"%"}</div>
                  <div style={{fontSize:10,color:MUTED,marginTop:2}}>THIS MONTH</div>
                </div>
                <div style={{textAlign:"center"}}>
                  <div style={{fontSize:18,fontWeight:700,color:MUTED}}>{allTime}</div>
                  <div style={{fontSize:10,color:MUTED,marginTop:2}}>ALL TIME</div>
                </div>
              </div>
            </div>
          )}
          {(tt==="numeric") && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+col+"33",padding:"20px 16px",marginBottom:16,display:"flex",flexDirection:"column",alignItems:"center",gap:12}}>
              <div style={{fontSize:11,color:MUTED}}>{(item.resetMode==="cumulative"?"Cumulative":"Today")+" vs target"}</div>
              <div style={{fontSize:44,fontWeight:700,color:todayVal>=habitTarget?"#4dff91":col,lineHeight:1}}>
                {todayVal}<span style={{fontSize:18,color:MUTED,fontWeight:400}}>{numUnit?" "+numUnit:""}</span>
              </div>
              <div style={{fontSize:13,color:MUTED}}>{"of "+habitTarget+(numUnit?" "+numUnit:"")}</div>
              <div style={{height:8,background:BDR,borderRadius:4,width:"100%",maxWidth:260}}>
                <div style={{height:"100%",background:todayVal>=habitTarget?"#4dff91":col,borderRadius:4,width:Math.min(100,Math.round((todayVal/habitTarget)*100))+"%"}}/>
              </div>
              {!isFail && (
                <div style={{display:"flex",gap:8,marginTop:4}}>
                  <button onClick={function(){logValue(Math.max(0,todayVal-1));}} style={{padding:"8px 14px",background:"transparent",border:"1px solid "+BDR,borderRadius:9,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>-1</button>
                  <button onClick={function(){logValue(todayVal+1);}} style={{padding:"8px 16px",background:col+"20",border:"1px solid "+col+"44",borderRadius:9,color:col,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>+1</button>
                  <button onClick={function(){logValue(habitTarget);}} style={{padding:"8px 14px",background:col+"30",border:"1px solid "+col+"66",borderRadius:9,color:col,fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Done</button>
                </div>
              )}
            </div>
          )}
          {(tt==="duration") && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+col+"33",padding:"20px 16px",marginBottom:16,display:"flex",flexDirection:"column",alignItems:"center",gap:12}}>
              <div style={{fontSize:11,color:MUTED}}>{(item.resetMode==="cumulative"?"Total time":"Today")+" vs target"}</div>
              <div style={{fontSize:44,fontWeight:700,color:todayVal>=habitTarget?"#4dff91":col,lineHeight:1}}>
                {todayVal}<span style={{fontSize:18,color:MUTED,fontWeight:400}}>{numUnit?" "+numUnit:""}</span>
              </div>
              <div style={{fontSize:13,color:MUTED}}>{"of "+habitTarget+(numUnit?" "+numUnit:"")}</div>
              <div style={{height:8,background:BDR,borderRadius:4,width:"100%",maxWidth:260}}>
                <div style={{height:"100%",background:todayVal>=habitTarget?"#4dff91":col,borderRadius:4,width:Math.min(100,Math.round((todayVal/habitTarget)*100))+"%"}}/>
              </div>
              {!isFail && (
                <div style={{display:"flex",gap:8,marginTop:4}}>
                  <button onClick={function(){logValue(Math.max(0,todayVal-5));}} style={{padding:"8px 14px",background:"transparent",border:"1px solid "+BDR,borderRadius:9,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>-5</button>
                  <button onClick={function(){logValue(todayVal+10);}} style={{padding:"8px 14px",background:col+"20",border:"1px solid "+col+"44",borderRadius:9,color:col,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>+10</button>
                  <button onClick={function(){logValue(todayVal+30);}} style={{padding:"8px 14px",background:col+"30",border:"1px solid "+col+"66",borderRadius:9,color:col,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>+30</button>
                </div>
              )}
            </div>
          )}

          {/* 7-day grid */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
            <div style={{display:"flex",alignItems:"center",marginBottom:12}}>
              <button onClick={function(){setWeekOffset(function(o){return o-1;});}} style={{background:"none",border:"none",color:MUTED,fontSize:16,cursor:"pointer",padding:"0 8px",fontFamily:"inherit"}}>{"<"}</button>
              <div style={{flex:1,fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,textAlign:"center"}}>{weekOffset===0?"THIS WEEK":weekOffset===-1?"LAST WEEK":weekOffset===1?"NEXT WEEK":(weekOffset>0?"+"+weekOffset+" WEEKS":weekOffset+" WEEKS")}</div>
              <button onClick={function(){setWeekOffset(function(o){return o+1;});}} style={{background:"none",border:"none",color:MUTED,fontSize:16,cursor:"pointer",padding:"0 8px",fontFamily:"inherit"}}>{">"}</button>
            </div>
            <div style={{display:"flex",gap:4}}>
              {weekCells.map(function(cell){
                var cellFailed = cell.failed;
                var cellBg  = cellFailed?"#ff6b6b18":cell.done?(cell.isToday?col:col+"77"):cell.isToday?col+"22":cell.isFuture?BG:SURF3;
                var cellBrd = cell.isToday?"2px solid "+(cell.done?"#4dff91":col):cellFailed?"1px solid #ff6b6b44":cell.isFuture?"1px solid "+DIM:"1px solid "+(cell.done?col+"44":BDR);
                return (
                  <div key={cell.ds} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}
                    onClick={cell.isFuture?null:cell.isToday?function(){toggleToday();}:function(){setEntryDS(cell.ds);setEntryVal(String(getOcc(item,cell.ds).value||""));}}>
                    <span style={{fontSize:8,fontWeight:cell.isToday?700:400,color:cell.isToday?col:cell.isFuture?DIM:MUTED}}>{cell.day}</span>
                    <div style={{width:"100%",height:30,borderRadius:cell.isToday?8:5,background:cellBg,border:cellBrd,display:"flex",alignItems:"center",justifyContent:"center",cursor:cell.isFuture?"default":"pointer",opacity:cell.isFuture?0.35:1}}>
                      {cell.done   && <span style={{fontSize:9,color:"#fff",fontWeight:900}}>v</span>}
                      {cellFailed  && <span style={{fontSize:9,color:"#ff6b6b",fontWeight:900}}>x</span>}
                      {!cell.done && !cellFailed && cell.isToday && <span style={{fontSize:9,color:col,fontWeight:700}}>+</span>}
                      {!cell.done && !cellFailed && !cell.isToday && !cell.isFuture && <span style={{fontSize:9,color:DIM}}>+</span>}
                    </div>
                    <span style={{fontSize:8,color:cell.isToday?col:DIM}}>{cell.date}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Milestone checklist (if applicable) */}
          {tt==="milestone" && subs.length > 0 && (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,marginBottom:12}}>{"CHECKLIST ("+subsDone+"/"+subs.length+")"}</div>
              {subs.map(function(s, si){
                return (
                  <div key={s.id} onClick={function(){toggleSub(s.id);}}
                    style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:si<subs.length-1?"1px solid "+BDR:"none",cursor:"pointer"}}>
                    <div style={{width:20,height:20,borderRadius:6,border:"2px solid "+(s.done?"#4dff91":col),background:s.done?"#4dff9120":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                      {s.done && <span style={{fontSize:11,color:"#4dff91",fontWeight:900}}>v</span>}
                    </div>
                    <span style={{fontSize:13,color:s.done?MUTED:TXT,textDecoration:s.done?"line-through":"none"}}>{s.title}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Info table */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
            {[
              {label:"Frequency",         val:freqLabel},
              {label:"Total completions", val:String(allTime)},
              {label:"Best streak",       val:best+" days"},
              {label:"Started",           val:item.createdAt?fmtShort(new Date(item.createdAt)):"--"},
            ].map(function(row, ri){
              return (
                <div key={row.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:ri<3?"1px solid "+BDR:"none"}}>
                  <span style={{fontSize:13,color:MUTED}}>{row.label}</span>
                  <span style={{fontSize:13,fontWeight:600,color:TXT}}>{row.val}</span>
                </div>
              );
            })}
          </div>

          {item.notes ? (
            <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px"}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,marginBottom:8}}>NOTES</div>
              <div style={{fontSize:13,color:TXT,lineHeight:1.6,whiteSpace:"pre-wrap"}}>{item.notes}</div>
            </div>
          ) : null}

        </div>
      )}

      {/* ── Statistics tab ── */}
      {tab==="stats" && (
        <div style={{flex:1,overflow:"auto",padding:"20px 16px 40px"}}>

          {/* Occurrence history */}
          <div style={{marginBottom:16}}>
            <OccurrenceHistory item={item} col={col} unit={item.unit||""} onOpen={function(ds){setSelOccDS(ds);setTab("detail");}}/>
          </div>

          {/* Monthly calendar */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"14px",marginBottom:16}}>
            {/* Nav */}
            <div style={{display:"flex",alignItems:"center",marginBottom:12}}>
              <button onClick={function(){
                if(calMonth===0){setCalMonth(11);setCalYear(calYear-1);}
                else setCalMonth(calMonth-1);
              }} style={{background:"none",border:"none",color:MUTED,fontSize:18,cursor:"pointer",padding:"0 8px",fontFamily:"inherit"}}>{"<"}</button>
              <div style={{flex:1,textAlign:"center",fontSize:13,fontWeight:700,color:TXT}}>
                {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][calMonth]+" "+calYear}
              </div>
              <button onClick={function(){
                if(calMonth===11){setCalMonth(0);setCalYear(calYear+1);}
                else setCalMonth(calMonth+1);
              }} style={{background:"none",border:"none",color:MUTED,fontSize:18,cursor:"pointer",padding:"0 8px",fontFamily:"inherit"}}>{">"}</button>
            </div>
            {/* Day labels */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",marginBottom:4}}>
              {["Su","Mo","Tu","We","Th","Fr","Sa"].map(function(d){
                return <div key={d} style={{textAlign:"center",fontSize:9,fontWeight:700,color:MUTED,paddingBottom:4}}>{d}</div>;
              })}
            </div>
            {/* Calendar grid — tap past days to log entries */}
            {(function(){
              var firstDow = new Date(calYear, calMonth, 1).getDay();
              var daysInMo = new Date(calYear, calMonth+1, 0).getDate();
              var calCells = [];
              for(var ci=0; ci<firstDow; ci++) calCells.push(null);
              for(var di=1; di<=daysInMo; di++) calCells.push(di);
              while(calCells.length%7!==0) calCells.push(null);
              return (
                <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2}}>
                  {calCells.map(function(day, idx){
                    if(!day) return <div key={idx}/>;
                    var ds = calYear+"-"+String(calMonth+1).padStart(2,"0")+"-"+String(day).padStart(2,"0");
                    var occ   = getOcc(item, ds);
                    var done  = occ.done;
                    var failed = occ.status==="failed";
                    var isT   = ds === today;
                    var isFut = ds > today;
                    var bg    = failed?"#ff6b6b22":done?col:isT?col+"22":"transparent";
                    var brd   = isT?"1.5px solid "+col:failed?"1px solid #ff6b6b44":done?"1px solid "+col+"66":"1px solid transparent";
                    var txtC  = failed?"#ff6b6b":done?"#fff":isT?col:isFut?DIM:MUTED;
                    return (
                      <div key={idx} onClick={isFut?null:function(){setEntryDS(ds);}}
                        style={{padding:"5px 2px",borderRadius:7,background:bg,border:brd,textAlign:"center",cursor:isFut?"default":"pointer",opacity:isFut?0.35:1}}>
                        <div style={{fontSize:11,fontWeight:done||isT||failed?700:400,color:txtC}}>{day}</div>
                        {done   && <div style={{fontSize:7,color:"#fff",lineHeight:1}}>{"v"}</div>}
                        {failed && <div style={{fontSize:7,color:"#ff6b6b",lineHeight:1}}>{"x"}</div>}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
            {/* Legend */}
            <div style={{display:"flex",gap:14,marginTop:10,justifyContent:"center"}}>
              <div style={{display:"flex",alignItems:"center",gap:4}}>
                <div style={{width:10,height:10,borderRadius:3,background:col}}/>
                <span style={{fontSize:9,color:MUTED}}>Done</span>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:4}}>
                <div style={{width:10,height:10,borderRadius:3,background:"#ff6b6b22",border:"1px solid #ff6b6b44"}}/>
                <span style={{fontSize:9,color:MUTED}}>Failed</span>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:4}}>
                <div style={{width:10,height:10,borderRadius:3,background:"transparent",border:"1.5px solid "+col}}/>
                <span style={{fontSize:9,color:MUTED}}>Today</span>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:4}}>
                <div style={{width:10,height:10,borderRadius:3,background:DIM}}/>
                <span style={{fontSize:9,color:MUTED}}>Not logged</span>
              </div>
            </div>
          </div>


          {/* No data state */}
          {allTime===0 && !isFail && (
            <div style={{textAlign:"center",padding:"32px 16px",background:SURF2,borderRadius:14,border:"1px solid "+BDR,marginBottom:16}}>
              <div style={{fontSize:32,marginBottom:10}}>{"+"}</div>
              <div style={{fontSize:15,fontWeight:700,color:TXT,marginBottom:6}}>No data yet</div>
              <div style={{fontSize:13,color:MUTED}}>Complete this habit to see stats here</div>
            </div>
          )}
          {/* Streak */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px",marginBottom:16}}>
            <div style={{fontSize:12,fontWeight:700,color:MUTED,background:SURF3,padding:"3px 10px",borderRadius:20,border:"1px solid "+BDR,display:"inline-block",marginBottom:14}}>Streak</div>
            <div style={{display:"flex"}}>
              <div style={{flex:1,textAlign:"center",paddingRight:16,borderRight:"1px solid "+BDR}}>
                <div style={{fontSize:11,color:MUTED,marginBottom:6}}>Current</div>
                <div style={{fontSize:32,fontWeight:700,color:streak>0?col:MUTED,lineHeight:1}}>{streak}</div>
                <div style={{fontSize:12,color:streak>0?col:MUTED,marginTop:4}}>{streak===1?"DAY":"DAYS"}</div>
              </div>
              <div style={{flex:1,textAlign:"center",paddingLeft:16}}>
                <div style={{fontSize:11,color:MUTED,marginBottom:6}}>Best</div>
                <div style={{fontSize:32,fontWeight:700,color:best>0?col:MUTED,lineHeight:1}}>{best}</div>
                <div style={{fontSize:12,color:best>0?col:MUTED,marginTop:4}}>{best===1?"DAY":"DAYS"}</div>
              </div>
            </div>
          </div>

          {/* Times completed */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px",marginBottom:16}}>
            <div style={{fontSize:12,fontWeight:700,color:MUTED,background:SURF3,padding:"3px 10px",borderRadius:20,border:"1px solid "+BDR,display:"inline-block",marginBottom:14}}>Times completed</div>
            {[
              {label:"This week",  val:thisWeek},
              {label:"This month", val:thisMonth},
              {label:"This year",  val:thisYear},
              {label:"All",        val:allTime},
            ].map(function(row, ri){
              return (
                <div key={row.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 0",borderBottom:ri<3?"1px solid "+BDR:"none"}}>
                  <span style={{fontSize:14,color:TXT}}>{row.label}</span>
                  <span style={{fontSize:14,fontWeight:700,color:row.val>0?col:MUTED}}>{row.val}</span>
                </div>
              );
            })}
          </div>

          {/* 7-day bar chart */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px",marginBottom:16}}>
            <div style={{fontSize:12,fontWeight:700,color:MUTED,background:SURF3,padding:"3px 10px",borderRadius:20,border:"1px solid "+BDR,display:"inline-block",marginBottom:14}}>Last 7 days</div>
            <div style={{display:"flex",alignItems:"flex-end",gap:6,height:64,marginBottom:8}}>
              {barCells.map(function(cell){
                return (
                  <div key={cell.ds} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4,height:"100%",justifyContent:"flex-end"}}>
                    <div style={{width:"100%",borderRadius:"3px 3px 0 0",background:cell.done?(cell.isToday?"#4dff91":col):DIM,height:cell.done?"100%":"20%"}}/>
                  </div>
                );
              })}
            </div>
            <div style={{display:"flex",gap:6}}>
              {barCells.map(function(cell){
                return (
                  <div key={cell.ds} style={{flex:1,textAlign:"center",fontSize:9,color:cell.isToday?col:MUTED,fontWeight:cell.isToday?700:400}}>{cell.day}</div>
                );
              })}
            </div>
          </div>

          {/* Monthly completion rate */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px",marginBottom:16}}>
            <div style={{fontSize:12,fontWeight:700,color:MUTED,background:SURF3,padding:"3px 10px",borderRadius:20,border:"1px solid "+BDR,display:"inline-block",marginBottom:14}}>This month</div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <span style={{fontSize:14,color:TXT}}>Completion rate</span>
              <span style={{fontSize:20,fontWeight:700,color:monthRate>=80?"#4dff91":monthRate>=50?col:"#ffaa4d"}}>{monthRate+"%"}</span>
            </div>
            <div style={{height:8,background:BDR,borderRadius:4}}>
              <div style={{height:"100%",background:monthRate>=80?"#4dff91":monthRate>=50?col:"#ffaa4d",borderRadius:4,width:monthRate+"%"}}/>
            </div>
            <div style={{fontSize:11,color:MUTED,marginTop:8}}>{thisMonth+" of "+dayOfMonth+" days completed"}</div>
          </div>

          {/* Yearly chart */}
          <div style={{background:SURF2,borderRadius:14,border:"1px solid "+BDR,padding:"16px"}}>
            <div style={{fontSize:12,fontWeight:700,color:MUTED,marginBottom:4}}>Yearly view</div>
            <div style={{fontSize:11,color:MUTED,marginBottom:16}}>Times completed</div>
            <div style={{display:"flex",alignItems:"flex-end",gap:8,height:80,marginBottom:8}}>
              {yearBars.map(function(b){
                var barH = b.count > 0 ? Math.max(6, Math.round((b.count/maxBar)*64)) : 4;
                var isCur = b.year === currentYear;
                return (
                  <div key={b.year} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                    {b.count > 0 && <div style={{fontSize:9,color:isCur?col:MUTED}}>{b.count}</div>}
                    <div style={{width:"100%",height:barH,background:isCur?col:BDR2,borderRadius:"3px 3px 0 0"}}/>
                  </div>
                );
              })}
            </div>
            <div style={{display:"flex",gap:8}}>
              {yearBars.map(function(b){
                var isCur = b.year === currentYear;
                return (
                  <div key={b.year} style={{flex:1,textAlign:"center",fontSize:10,color:isCur?col:MUTED,fontWeight:isCur?700:400}}>{b.year}</div>
                );
              })}
            </div>
          </div>

        </div>
      )}

      {/* Bottom action bar */}
      {tab==="detail" && (
        <div style={{position:"absolute",bottom:0,left:0,right:0,maxWidth:480,margin:"0 auto",background:SURF,borderTop:"1px solid "+BDR,padding:"10px 16px 28px",display:"flex",gap:8}}>
          {!isFail && (
            <>
              <button onClick={toggleToday} style={{flex:2,padding:"12px 0",background:doneToday?"#4dff9120":"transparent",border:"2px solid "+(doneToday?"#4dff9155":col+"55"),borderRadius:12,color:doneToday?"#4dff91":col,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                {doneToday?"Done today - undo":"Mark done today"}
              </button>
              <button onClick={markFail} style={{flex:1,padding:"12px 0",background:"#ff6b6b10",border:"1px solid #ff6b6b33",borderRadius:12,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Fail</button>
            </>
          )}
          {isFail && (
            <button onClick={undoFail} style={{flex:2,padding:"12px 0",background:SURF2,border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Undo</button>
          )}
          <button onClick={function(){setDeleteOpen(true);}} style={{padding:"12px 14px",background:SURF2,border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Delete</button>
        </div>
      )}

      {deleteOpen && <DeleteConfirm onConfirm={props.onDelete} onClose={function(){setDeleteOpen(false);}} label="habit"/>}
      {editOpen && (
        <AddHabitModal initialItem={item} onClose={function(){setEditOpen(false);}} onSave={saveEdit} onDelete={function(){props.onDelete&&props.onDelete();props.onClose();}}/>
      )}

      {/* ── Past entry editor — bottom sheet ── */}
      {entryDS && (
        <div style={{position:"absolute",top:0,left:0,right:0,bottom:0,zIndex:150,display:"flex",flexDirection:"column"}}>
          <div onClick={function(){setEntryDS(null);setEntryVal("");}} style={{flex:1,background:"rgba(0,0,0,0.55)"}}/>
          <div style={{background:SURF,borderTop:"2px solid "+BDR2,borderRadius:"20px 20px 0 0",padding:"20px 18px 36px",flexShrink:0}}>
            {/* Handle */}
            <div style={{width:36,height:4,borderRadius:2,background:BDR2,margin:"0 auto 16px"}}/>
            {/* Header */}
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
              <div>
                <div style={{fontSize:16,fontWeight:700,color:TXT}}>
                  {(function(){
                    var d = new Date(entryDS+"T00:00:00");
                    var mo = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()];
                    return mo+" "+d.getDate()+", "+d.getFullYear();
                  })()}
                </div>
                <div style={{fontSize:11,color:MUTED,marginTop:2}}>
                  {entryDS===today?"Today — log your progress":"Past entry — tap to log"}
                </div>
              </div>
              <button onClick={function(){setEntryDS(null);setEntryVal("");}} style={{background:"none",border:"none",color:MUTED,fontSize:20,cursor:"pointer",padding:"4px 8px",fontFamily:"inherit"}}>x</button>
            </div>

            {/* Streak type */}
            {tt==="streak" && (
              <div style={{display:"flex",gap:10}}>
                <button onClick={function(){logForDay(entryDS,1,"done");}} style={{flex:1,padding:"14px 0",background:"#4dff9120",border:"2px solid #4dff9144",borderRadius:12,color:"#4dff91",fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                  {"v  Done"}
                </button>
                <button onClick={function(){logForDay(entryDS,0,"failed");}} style={{flex:1,padding:"14px 0",background:"#ff6b6b12",border:"2px solid #ff6b6b44",borderRadius:12,color:"#ff6b6b",fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                  {"x  Failed"}
                </button>
                {getOcc(item,entryDS).status && (
                  <button onClick={function(){clearDay(entryDS);}} style={{padding:"14px 16px",background:SURF2,border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Clear</button>
                )}
              </div>
            )}

            {/* Numeric / Duration type */}
            {(tt==="numeric"||tt==="duration") && (
              <div>
                <div style={{fontSize:12,color:MUTED,marginBottom:8}}>
                  {tt==="duration"?"Time spent":"Count"}
                  {numUnit?" ("+numUnit+")":""}
                  {" — target: "+habitTarget+(numUnit?" "+numUnit:"")}
                </div>
                <div style={{display:"flex",gap:10,marginBottom:12}}>
                  <input type="number" min={0} value={entryVal}
                    onChange={function(e){setEntryVal(e.target.value);}}
                    placeholder={"0"+(numUnit?" "+numUnit:"")}
                    style={{flex:1,background:SURF2,border:"1px solid "+BDR,borderRadius:10,padding:"12px 14px",color:TXT,fontSize:20,fontWeight:700,fontFamily:"inherit",outline:"none",textAlign:"center"}}/>
                </div>
                <div style={{display:"flex",gap:8,marginBottom:10}}>
                  {(tt==="duration"?[5,10,15,30,45,60]:[1,2,3,5]).map(function(n){
                    return <button key={n} onClick={function(){setEntryVal(String(n));}} style={{flex:1,padding:"8px 0",background:SURF2,border:"1px solid "+BDR,borderRadius:8,color:MUTED,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>{"+"+n}</button>;
                  })}
                </div>
                <div style={{display:"flex",gap:10}}>
                  <button onClick={function(){logForDay(entryDS,Number(entryVal)||0,Number(entryVal||0)>=habitTarget?"done":"skipped");}} style={{flex:2,padding:"13px 0",background:col+"20",border:"2px solid "+col+"55",borderRadius:12,color:col,fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Save</button>
                  <button onClick={function(){logForDay(entryDS,0,"failed");}} style={{flex:1,padding:"13px 0",background:"#ff6b6b10",border:"1px solid #ff6b6b33",borderRadius:12,color:"#ff6b6b",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Failed</button>
                  {getOcc(item,entryDS).status && (
                    <button onClick={function(){clearDay(entryDS);}} style={{padding:"13px 14px",background:SURF2,border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Clear</button>
                  )}
                </div>
              </div>
            )}

            {/* Milestone type */}
            {tt==="milestone" && (
              <div style={{display:"flex",gap:10}}>
                <button onClick={function(){logForDay(entryDS,subs.length,"done");}} style={{flex:1,padding:"14px 0",background:"#4dff9120",border:"2px solid #4dff9144",borderRadius:12,color:"#4dff91",fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                  {"v  All done"}
                </button>
                <button onClick={function(){logForDay(entryDS,0,"failed");}} style={{flex:1,padding:"14px 0",background:"#ff6b6b12",border:"2px solid #ff6b6b44",borderRadius:12,color:"#ff6b6b",fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                  {"x  Failed"}
                </button>
                {getOcc(item,entryDS).status && (
                  <button onClick={function(){clearDay(entryDS);}} style={{padding:"14px 16px",background:SURF2,border:"1px solid "+BDR,borderRadius:12,color:MUTED,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Clear</button>
                )}
              </div>
            )}

            {/* Day note */}
            <div style={{marginTop:16}}>
              <div style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:0.8,marginBottom:6}}>NOTE FOR THIS DAY</div>
              <textarea
                value={entryVal.startsWith("__note__")?entryVal.slice(8):getOcc(item,entryDS).notes||""}
                onChange={function(e){
                  props.setItems(function(prev){return setOcc(prev, item.id, entryDS, {notes:e.target.value});});
                }}
                placeholder="Add a note for this entry..."
                rows={2}
                style={{width:"100%",background:SURF3,border:"1px solid "+BDR,borderRadius:8,padding:"8px 10px",color:TXT,fontSize:13,fontFamily:"inherit",outline:"none",resize:"none",boxSizing:"border-box"}}/>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  var [screen,  setScreen]  = useState("calendar");
  var [modal,   setModal]   = useState(null);
  var [editId,    setEditId]    = useState(null);
  var [detailId,  setDetailId]  = useState(null);
  var [detailDate, setDetailDate] = useState(null);
  var [timerState,  setTimerState]  = useState({});
  var [calFilters,  setCalFilters]  = useState({event:true,task:true,habit:true,goal:true});
  var [items, setItems] = useState(function(){
    try {
      var saved = localStorage.getItem("tracker_items");
      if(saved) {
        var parsed = JSON.parse(saved);
        // Re-hydrate Date objects stored as strings
        return parsed.map(function(item){
          var out = Object.assign({}, item);
          if(out.deadline   && typeof out.deadline   === "string") out.deadline   = new Date(out.deadline);
          if(out.startDate  && typeof out.startDate  === "string") out.startDate  = new Date(out.startDate);
          if(out.endDate    && typeof out.endDate    === "string") out.endDate    = new Date(out.endDate);
          if(out.createdAt  && typeof out.createdAt  === "string") out.createdAt  = new Date(out.createdAt);
          if(out.completedAt&& typeof out.completedAt=== "string") out.completedAt= new Date(out.completedAt);
          if(out.failedAt   && typeof out.failedAt   === "string") out.failedAt   = new Date(out.failedAt);
          return out;
        });
      }
    } catch(e) {}
    return makeSeeds();
  });

  // Persist items to localStorage on every change
  useEffect(function(){
    try { localStorage.setItem("tracker_items", JSON.stringify(items)); } catch(e) {}
  }, [items]);

  function saveItem(item) {
    setItems(function(prev){
      var exists = prev.filter(function(x){return x.id===item.id;}).length > 0;
      if(exists) return prev.map(function(x){return x.id===item.id?item:x;});
      return [...prev, item];
    });
    setModal(null);
    setEditId(null);
  }

  function openAdd(type) {
    if(type==="goal"||type==="habit"||type==="task"||type==="event") { setModal(type); return; }
    setModal("picker");
  }
  function openAddForScreen() {
    if(screen==="goals")   return openAdd("goal");
    if(screen==="habits")  return openAdd("habit");
    if(screen==="tasks")   return openAdd("task");
    if(screen==="events")  return openAdd("event");
    setModal("picker");
  }

  // Placeholder for detail — just opens edit for now
  function deleteItem(id) {
    setItems(function(prev){return prev.filter(function(x){return x.id!==id;});});
    setDetailId(null);
  }
  function cancelItem(id, mode, fromDS) {
    // mode: "all" | "from" | "single"
    // fromDS: only used for "from" and "single" modes
    setItems(function(prev){return prev.map(function(x){
      if(x.id!==id) return x;
      if(mode==="all") {
        // Cancel entire recurring series — set endDate to yesterday
        var r = Object.assign({}, x.recurrence||{});
        var yesterday = new Date(); yesterday.setDate(yesterday.getDate()-1);
        r.endType = "date"; r.endDate = toDS(yesterday);
        return Object.assign({},x,{recurrence:r,status:"cancelled"});
      }
      if(mode==="from") {
        // Cancel from a date forward — update recurrence end
        var r2 = Object.assign({}, x.recurrence||{});
        var prev2 = new Date(fromDS+"T00:00:00"); prev2.setDate(prev2.getDate()-1);
        r2.endType = "date"; r2.endDate = toDS(prev2);
        return Object.assign({},x,{recurrence:r2});
      }
      if(mode==="single") {
        // Cancel single occurrence — add to cancelledDates array
        var cancelled = (x.cancelledDates||[]).filter(function(d){return d!==fromDS;});
        cancelled.push(fromDS);
        return Object.assign({},x,{cancelledDates:cancelled});
      }
      return x;
    });});
    setDetailId(null);
  }

  function openDetail(id, ds) { setDetailId(id); setDetailDate(ds||null); }

  var editItem   = editId   ? items.filter(function(i){return i.id===editId;  })[0]||null : null;
  var detailItem = detailId ? items.filter(function(i){return i.id===detailId;})[0]||null : null;

  var gCount  = items.filter(function(i){return i.type==="goal";}).length;
  var hCount  = items.filter(function(i){return i.type==="habit";}).length;
  var tActive = items.filter(function(i){return i.type==="task"&&i.status==="active";}).length;
  var tOver   = items.filter(function(i){return i.type==="task"&&i.status==="active"&&i.deadline&&new Date(i.deadline)<new Date();}).length;
  var eCount  = items.filter(function(i){return i.type==="event";}).length;

  var headerInfo = {
    calendar:{title:"Calendar",  sub:new Date().toLocaleDateString("en-US",{month:"long",year:"numeric"}), col:CAT.calendar},
  };
  var hi = headerInfo["calendar"];

  return (
    <div style={{fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",background:BG,color:TXT,height:"100dvh",display:"flex",flexDirection:"column",maxWidth:480,margin:"0 auto",overflow:"hidden",position:"relative"}}>

      {screen==="calendar" && <Header title={hi.title} sub={hi.sub} col={hi.col} onAdd={openAddForScreen} calFilters={calFilters} setCalFilters={setCalFilters}/>}

      {screen==="calendar" && <CalendarScreen items={items} onOpen={openDetail} onAdd={openAddForScreen} calFilters={calFilters}/>}
      {screen==="events"   && <EventsScreen  items={items} setItems={setItems} onOpen={openDetail} onAdd={openAddForScreen}/>}
      {screen==="tasks"    && <TasksScreen   items={items} setItems={setItems} onOpen={openDetail} onAdd={openAddForScreen}/>}
      {screen==="habits"   && <HabitsScreen  items={items} setItems={setItems} onOpen={openDetail} onAdd={openAddForScreen}/>}
      {screen==="goals"    && <GoalsScreen   items={items} setItems={setItems} onOpen={openDetail} onAdd={openAddForScreen}/>}

      <NavBar screen={screen} setScreen={setScreen} items={items}/>

      {modal==="picker" && <TypePicker onClose={function(){setModal(null);}} onSelect={function(t){setModal(t);}}/>}
      {modal==="goal"  && <AddGoalModal  initialItem={null} onClose={function(){setModal(null);}} onSave={saveItem}/>}
      {modal==="habit" && <AddHabitModal initialItem={null} onClose={function(){setModal(null);}} onSave={saveItem}/>}
      {modal==="task"  && <AddTaskModal  initialItem={null} onClose={function(){setModal(null);}} onSave={saveItem}/>}
      {modal==="event" && <AddEventModal initialItem={null} onClose={function(){setModal(null);}} onSave={saveItem}/>}

      {detailItem && detailItem.type==="task"  && <TaskDetailView  item={detailItem} setItems={setItems} onClose={function(){setDetailId(null);setDetailDate(null);}} onDelete={function(){deleteItem(detailItem.id);}} onCancel={cancelItem} selDS={detailDate}/>}
      {detailItem && detailItem.type==="event" && <EventDetailView item={detailItem} setItems={setItems} onClose={function(){setDetailId(null);setDetailDate(null);}} onDelete={function(){deleteItem(detailItem.id);}} onCancel={cancelItem} selDS={detailDate}/>}
      {detailItem && detailItem.type==="goal"  && <GoalDetailView  item={detailItem} setItems={setItems} onClose={function(){setDetailId(null);setDetailDate(null);}} onDelete={function(){deleteItem(detailItem.id);}} selDS={detailDate}/>}
      {detailItem && detailItem.type==="habit" && <HabitDetailView item={detailItem} setItems={setItems} onClose={function(){setDetailId(null);setDetailDate(null);}} onDelete={function(){deleteItem(detailItem.id);}} selDS={detailDate}/>}

      {editItem && editItem.type==="goal"  && <AddGoalModal  initialItem={editItem} onClose={function(){setEditId(null);}} onSave={saveItem}/>}
      {editItem && editItem.type==="habit" && <AddHabitModal initialItem={editItem} onClose={function(){setEditId(null);}} onSave={saveItem}/>}
      {editItem && editItem.type==="task"  && <AddTaskModal  initialItem={editItem} onClose={function(){setEditId(null);}} onSave={saveItem}/>}
      {editItem && editItem.type==="event" && <AddEventModal initialItem={editItem} onClose={function(){setEditId(null);}} onSave={saveItem}/>}

    </div>
  );
}

const container = document.getElementById("root");
const root = ReactDOM.createRoot(container);
root.render(React.createElement(App));
window.__onAppMount && window.__onAppMount();
