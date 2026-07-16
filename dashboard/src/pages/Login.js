import { useState } from "react";
import { login } from "../auth";
function Login({ onSuccess, onSignup }) {
 const [username,setUsername]=useState(""); const [password,setPassword]=useState(""); const [error,setError]=useState("");
 const [loading,setLoading]=useState(false);
 const submit=async (event)=>{event.preventDefault();setLoading(true);setError("");try{const user=await login(username,password);onSuccess(user);}catch(err){setError(err.message || "Check your username and password.");}finally{setLoading(false);}};
 return <div className="auth-page"><section className="auth-brief"><span className="auth-kicker">FRAUD INTELLIGENCE</span><h1>Make every signal count.</h1><p>An analyst workspace for prioritising, investigating, and resolving financial risk.</p><div className="auth-stat"><b>Real-time</b><span>Risk escalations</span></div></section><form className="auth-card" onSubmit={submit}><span className="workspace-mark">FI</span><h2>Welcome back</h2><p>Sign in to your security workspace.</p><label>Username<input autoFocus value={username} onChange={e=>setUsername(e.target.value)} placeholder="Enter your username" /></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" /></label>{error&&<p className="auth-error">{error}</p>}<button className="primary-button" type="submit" disabled={loading}>{loading?"Signing in...":"Sign in"}</button><p className="auth-switch">New workspace user? <button type="button" onClick={onSignup}>Create an account</button></p></form></div>;
}
export default Login;
