import React, { useEffect, useState } from "react";
import SeverityBadge from "./SeverityBadge";

function LiveAlerts() {
 const [alerts,setAlerts]=useState([]);
 useEffect(()=>{let socket,timer,stopped=false;const connect=()=>{socket=new WebSocket("ws://127.0.0.1:8000/ws");socket.onmessage=e=>{const data=JSON.parse(e.data);if(data.severity==="HIGH"||data.severity==="CRITICAL")setAlerts(prev=>[data,...prev].slice(0,5))};socket.onerror=()=>socket?.close();socket.onclose=()=>{if(!stopped)timer=window.setTimeout(connect,3000)}};connect();return()=>{stopped=true;window.clearTimeout(timer);socket?.close()}},[]);
 return <div className="alerts-list">{alerts.length===0&&<p className="muted">Waiting for high-priority alerts.</p>}{alerts.map((a,i)=><div key={`${a.transaction_id}-${i}`} className="alert-row"><SeverityBadge severity={a.severity}/><span>User {a.user_id} · {a.merchant}</span><strong>Risk {a.risk_score}</strong></div>)}</div>;
}
export default LiveAlerts;
