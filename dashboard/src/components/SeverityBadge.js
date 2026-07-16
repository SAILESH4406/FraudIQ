const colors={
CRITICAL:"#dc2626",
HIGH:"#ea580c",
MEDIUM:"#facc15",
LOW:"#22c55e"
};

export default function SeverityBadge({severity}){

return(

<span

style={{

background:colors[severity]||"#64748b",

padding:"4px 12px",

borderRadius:20,

fontWeight:600,

fontSize:13,

color:"white"

}}

>

{severity}

</span>

);

}