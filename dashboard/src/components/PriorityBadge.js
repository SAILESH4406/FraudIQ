const colors={

P1:"#dc2626",

P2:"#ea580c",

P3:"#eab308",

P4:"#16a34a"

};

export default function PriorityBadge({priority}){

return(

<span

style={{

background:colors[priority]||"#64748b",

padding:"4px 12px",

borderRadius:20,

color:"white",

fontWeight:600

}}

>

{priority}

</span>

);

}