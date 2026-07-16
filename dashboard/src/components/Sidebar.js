import { logout } from "../auth";
function Sidebar({ page, setPage, user, onLogout, theme, onToggleTheme }) {
 const items=[

    {
    key:"dashboard",
    label:"Overview",
    icon:"⌂"
    },

    {
    key:"cases",
    label:"Investigation Cases",
    icon:"◫"
    },

    {
    key:"profiles",
    label:"Profiles",
    icon:"◎",
    adminOnly:true
    },

    {
    key:"analytics",
    label:"Analytics",
    icon:"◔",
    adminOnly:true
    },

    {
    key:"model-comparison",
    label:"Model Comparison",
    icon:"📈",
    adminOnly:true
    }

    ];
 return <aside className="sidebar"><div><div className="sidebar-header"><span className="workspace-mark">FI</span><button className="theme-toggle" onClick={onToggleTheme} aria-label="Toggle colour theme">{theme === "dark" ? "☀" : "☾"}</button></div><div className="identity"><div className="avatar">{user?.username?.slice(0,1).toUpperCase()}</div><div><strong>{user?.username}</strong><small>{user?.role === "admin" ? "Administrator" : "Fraud Analyst"}</small></div></div><nav>{items.filter(item=>!item.adminOnly||user?.role==="admin").map(item=><button key={item.key} className={`nav-item ${page===item.key?"active":""}`} onClick={()=>setPage(item.key)}><span>{item.icon}</span>{item.label}</button>)}</nav></div><button className="logout-button" onClick={()=>{logout();onLogout();}}><span>⇥</span> Log out</button></aside>;
}
export default Sidebar;
