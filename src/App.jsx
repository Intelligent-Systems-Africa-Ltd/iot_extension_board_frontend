import React, { useEffect, useId, useRef, useState } from "react";
import {
  FiHome, FiPower, FiThermometer, FiZap, FiSettings, FiBell, FiWifi, FiAlertTriangle, FiBatteryCharging,
  FiDroplet, FiPlus, FiTrash2, FiEdit2, FiSun, FiMoon, FiLogOut, FiEye, FiEyeOff, FiActivity, FiSidebar, FiMail, FiLock, FiKey, FiArrowLeft, FiCheck, FiX,
} from "react-icons/fi";

// The app talks only to our backend. No broker details or passwords live here.
const API = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:3000`;
const WS_URL = API.replace(/^http/, "ws") + "/ws";
const PRODUCT_NAME = "Remote Socket Control";

const TOKEN_KEY = "rs_token";
let memToken = "";
const getToken = () => {
  if (memToken) return memToken;
  try { memToken = localStorage.getItem(TOKEN_KEY) || ""; } catch {}
  return memToken;
};
const setToken = (t) => {
  memToken = t || "";
  try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch {}
};

async function api(path, { method = "GET", body } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(API + path, {
      method,
      credentials: "include",
      headers: Object.keys(headers).length ? headers : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch { throw Object.assign(new Error("Cannot reach the server. Is the backend running?"), { status: 0 }); }
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) throw Object.assign(new Error(data?.error || "Something went wrong."), { status: res.status });
  return data;
}

// Theme colours live in CSS variables so the whole app switches between dark and light
const C = { bg: "var(--bg)", panel: "var(--panel)", line: "var(--line)", text: "var(--text)", muted: "var(--muted)", accent: "var(--accent)", green: "var(--green)", amber: "var(--amber)", red: "var(--red)" };

const css = `
:root{--bg:#0b0d10;--panel:#13161b;--line:#242932;--text:#f2f4f7;--muted:#8a93a2;--accent:#3b9cff;--green:#34d399;--amber:#fbbf24;--red:#f87171;--hover:#1b1f26;--field:#0b0d10;--plate1:#2b303a;--plate2:#171a20;--edge:#3a404b;--slot:#050607;--shadow:none;color-scheme:dark}
:root[data-theme=light]{--bg:#f3f5f9;--panel:#ffffff;--line:#e2e7ef;--text:#0f172a;--muted:#64748b;--accent:#2563eb;--green:#059669;--amber:#d97706;--red:#dc2626;--hover:#f1f4f9;--field:#f8fafc;--plate1:#ffffff;--plate2:#e4e9f0;--edge:#c3ccd9;--slot:#1e293b;--shadow:0 1px 2px rgba(15,23,42,.05),0 10px 30px rgba(15,23,42,.06);color-scheme:light}
*{box-sizing:border-box;margin:0}
html{overflow-y:scroll;scrollbar-gutter:stable;-webkit-text-size-adjust:100%;overflow-x:clip}
h1,h2,h3{color:inherit;font-family:inherit}
html,body,#root{width:100%;min-height:100vh;min-height:100dvh}
body{background:var(--bg);transition:background .2s;overflow-x:clip}
button,a,input,label{-webkit-tap-highlight-color:transparent}
button{touch-action:manipulation}
.app{font-family:'Manrope',system-ui,sans-serif;color:var(--text);min-height:100vh;min-height:100dvh;width:100%;display:flex;flex-direction:column}
.topbar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px clamp(16px,3vw,36px);padding-top:max(12px,env(safe-area-inset-top));background:var(--panel);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:20;min-height:78px}
.tleft{display:flex;align-items:center;gap:44px;min-width:0;flex:1 1 auto}

.pagehead{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:22px}
.pagehead>div{text-align:left;min-width:0}
.pagehead h1{font-size:26px;font-weight:700;letter-spacing:-.02em}
.pagehead p{color:var(--muted);font-size:14px;margin-top:4px}
.body{display:flex;flex:1 1 auto;width:100%;min-width:0;align-items:stretch}
.side{border-right:1px solid var(--line);padding:18px 14px;display:flex;flex-direction:column;gap:4px;position:sticky;top:78px;height:calc(100vh - 78px);background:var(--panel);width:240px;flex:none;transition:width .2s ease;overflow:hidden}
.sdiv{height:1px;background:var(--line);margin:8px 6px}
.side.collapsed{width:72px}
.side.collapsed .nlabel{display:none}
.side.collapsed .nav{justify-content:center;padding:11px 0}
.brand{display:flex;align-items:center;gap:14px;min-width:0}
.brand svg{flex:none}
.bname{font-weight:800;font-size:20px;line-height:1.1;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nav{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:10px;color:var(--muted);font-size:14px;font-weight:500;background:none;border:0;cursor:pointer;text-align:left;font-family:inherit}
.nav:hover{color:var(--text);background:var(--hover)}.nav.on{background:var(--hover);color:var(--text)}
.main{flex:1 1 0;min-width:0;padding:26px clamp(16px,3vw,48px) 56px}
.tools{display:flex;gap:10px;align-items:center;color:var(--muted);position:relative;flex:none}
.pill{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:999px;padding:6px 14px;font-size:13px;font-weight:500;color:var(--text);background:var(--panel);white-space:nowrap;flex:none}
.dot{width:8px;height:8px;border-radius:50%;flex:none}
.iconbtn{background:none;border:1px solid transparent;color:var(--muted);cursor:pointer;padding:8px;min-width:38px;min-height:38px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;position:relative;flex:none}
.iconbtn:hover{color:var(--text);background:var(--hover)}
.bellbadge{position:absolute;top:2px;right:2px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:var(--red);color:#fff;font-size:10px;font-weight:700;display:grid;place-items:center;line-height:1}
.avatar{width:36px;height:36px;border-radius:50%;border:0;cursor:pointer;background:linear-gradient(135deg,#2563eb,#06b6d4);color:#fff;font:700 13px 'Manrope',sans-serif}
.menu{position:absolute;right:0;top:46px;width:240px;background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.25);padding:8px;z-index:30;color:var(--text)}
.menu.notifmenu{width:min(360px,calc(100vw - 32px));padding:0;overflow:hidden}
.notifhead{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line);font-size:14px;font-weight:700}
.notifheadright{display:flex;align-items:center;gap:10px}
.menu button.notifclear{width:auto;background:none;border:0;color:var(--accent);font:600 12px 'Manrope',sans-serif;cursor:pointer;padding:2px 6px;border-radius:6px}
.menu button.notifclear:hover{background:var(--hover)}
.notiflist{max-height:340px;overflow:auto}
.notifitem{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-top:1px solid var(--line);font-size:13px;line-height:1.45}
.notifitem:first-child{border-top:0}
.notifdot{width:8px;height:8px;border-radius:50%;flex:none;margin-top:5px}
.notifmeta{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:var(--muted);margin-top:3px}
.menu button.notifdismiss{width:auto;flex:none;background:none;border:0;color:var(--muted);cursor:pointer;padding:4px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center}
.menu button.notifdismiss:hover{color:var(--text);background:var(--hover)}
.notifempty{padding:26px 16px;text-align:center;color:var(--muted);font-size:13px}
.switch{position:relative;display:inline-flex;align-items:center;cursor:pointer;flex:none}
.switch input{position:absolute;opacity:0;width:0;height:0}
.switchtrack{width:44px;height:24px;border-radius:999px;background:var(--line);position:relative;transition:background .18s}
.switchtrack::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .18s}
.switch input:checked+.switchtrack{background:var(--accent)}
.switch input:checked+.switchtrack::after{transform:translateX(20px)}
.switch input:focus-visible+.switchtrack{outline:2px solid var(--accent);outline-offset:2px}
.switch input:disabled+.switchtrack{opacity:.45;cursor:not-allowed}
.menu .who{padding:10px 12px 12px;border-bottom:1px solid var(--line);margin-bottom:6px}
.menu .who b{display:block;font-size:14px}.menu .who span{font-size:12px;color:var(--muted);word-break:break-all}
.menu button{width:100%}
.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-bottom:32px}
.kpi{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:18px 20px;box-shadow:var(--shadow)}
.kpi small{display:flex;align-items:center;gap:8px;color:var(--muted);font-size:13px;font-weight:500}
.kpi b{display:block;font-size:30px;font-weight:600;margin-top:6px;letter-spacing:-.02em}
.unit{margin-bottom:44px}
.uhead{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px;flex-wrap:wrap}
.uhead>div:first-child{min-width:0;flex:1 1 200px}
.uactions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.uname{font-size:20px;font-weight:700;letter-spacing:-.01em;display:flex;align-items:center;gap:6px;color:var(--text);min-width:0;word-break:break-word}
.nameinput{font:700 20px 'Manrope',sans-serif;background:var(--field);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:4px 10px;width:min(420px,100%);max-width:100%}
.uid{color:var(--muted);font-size:12px;letter-spacing:1px;margin-top:4px;overflow-wrap:anywhere}
.grid{display:grid;grid-template-columns:minmax(300px,1.1fr) minmax(260px,1fr) minmax(260px,1fr);gap:20px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:24px;min-width:0;box-shadow:var(--shadow)}
.cardhead{width:100%;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.cardhead>div{min-width:0;flex:1 1 140px}
.card h3{font-size:14px;font-weight:600;color:var(--muted);display:flex;align-items:center;gap:8px;margin-bottom:18px}
.hero{display:flex;flex-direction:column;align-items:center;grid-row:span 2}
.wide{grid-column:2 / -1}
.state{font-size:44px;font-weight:300;letter-spacing:-.02em;margin-top:6px}
.sub{color:var(--muted);font-size:14px;margin-top:4px;text-align:center;min-height:20px}
.btns{display:flex;gap:12px;margin-top:22px;width:100%;max-width:380px}
.btn{flex:1;padding:13px;border-radius:12px;border:1px solid var(--line);background:transparent;color:var(--text);font:600 14px 'Manrope',sans-serif;cursor:pointer;transition:background .15s,opacity .15s}
.btn:hover:not(:disabled){background:var(--hover)}
.btn.primary{background:var(--accent);color:#fff;border-color:var(--accent)}
.btn.primary:hover:not(:disabled){filter:brightness(1.08);background:var(--accent)}
.btn.danger{background:var(--red);color:#fff;border-color:var(--red)}
.btn.danger:hover:not(:disabled){filter:brightness(1.08);background:var(--red)}
.btn.sm{flex:none;padding:10px 16px;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}
.btn.busy{display:inline-flex;align-items:center;justify-content:center;gap:8px}
.btn:disabled{opacity:.45;cursor:not-allowed}
.btn.primary:disabled,.btn.danger:disabled{opacity:.75}
.btn:focus-visible,.nav:focus-visible,.iconbtn:focus-visible,.avatar:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
.gauges{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--line);font-size:14px}
.row:first-of-type{border-top:0}
.row strong{overflow-wrap:anywhere;text-align:right;min-width:0}
.row .rowinfo{min-width:0;flex:1 1 auto;text-align:left}
.row .rowinfo strong{text-align:left}
.muted{color:var(--muted)}
.log{max-height:190px;overflow:auto;font-size:13px;padding-right:12px;scrollbar-gutter:stable}
.bar{height:6px;border-radius:6px;background:var(--line);overflow:hidden;margin-top:8px}
.bar>div{height:100%;border-radius:6px;transition:width .25s}
.glow{animation:pulse 2.4s ease-in-out infinite}
@keyframes pulse{50%{opacity:.55}}
.loader{min-height:100vh;min-height:100dvh;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:var(--bg);color:var(--muted);font-family:'Manrope',system-ui,sans-serif;font-size:14px;font-weight:500}
.loader.inline{min-height:220px;background:transparent}
.spinner{width:28px;height:28px;border-radius:50%;border:2.5px solid var(--line);border-top-color:var(--accent);animation:spin .75s linear infinite}
.spinner.sm{width:15px;height:15px;border-width:2px;border-color:rgba(255,255,255,.35);border-top-color:#fff;flex:none}
@keyframes spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.glow,.spinner{animation:none}}
.empty{border:1px dashed var(--line);border-radius:18px;padding:64px 24px;text-align:center;color:var(--muted);background:var(--panel)}
.modal{position:fixed;inset:0;background:rgba(2,6,12,.6);display:grid;place-items:center;z-index:50;padding:16px;overflow-y:auto}
.modal .card{width:100%;max-width:440px;max-height:calc(100dvh - 32px);overflow-y:auto}
.dialogicon{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;margin-bottom:14px;color:var(--red);background:color-mix(in srgb,var(--red) 14%,transparent);border:1px solid color-mix(in srgb,var(--red) 28%,transparent)}
.dialogtitle{font-size:18px;font-weight:700;color:var(--text);margin-bottom:8px;letter-spacing:-.01em}
.dialogdesc{font-size:14px;line-height:1.55;color:var(--muted);margin-bottom:4px}
.dialogdesc strong{color:var(--text);overflow-wrap:anywhere}
.field{width:100%;padding:13px 14px;border-radius:12px;border:1px solid var(--line);background:var(--field);color:var(--text);font:500 15px 'Manrope',sans-serif}
.lbl{display:block;font-size:13px;font-weight:600;color:var(--muted);margin:14px 0 7px;text-align:left}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.chip{border:1px solid var(--line);background:none;color:var(--muted);border-radius:999px;padding:5px 12px;font:500 13px 'Manrope',sans-serif;cursor:pointer}
.chip:hover{color:var(--text);background:var(--hover)}
.err{color:var(--red);font-size:13px;margin-top:12px}
.auth{font-family:'Manrope',system-ui,sans-serif;color:var(--text);min-height:100vh;min-height:100dvh;display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr)}
.authbrand{display:none;align-items:center;gap:12px;margin-bottom:28px}
.authbrand span{font-weight:800;font-size:17px;letter-spacing:-.02em}
.battnotice{color:var(--amber);text-align:left;margin-top:8px;min-height:40px;visibility:hidden}
.battnotice.on{visibility:visible}

.authside{position:relative;overflow:hidden;background:radial-gradient(900px 520px at 50% -10%,rgba(37,99,235,.6),transparent 62%),radial-gradient(700px 480px at 100% 110%,rgba(6,182,212,.35),transparent 58%),#060b1a;color:#fff;padding:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.authside::before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:56px 56px;-webkit-mask-image:radial-gradient(ellipse at center,#000 30%,transparent 75%);mask-image:radial-gradient(ellipse at center,#000 30%,transparent 75%)}
.authside>*{position:relative}
.awm{margin-top:22px;font-size:14px;font-weight:700;letter-spacing:.32em;text-transform:uppercase}
.authside h2{font-size:clamp(32px,3.4vw,48px);line-height:1.08;font-weight:700;letter-spacing:-.03em;margin:34px 0 16px;max-width:560px}
.lead{font-size:16px;line-height:1.55;opacity:.78;max-width:440px}
.feats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-top:52px;width:100%;max-width:560px}
.feat{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);border-radius:16px;padding:20px 14px}
.feat .ic{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;margin:0 auto 12px;background:linear-gradient(135deg,#2563eb,#06b6d4)}
.feat b{display:block;font-size:14px;font-weight:700}
.feat span{display:block;font-size:12px;opacity:.7;margin-top:4px;line-height:1.4}
.authfoot{position:absolute!important;bottom:22px;left:0;right:0;font-size:12px;opacity:.55}

.authform{display:grid;place-items:center;padding:32px;background:var(--bg);position:relative}
.authform form{width:100%;max-width:400px;text-align:left}
.authform h1{font-size:28px;font-weight:700;letter-spacing:-.02em}
.authform .alt{margin-top:18px;font-size:14px;color:var(--muted);text-align:center}
.authform .alt button{background:none;border:0;color:var(--accent);font:600 14px 'Manrope',sans-serif;cursor:pointer}
.pwwrap{position:relative}.pwwrap button{position:absolute;right:6px;top:50%;transform:translateY(-50%)}
@media (max-width:1100px){
 .grid{grid-template-columns:1fr 1fr}
 .hero{grid-row:auto;grid-column:1 / -1}
 .wide{grid-column:1 / -1}
 .kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:900px){
 .topbar{flex-wrap:nowrap;min-height:62px;padding:10px 16px;padding-top:max(10px,env(safe-area-inset-top));gap:12px}
 .tleft{gap:12px}
 .brand{gap:10px}
 .brand svg{width:36px;height:36px}
 .bname{font-size:17px}
 .tools{gap:6px}
 .side{position:fixed;left:0;right:0;bottom:0;top:auto;height:auto;width:100%;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;border-right:0;border-top:1px solid var(--line);z-index:20;padding:6px 6px max(6px,env(safe-area-inset-bottom));background:color-mix(in srgb,var(--panel) 94%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
 .side.collapsed{width:100%}
 .side .nav{flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:7px 2px;min-height:52px;font-size:11px;font-weight:600;text-align:center;min-width:0;border-radius:10px}
 .side.collapsed .nav{padding:7px 2px}
 .side .nlabel,.side.collapsed .nlabel{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .sdiv,.sidetoggle{display:none}
 .main{padding:20px 16px calc(92px + env(safe-area-inset-bottom))}
 .toast{bottom:calc(80px + env(safe-area-inset-bottom));left:16px;right:16px;max-width:none;justify-content:space-between}
 .auth{grid-template-columns:1fr}
 .authside{display:none}
 .authbrand{display:flex}
 .authform{padding:28px 20px max(28px,env(safe-area-inset-bottom))}
}
@media (max-width:768px){
 .two{grid-template-columns:1fr;gap:16px}
}
@media (max-width:640px){
 .topbar{min-height:58px;padding:8px 12px;padding-top:max(8px,env(safe-area-inset-top));gap:8px}
 .bname{font-size:15px}
 .brand svg{width:32px;height:32px}
 .iconbtn{min-width:40px;min-height:40px;padding:8px}
 .avatar{width:34px;height:34px;font-size:12px}
 .menu{max-width:calc(100vw - 24px)}
 .menu.notifmenu{position:fixed;top:calc(62px + env(safe-area-inset-top));left:12px;right:12px;width:auto;max-width:none;max-height:calc(100dvh - 150px);display:flex;flex-direction:column}
 .notiflist{max-height:none;flex:1 1 auto}
 .main{padding:16px 14px calc(88px + env(safe-area-inset-bottom))}
 .pagehead{margin-bottom:16px;gap:12px}
 .pagehead h1{font-size:22px}
 .pagehead p{font-size:13px}
 .kpis{gap:10px;margin-bottom:22px}
 .kpi{padding:14px 14px;border-radius:14px}
 .kpi small{font-size:12px;gap:6px}
 .kpi b{font-size:24px;margin-top:4px}
 .unit{margin-bottom:30px}
 .uhead{gap:10px;margin-bottom:12px}
 .uname{font-size:18px}
 .nameinput{font-size:16px;width:100%}
 .grid{grid-template-columns:1fr;gap:14px}
 .card{padding:18px 16px;border-radius:16px}
 .card h3{margin-bottom:14px}
 .state{font-size:36px}
 .sub{font-size:13px}
 .btns{gap:10px;margin-top:18px}
 .btn{min-height:44px;padding:11px 12px}
 .btn.sm{min-height:40px;padding:8px 13px;font-size:13px}
 .gauges{gap:10px}
 .log{max-height:220px;padding-right:4px}
 .log .row{flex-direction:column;align-items:flex-start;gap:2px}
 .log .row .muted{font-size:12px}
 .battnotice{display:none;min-height:0}
 .battnotice.on{display:block}
 .row{padding:11px 0;font-size:13.5px}
 .row.wraprow{flex-wrap:wrap}
 .field{font-size:16px;padding:12px 13px}
 .banner{padding:12px 14px;gap:10px;font-size:13px;margin-bottom:16px}
 .empty{padding:40px 18px;border-radius:16px}
 .modal{align-items:end;padding:12px 12px max(12px,env(safe-area-inset-bottom))}
 .modal .card{border-radius:18px;max-height:calc(100dvh - 24px)}
 .authform{padding:24px 18px max(24px,env(safe-area-inset-bottom))}
 .authform h1{font-size:24px}
 .authform .iconbtn[aria-label="Switch theme"]{top:max(12px,env(safe-area-inset-top))!important;right:12px!important}
}
@media (max-width:520px){
 .pagehead>.btn.sm{width:100%}
 .uactions{width:100%;justify-content:space-between}
}
@media (max-width:380px){
 .side .nav{font-size:10px;gap:3px;padding:6px 1px}
 .bname{font-size:14px}
 .kpi b{font-size:21px}
 .btns{flex-wrap:wrap}
 .btns .btn{min-width:120px}
}

.banner{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:14px 18px;margin-bottom:20px;border-radius:14px;border:1px solid var(--amber);background:color-mix(in srgb,var(--amber) 12%,transparent);font-size:14px}
.banner.ok{border-color:var(--green);background:color-mix(in srgb,var(--green) 12%,transparent)}
.banner.err{border-color:var(--red);background:color-mix(in srgb,var(--red) 12%,transparent);color:var(--text);font-size:14px;margin-top:0}
.toast{position:fixed;bottom:24px;right:24px;z-index:100;display:flex;align-items:center;gap:12px;max-width:min(420px,calc(100vw - 32px));padding:12px 16px;border-radius:12px;border:1px solid var(--line);background:var(--panel);color:var(--text);font-size:14px;box-shadow:0 12px 32px rgba(0,0,0,.3);animation:toastin .18s ease-out}
.toast.ok{border-color:var(--green)}
.toast.err{border-color:var(--red)}
.toast button{background:none;border:0;color:var(--muted);cursor:pointer;font:600 12px 'Manrope',sans-serif;padding:4px 6px;border-radius:6px;flex:none}
.toast button:hover{color:var(--text);background:var(--hover)}
@keyframes toastin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
.info{color:var(--green);font-size:13px;margin-top:12px}
.forgot{background:none;border:0;color:var(--accent);font:600 13px 'Manrope',sans-serif;cursor:pointer;padding:0}

.fcard{width:100%;max-width:400px;text-align:left}
.backlink{display:inline-flex;align-items:center;gap:8px;background:none;border:0;color:var(--muted);font:600 13px 'Manrope',sans-serif;cursor:pointer;padding:6px 0;margin-bottom:28px}
.backlink:hover{color:var(--text)}
.badge{width:56px;height:56px;border-radius:16px;display:grid;place-items:center;margin-bottom:22px;color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,transparent);border:1px solid color-mix(in srgb,var(--accent) 28%,transparent)}
.badge.ok{color:var(--green);background:color-mix(in srgb,var(--green) 14%,transparent);border-color:color-mix(in srgb,var(--green) 30%,transparent)}
.badge.err{color:var(--red);background:color-mix(in srgb,var(--red) 14%,transparent);border-color:color-mix(in srgb,var(--red) 30%,transparent)}
.fine{font-size:12px;color:var(--muted);text-align:center;margin-top:14px}
.tips{list-style:none;padding:0;margin:22px 0 24px;display:grid;gap:10px;font-size:13px;color:var(--muted)}
.tips li{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--panel)}
.meter{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:12px}
.meter i{height:4px;border-radius:4px;background:var(--line);transition:background .2s}
.rule{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--muted);margin-top:10px}
.rule.met{color:var(--green)}
`;

// ───────── Brand ─────────
function Logo({ size = 38 }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Remote Internet Socket">
      <defs>
        <linearGradient id={`lg${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2563eb" /><stop offset="1" stopColor="#06b6d4" /></linearGradient>
        <linearGradient id={`pl${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#dbe7f7" /></linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="12" fill={`url(#lg${id})`} />
      <rect x="8" y="8.5" width="32" height="32" rx="9" fill="#0b2a6b" opacity=".25" />
      <rect x="8" y="7.5" width="32" height="32" rx="9" fill={`url(#pl${id})`} />
      <circle cx="24" cy="23.5" r="11" fill="#eaf1fb" stroke="#c4d4ea" strokeWidth="1" />
      <rect x="22.3" y="15" width="3.4" height="7" rx="1.2" fill="#0f2a63" />
      <rect x="15.5" y="25.5" width="6.5" height="3.4" rx="1.2" fill="#0f2a63" />
      <rect x="26" y="25.5" width="6.5" height="3.4" rx="1.2" fill="#0f2a63" />
      <circle cx="24" cy="37" r="1.6" fill="#10b981" />
    </svg>
  );
}

// ───────── Socket drawing (UK type G same as that of Ghana) ─────────
function Socket({ on, unknown, fault }) {
  const uid = useId().replace(/:/g, "");
  const ring = fault ? "var(--red)" : unknown ? "var(--muted)" : on ? "var(--green)" : "var(--edge)";
  const live = on && !fault ? "var(--green)" : "var(--edge)";
  const slot = (x, y, w, h, stroke) => <rect x={x} y={y} width={w} height={h} rx="3" style={{ fill: "var(--slot)", stroke }} />;
  return (
    <svg viewBox="0 0 260 260" width="100%" style={{ maxWidth: 280 }} role="img" aria-label={`Socket is ${unknown ? "unknown" : on ? "on" : "off"}`}>
      <defs>
        <linearGradient id={`p${uid}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: "var(--plate1)" }} /><stop offset="1" style={{ stopColor: "var(--plate2)" }} /></linearGradient>
        <radialGradient id={`h${uid}`}><stop offset="0" style={{ stopColor: ring, stopOpacity: 0.35 }} /><stop offset="1" style={{ stopColor: ring, stopOpacity: 0 }} /></radialGradient>
      </defs>
      {(on || fault) && <circle className="glow" cx="130" cy="130" r="128" fill={`url(#h${uid})`} />}
      <rect x="30" y="30" width="200" height="200" rx="26" fill={`url(#p${uid})`} style={{ stroke: "var(--edge)" }} strokeWidth="1.5" />
      <rect x="40" y="40" width="180" height="180" rx="20" fill="none" style={{ stroke: "var(--edge)" }} strokeOpacity=".5" />
      {[[42, 42], [218, 42], [42, 218], [218, 218]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.5" style={{ fill: "var(--bg)", stroke: "var(--edge)" }} />)}
      {slot(120, 76, 20, 38, "var(--edge)")}{slot(76, 140, 38, 20, live)}{slot(146, 140, 38, 20, live)}
      <circle cx="130" cy="196" r="9" style={{ fill: "var(--bg)", stroke: "var(--edge)" }} />
      <circle className={on ? "glow" : ""} cx="130" cy="196" r="5.5" style={{ fill: ring }} />
      <rect x="30" y="30" width="200" height="200" rx="26" fill="none" style={{ stroke: ring }} strokeOpacity=".5" strokeWidth="2" />
    </svg>
  );
}

// ───────── Gauges with a colour that follows the value ─────────
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mk = (list) => list.map(([p, c]) => [p, rgb(c)]);
const FIRE = mk([[0, "#2563eb"], [0.25, "#22b8f0"], [0.45, "#fbbf24"], [0.7, "#f97316"], [1, "#dc2626"]]);   // blue flame -> deep fire
const WATER = mk([[0, "#7dd3fc"], [1, "#1d4ed8"]]);
const heat = (stops, t) => {
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [p0, c0] = stops[i - 1], [p1, c1] = stops[i];
      const f = (t - p0) / (p1 - p0 || 1);
      return `rgb(${c0.map((v, k) => Math.round(v + (c1[k] - v) * f)).join(",")})`;
    }
  }
  return `rgb(${stops[stops.length - 1][1].join(",")})`;
};

function Gauge({ value, min, max, stops, unit, label, icon, decimals = 0 }) {
  const N = 90, R = 44, START = 135, SWEEP = 270;
  const pct = value == null ? 0 : Math.max(0, Math.min(1, (value - min) / (max - min)));
  const lit = pct * N;
  const pt = (a) => { const r = (a * Math.PI) / 180; return [50 + R * Math.cos(r), 50 + R * Math.sin(r)]; };
  const seg = (i) => {
    const [x0, y0] = pt(START + (SWEEP * i) / N), [x1, y1] = pt(START + (SWEEP * (i + 1)) / N + 0.5);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  return (
    <div style={{ textAlign: "center" }}>
      <svg viewBox="0 0 100 100" width="100%" style={{ maxWidth: 150 }} role="img" aria-label={`${label} ${value ?? "no reading"}${unit}`}>
        <g fill="none" strokeWidth="7">
          <g>{Array.from({ length: N }, (_, i) => <path key={i} d={seg(i)} style={{ stroke: "var(--line)" }} />)}</g>
          {value != null && (
            <g style={{ filter: `drop-shadow(0 0 3px ${heat(stops, pct)})` }}>
              {Array.from({ length: Math.ceil(lit) }, (_, i) => <path key={i} d={seg(i)} style={{ stroke: heat(stops, (i + 0.5) / N), opacity: Math.min(1, lit - i) }} />)}
            </g>
          )}
        </g>
        <text x="50" y="54" textAnchor="middle" style={{ fill: "var(--text)", fontSize: 19, fontWeight: 600 }}>{value == null ? "–" : Number(value).toFixed(decimals)}</text>
        <text x="50" y="66" textAnchor="middle" style={{ fill: "var(--muted)", fontSize: 8 }}>{unit}</text>
      </svg>
      <p className="muted" style={{ fontSize: 13, fontWeight: 500 }}>{icon} {label}</p>
    </div>
  );
}

// ───────── Activity log helpers (events come from the database) ─────────
const EVENT_TEXT = {
  mains_lost: "Mains power lost, running on battery", mains_restored: "Mains power restored",
  online: "Board came online", offline: "Board went offline",
  relay_on: "Socket turned on", relay_off: "Socket turned off",
  relay_fault: "Fault: the relay did not follow the command",
  low_battery: "Backup battery low",
};
const CRITICAL_EVENTS = new Set(["mains_lost", "relay_fault", "offline", "low_battery"]);
const describe = (e) =>
  e.type === "command_sent" ? `Command sent: ${e.detail?.command}` :
  e.type === "state_restored" ? `Last state restored: ${e.detail?.command}` :
  (EVENT_TEXT[e.type] || e.type) +
    (e.type === "mains_lost" && e.detail?.batteryPercent != null ? ` (battery ${e.detail.batteryPercent}%)` : "") +
    (e.type === "low_battery" && e.detail?.percent != null ? ` (${e.detail.percent}%)` : "");
const toEntry = (e) => ({ k: `${e.type}|${e.ts}`, type: e.type, ts: e.ts, msg: describe(e) });
const mergeLog = (a, b) => {
  const seen = new Set();
  return [...a, ...b].filter((x) => !seen.has(x.k) && seen.add(x.k)).sort((x, y) => (x.ts < y.ts ? 1 : x.ts > y.ts ? -1 : 0)).slice(0, 30);
};
const fmtStamp = (iso) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "medium" });   // viewer's time zone

// ───────── Sign in / Sign up ─────────
function AuthScreen({ onAuthed, theme, onTheme, resetToken, notice, onResetDone }) {
  const [mode, setMode] = useState(resetToken ? "reset" : "login");   // login | signup | verify | forgot | reset
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState(notice || "");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [pendingUser, setPendingUser] = useState(null);
  const [verifyEmail, setVerifyEmail] = useState("");
  const [resending, setResending] = useState(false);
  useEffect(() => { if (resetToken) setMode("reset"); }, [resetToken]);
  useEffect(() => { if (notice) setInfo(notice); }, [notice]);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErr(""); };
  const go = (m) => { setMode(m); setErr(""); setInfo(""); setSent(false); if (m === "login" || m === "signup") { setPendingUser(null); setVerifyEmail(""); } };
  const signup = mode === "signup", needsEmail = mode !== "reset", needsPassword = mode !== "forgot";

  // Password strength (shown when choosing a new password)
  const pw = form.password;
  const score = !pw ? 0 : pw.length < 10 ? 1 : 1 + (pw.length >= 14) + (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) + (/\d|[^A-Za-z0-9]/.test(pw));
  const meterColor = score <= 1 ? "var(--red)" : score === 2 ? "var(--amber)" : "var(--green)";

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(""); setInfo("");
    try {
      if (mode === "login") {
        const res = await api("/api/auth/login", { method: "POST", body: { email: form.email, password: form.password } });
        const { token, ...userData } = res || {};
        if (token) setToken(token);
        onAuthed(userData);
      } else if (mode === "signup") {
        const res = await api("/api/auth/register", { method: "POST", body: form });
        const rawUser = res?.user && typeof res.user === "object" ? res.user : res;
        const { token: resToken, ...createdUser } = rawUser || {};
        const authToken = res?.token || resToken;
        if (authToken) setToken(authToken);
        let sessionUser = null;
        try {
          sessionUser = await api("/api/auth/me");
        } catch {
          sessionUser = null;
        }
        if (sessionUser?.id && sessionUser?.emailVerified) {
          onAuthed(sessionUser);
        } else {
          setPendingUser(sessionUser?.id ? sessionUser : null);
          setVerifyEmail(sessionUser?.email || createdUser?.email || form.email);
          setMode("verify");
          setCooldown(30);
        }
      }
      else if (mode === "forgot") {
        await api("/api/auth/forgot-password", { method: "POST", body: { email: form.email } });
        setSent(true); setCooldown(30);
      } else {
        await api("/api/auth/reset-password", { method: "POST", body: { token: resetToken, password: form.password } });
        setToken("");
        setForm({ ...form, password: "" }); setMode("login"); onResetDone();
        setInfo("Password updated. Sign in with your new password.");
      }
    } catch (ex) { setErr(ex.message); }
    setBusy(false);
  };
  const resendReset = async () => {
    setErr("");
    try { await api("/api/auth/forgot-password", { method: "POST", body: { email: form.email } }); setCooldown(30); }
    catch (ex) { setErr(ex.message); }
  };
  const resendVerify = async () => {
    if (resending || cooldown > 0) return;
    setResending(true); setErr(""); setInfo("");
    try {
      await api("/api/auth/resend-verification", { method: "POST" });
      setInfo("Verification email sent.");
      setCooldown(30);
    } catch (ex) {
      setErr(ex.status === 401 ? "Please sign in first to resend the verification email." : ex.message);
    }
    setResending(false);
  };

  const titles = { login: "Welcome back", signup: "Create your account", forgot: "Forgot your password?", reset: "Choose a new password" };
  const subs = {
    login: "Sign in to manage your sockets.",
    signup: "Start controlling your sockets in minutes.",
    forgot: "No problem. Enter the email you signed up with and we will send you a link to choose a new one.",
    reset: "Pick a password you have not used before. You will be signed out on every device.",
  };
  const labels = { login: "Sign in", signup: "Create account", forgot: "Send reset link", reset: "Update password" };

  return (
    <div className="auth">
      <div className="authside">
        <Logo size={76} />
        <div className="awm">{PRODUCT_NAME}</div>
        <h2>Control power from anywhere, and know what it is doing.</h2>
        <p className="lead">Switch any appliance on or off from your phone, with live status from the socket itself.</p>
        <div className="feats">
          <div className="feat"><div className="ic"><FiPower size={20} /></div><b>Switch anywhere</b><span>On or off from your phone</span></div>
          <div className="feat"><div className="ic"><FiActivity size={20} /></div><b>Live monitoring</b><span>Temperature, humidity and power</span></div>
          <div className="feat"><div className="ic"><FiBatteryCharging size={20} /></div><b>Power-cut aware</b><span>Backup battery keeps reporting</span></div>
        </div>
        <small className="authfoot">© {new Date().getFullYear()} {PRODUCT_NAME}</small>
      </div>

      <div className="authform">
        <button className="iconbtn" style={{ position: "absolute", top: 20, right: 20 }} onClick={onTheme} aria-label="Switch theme">{theme === "dark" ? <FiSun size={18} /> : <FiMoon size={18} />}</button>

        {mode === "verify" ? (
          <div className="fcard">
            <div className="authbrand"><Logo size={36} /><span>{PRODUCT_NAME}</span></div>
            <button type="button" className="backlink" onClick={() => go("login")}><FiArrowLeft size={16} /> Back to sign in</button>
            <div className="badge ok"><FiMail size={24} /></div>
            <h1>Verify your email</h1>
            <p className="muted" style={{ marginTop: 8, fontSize: 14, lineHeight: 1.6 }}>
              Your account is created. We sent a verification link to <b style={{ color: "var(--text)", overflowWrap: "anywhere" }}>{verifyEmail}</b>. Open the link in your email to verify your account.
            </p>
            <ul className="tips">
              <li><FiCheck size={16} style={{ flex: "none", marginTop: 2 }} /> Check your spam or junk folder.</li>
              <li><FiCheck size={16} style={{ flex: "none", marginTop: 2 }} /> You need to verify your email before adding a board.</li>
            </ul>
            {info && <p className="info" role="status" style={{ marginBottom: 12 }}>{info}</p>}
            {err && <p className="err" role="alert" style={{ marginBottom: 12 }}>{err}</p>}
            {pendingUser ? (
              <button type="button" className="btn primary" style={{ width: "100%", marginBottom: 10 }} onClick={() => onAuthed(pendingUser)}>Continue to dashboard</button>
            ) : (
              <button type="button" className="btn primary" style={{ width: "100%", marginBottom: 10 }} onClick={() => go("login")}>Go to sign in</button>
            )}
            {pendingUser && (
              <button type="button" className="btn" style={{ width: "100%" }} disabled={cooldown > 0 || resending} onClick={resendVerify}>
                {resending ? "Sending…" : cooldown > 0 ? `Resend email in ${cooldown}s` : "Resend verification email"}
              </button>
            )}
          </div>
        ) : mode === "forgot" && sent ? (
          <div className="fcard">
            <div className="authbrand"><Logo size={36} /><span>{PRODUCT_NAME}</span></div>
            <button type="button" className="backlink" onClick={() => go("login")}><FiArrowLeft size={16} /> Back to sign in</button>
            <div className="badge ok"><FiMail size={24} /></div>
            <h1>Check your email</h1>
            <p className="muted" style={{ marginTop: 8, fontSize: 14, lineHeight: 1.6 }}>
              If an account exists for <b style={{ color: "var(--text)" }}>{form.email}</b>, we have sent a link to reset your password. It expires in 1 hour.
            </p>
            <ul className="tips">
              <li><FiCheck size={16} style={{ flex: "none", marginTop: 2 }} /> Check your spam or junk folder.</li>
              <li><FiCheck size={16} style={{ flex: "none", marginTop: 2 }} /> Make sure it is the email you signed up with.</li>
            </ul>
            {err && <p className="err" role="alert" style={{ marginBottom: 12 }}>{err}</p>}
            <button className="btn" style={{ width: "100%" }} disabled={cooldown > 0} onClick={resendReset}>{cooldown > 0 ? `Resend email in ${cooldown}s` : "Resend email"}</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="authbrand"><Logo size={36} /><span>{PRODUCT_NAME}</span></div>
            {(mode === "forgot" || mode === "reset") && (
              <>
                <button type="button" className="backlink" onClick={() => { go("login"); if (mode === "reset") onResetDone(); }}><FiArrowLeft size={16} /> Back to sign in</button>
                <div className="badge">{mode === "forgot" ? <FiLock size={24} /> : <FiKey size={24} />}</div>
              </>
            )}
            <h1>{titles[mode]}</h1>
            <p className="muted" style={{ marginTop: 6, fontSize: 14, lineHeight: 1.6 }}>{subs[mode]}</p>

            {signup && <><label className="lbl" htmlFor="fn">Full name</label><input id="fn" className="field" autoComplete="name" value={form.fullName} onChange={set("fullName")} required maxLength={120} /></>}
            {needsEmail && <><label className="lbl" htmlFor="em">Email</label><input id="em" className="field" type="email" autoComplete="email" value={form.email} onChange={set("email")} required /></>}
            {needsPassword && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <label className="lbl" htmlFor="pw">{mode === "reset" ? "New password" : "Password"}</label>
                  {mode === "login" && <button type="button" className="forgot" onClick={() => go("forgot")}>Forgot password?</button>}
                </div>
                <div className="pwwrap">
                  <input id="pw" className="field" type={show ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={form.password} onChange={set("password")} required minLength={mode === "login" ? 1 : 10} maxLength={128} />
                  <button type="button" className="iconbtn" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <FiEyeOff size={17} /> : <FiEye size={17} />}</button>
                </div>
                {mode === "signup" && <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>At least 10 characters. A few random words make a strong password.</p>}
                {mode === "reset" && (
                  <>
                    <div className="meter" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} style={{ background: i < score ? meterColor : undefined }} />)}</div>
                    <div className={`rule${pw.length >= 10 ? " met" : ""}`}><FiCheck size={14} /> At least 10 characters{score > 0 ? ` · ${["", "Weak", "Fair", "Good", "Strong"][score]}` : ""}</div>
                  </>
                )}
              </>
            )}
            {info && <p className="info" role="status">{info}</p>}
            {err && <p className="err" role="alert">{err}</p>}
            <button className="btn primary" style={{ width: "100%", marginTop: 20 }} disabled={busy}>{busy ? "Please wait…" : labels[mode]}</button>
            {mode === "forgot" && <p className="fine">The link works once and expires in 1 hour.</p>}
            <p className="alt">
              {mode === "login" && <>New here? <button type="button" onClick={() => go("signup")}>Create an account</button></>}
              {mode === "signup" && <>Already have an account? <button type="button" onClick={() => go("login")}>Sign in</button></>}
            </p>
          </form>
        )}
      </div>
    </div>
  );
}


// ───────── One extension board ─────────
function Unit({ meta, board, onCommand, onLog, onRename, onRemove }) {
  const { id, name } = meta;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [pending, setPending] = useState(null);
  const timer = useRef(null);
  const { online, relay, mains, battery, dht, log } = board;
  const temp = dht?.temperature ?? null;
  const hum = dht?.humidity ?? null;
  const saveName = () => { const n = draft.trim(); if (n && n !== name) onRename(id, n); else setDraft(name); setEditing(false); };

  useEffect(() => { setPending(null); clearTimeout(timer.current); }, [relay]);   // board confirmed
  useEffect(() => () => clearTimeout(timer.current), []);

  const send = async (cmd) => {
    setPending(cmd);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { setPending(null); onLog(id, "No confirmation from the board. Check that it is online."); }, 4000);
    if (!(await onCommand(id, cmd))) { clearTimeout(timer.current); setPending(null); }
  };

  const unknown = !online || !relay;
  const isOn = !unknown && relay.actual === "ON";
  const fault = !unknown && relay.match === false;
  const selected = pending ? pending : unknown ? null : isOn ? "ON" : "OFF";   // which button is current
  const onBattery = mains === "OFF";
  const pct = battery ? battery.percent : null;
  const battColor = pct == null ? C.muted : pct < 20 ? C.red : onBattery ? C.amber : C.green;

  return (
    <section className="unit">
      <div className="uhead">
        <div>
          {editing ? (
            <input className="nameinput" autoFocus value={draft} maxLength={40} aria-label="Board name" onChange={(e) => setDraft(e.target.value)} onBlur={saveName}
              onKeyDown={(e) => { if (e.key === "Enter") saveName(); if (e.key === "Escape") { setDraft(name); setEditing(false); } }} />
          ) : (
            <h2 className="uname">{name}<button className="iconbtn" aria-label="Rename board" onClick={() => { setDraft(name); setEditing(true); }}><FiEdit2 size={16} /></button></h2>
          )}
          <div className="uid">DEVICE ID {id}</div>
        </div>
        <div className="uactions">
          <span className="pill"><span className="dot" style={{ background: online ? C.green : C.red }} />{online ? "Board online" : "Board offline"}</span>
          <button className="btn sm" onClick={onRemove} aria-label={`Remove ${name}`}><FiTrash2 size={15} /> Remove</button>
        </div>
      </div>

      <div className="grid">
        <div className="card hero">
          <h3><FiPower size={16} /> Outlet</h3>
          <Socket on={isOn} unknown={unknown} fault={fault} />
          <div className="state" style={{ color: fault ? C.red : isOn ? C.green : C.text }}>{isOn ? "On" : "Off"}</div>
          <div className="sub">
            {fault ? <span style={{ color: C.red }}><FiAlertTriangle style={{ verticalAlign: -2 }} /> The relay did not follow the command (asked {relay.commanded}, hardware shows {relay.actual})</span>
              : pending ? `Waiting for the board to confirm ${pending.toLowerCase()}…`
              : !online ? "Board is offline" : isOn ? "Power is flowing to the connected device" : "Connected device is not powered"}
          </div>
          <div className="btns">
            <button className={`btn${selected === "ON" ? " primary" : ""}`} aria-pressed={selected === "ON"} onClick={() => send("ON")} disabled={!!pending || !online}>Turn on</button>
            <button className={`btn${selected === "OFF" ? " primary" : ""}`} aria-pressed={selected === "OFF"} onClick={() => send("OFF")} disabled={!!pending || !online}>Turn off</button>
          </div>
        </div>

        <div className="card">
          <h3><FiZap size={16} /> Power and device</h3>
          <div className="row"><span className="muted">Mains supply</span>
            <strong style={{ color: onBattery ? C.amber : mains ? C.green : C.muted }}>{onBattery ? "Lost" : mains ? "Available" : "Waiting"}</strong></div>
          <div className="row"><span className="muted">Running on</span>
            <strong>{onBattery ? <span style={{ color: C.amber }}>Backup battery</span> : mains ? "Mains" : "–"}</strong></div>
          <div className="row" style={{ display: "block" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span className="muted"><FiBatteryCharging style={{ verticalAlign: -2 }} /> Backup battery</span>
              <strong style={{ color: battColor }}>{pct == null ? "–" : `${pct}%`}{battery?.voltage ? <span className="muted" style={{ fontWeight: 400 }}> · {battery.voltage.toFixed(2)} V</span> : null}</strong>
            </div>
            <div className="bar"><div style={{ width: `${pct ?? 0}%`, background: battColor }} /></div>
          </div>
          <div className="row"><span className="muted">Board</span>
            <strong style={{ color: online ? C.green : C.red }}><FiWifi style={{ verticalAlign: -2 }} /> {online ? "Online" : "Offline"}</strong></div>
            <p className={`sub battnotice${onBattery ? " on" : ""}`}>
            Mains has failed. The board is reporting from its backup battery{pct != null ? `, at ${pct}%` : ""}.</p>
          </div>

        <div className="card">
          <h3><FiThermometer size={16} /> Inside the socket</h3>
          <div className="gauges">
            <Gauge value={temp} min={0} max={60} stops={FIRE} unit="°C" label="Temperature" decimals={1} />
            <Gauge value={hum} min={0} max={100} stops={WATER} unit="%" label="Humidity" icon={<FiDroplet style={{ verticalAlign: -2 }} />} />
          </div>
        </div>

        <div className="card wide">
          <h3><FiActivity size={16} /> Recent activity</h3>
          <div className="log">
            {log.length === 0 && <p className="muted">Events from the board will appear here.</p>}
            {log.map((e) => <div className="row" key={e.k}><span>{e.msg}</span><span className="muted">{fmtStamp(e.ts)}</span></div>)}
          </div>
        </div>
      </div>
    </section>
  );
}

const blank = () => ({ online: false, relay: null, mains: null, battery: null, dht: null, log: [] });
const stateFields = (key, d) =>
  key === "relay" ? { relay: d } : key === "mains" ? { mains: d.mains } : key === "dht" ? { dht: d } :
  key === "battery" ? { battery: d } : key === "status" ? { online: d.status === "online" } : {};
const QUICK_NAMES = ["Refrigerator", "Freezer", "TV", "Air conditioner"];
const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: FiHome },
  { id: "sockets", label: "Sockets", icon: FiPower },
  { id: "environment", label: "Environment", icon: FiThermometer },
  { id: "power", label: "Power", icon: FiZap },
  { id: "settings", label: "Settings", icon: FiSettings },
];

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || (window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark"));
  const [user, setUser] = useState(undefined);        // undefined = still checking, null = signed out
  const [tab, setTab] = useState("overview");
  const [list, setList] = useState([]);               // [{ id, name }] from the server
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [boards, setBoards] = useState({});
  const [menu, setMenu] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [seenAlertsAt, setSeenAlertsAt] = useState(() => { try { return localStorage.getItem("seenAlertsAt") || ""; } catch { return ""; } });
  const [clearedAlertsAt, setClearedAlertsAt] = useState(() => { try { return localStorage.getItem("clearedAlertsAt") || ""; } catch { return ""; } });
  const [dismissedAlerts, setDismissedAlerts] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem("dismissedAlerts") || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  });
  const [alertSaving, setAlertSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [removeErr, setRemoveErr] = useState("");
  const [form, setForm] = useState({ name: "", id: "", code: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("sidebar") === "collapsed");
  const [notice, setNotice] = useState("");
  const [appError, setAppError] = useState("");
  const [toast, setToast] = useState(null);
  const [resetToken, setResetToken] = useState("");
  const [verifyState, setVerifyState] = useState(null);   // { status: "verifying" | "ok" | "err", message?: string }
  const [resent, setResent] = useState(false);
  const wsRef = useRef(null);
  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const toastTimerRef = useRef(null);
  const showToast = (msg, kind = "err") => {
    clearTimeout(toastTimerRef.current);
    setToast({ msg, kind });
    toastTimerRef.current = setTimeout(() => setToast(null), 5000);
  };
  useEffect(() => () => clearTimeout(toastTimerRef.current), []);
  const idKey = list.map((b) => b.id).join(",");
  const idKeyRef = useRef(idKey);
  idKeyRef.current = idKey;

  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem("theme", theme); } catch {} }, [theme]);
  useEffect(() => { document.title = PRODUCT_NAME; }, []);
  useEffect(() => {
    api("/api/auth/me")
      .then(setUser)
      .catch((ex) => {
        if (ex.status === 401) setToken("");
        setUser(null);
      });
  }, []);
  useEffect(() => { try { localStorage.setItem("sidebar", collapsed ? "collapsed" : "open"); } catch {} }, [collapsed]);
  useEffect(() => {
    if (!menu && !notifOpen && !removeTarget) return;
    const onPointerDown = (e) => {
      if (menu && menuRef.current && !menuRef.current.contains(e.target)) setMenu(false);
      if (notifOpen && notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setMenu(false);
        setNotifOpen(false);
        if (removeTarget && !removing) { setRemoveTarget(null); setRemoveErr(""); }
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menu, notifOpen, removeTarget, removing]);
  const handleUnauthorized = () => {
    setToken("");
    setMenu(false);
    setNotifOpen(false);
    setAdding(false);
    setRemoveTarget(null);
    setRemoveErr("");
    setList([]);
    setBoards({});
    setAppError("");
    setNotice("Your session has expired. Please sign in again.");
    setUser(null);
  };

  useEffect(() => {
    if (!user) { setDevicesLoading(false); return; }
    let active = true;
    setDevicesLoading(true);
    setAppError("");
    api("/api/my/devices")
      .then((rows) => { if (active) setList(rows.map((r) => ({ id: r.deviceId, name: r.name }))); })
      .catch((ex) => {
        if (!active) return;
        if (ex.status === 401) {
          handleUnauthorized();
          return;
        }
        setAppError(ex.message || "Could not load your extension boards.");
      })
      .finally(() => { if (active) setDevicesLoading(false); });
    return () => { active = false; };
  }, [user?.id]);
  useEffect(() => {   // email links look like  /#verify=TOKEN  or  /#reset=TOKEN
  const m = window.location.hash.match(/^#(verify|reset)=([\w-]+)$/);
  if (!m) return;
  history.replaceState(null, "", window.location.pathname + window.location.search);   // remove the token from the address bar
  if (m[1] === "reset") setResetToken(m[2]);
  else {
    setVerifyState({ status: "verifying" });
    api("/api/auth/verify-email", { method: "POST", body: { token: m[2] } })
      .then(() => {
        setVerifyState({
          status: "ok",
          message: "Your email address has been verified. You can now add and manage your extension boards.",
        });
        api("/api/auth/me").then(setUser).catch((err) => { if (err.status === 401) { setToken(""); setUser(null); } });
      })
      .catch((e) => {
        setVerifyState({
          status: "err",
          message: e.message || "This verification link is invalid or has expired.",
        });
      });
  }
  }, []);

  const patch = (id, fn) => setBoards((prev) => ({ ...prev, [id]: fn(prev[id] || blank()) }));
  const addLog = (id, msg) => patch(id, (b) => ({ ...b, log: mergeLog(b.log, [{ k: `l|${Date.now()}${Math.random()}`, ts: new Date().toISOString(), msg }]) }));

  // One live WebSocket to the backend (signed-in users only), reconnecting by itself
  useEffect(() => {
    if (!user) return;
    let ws, timer, retry = 0, closed = false;
    const connect = () => {
      const sock = new WebSocket(WS_URL);
      ws = sock; wsRef.current = sock;
      sock.onopen = () => {
        if (closed) return;
        retry = 0;
        const token = getToken();
        if (token) sock.send(JSON.stringify({ type: "auth", token }));
        sock.send(JSON.stringify({ type: "subscribe", devices: idKeyRef.current ? idKeyRef.current.split(",") : [] }));
      };
      sock.onmessage = (e) => {
        if (closed) return;
        let m;
        try { m = JSON.parse(e.data); } catch { return; }
        if (m.type === "state") patch(m.deviceId, (b) => ({ ...b, ...stateFields(m.key, m.data) }));
        else if (m.type === "history") patch(m.deviceId, (b) => ({ ...b, log: mergeLog(b.log, m.events.map(toEntry)) }));
        else if (m.type === "event") patch(m.deviceId, (b) => ({ ...b, log: mergeLog(b.log, [toEntry(m.event)]) }));
        else if (m.type === "error" && m.deviceId) addLog(m.deviceId, m.message);
      };
      sock.onclose = (ev) => {
        if (closed) return;
        if (ev.code === 4001) return;
        if (user.emailVerified) {
          api("/api/auth/me").catch((x) => { if (x.status === 401) handleUnauthorized(); });   // signed out elsewhere?
        }
        timer = setTimeout(connect, Math.min(1000 * 2 ** retry++, 10000));
      };
      sock.onerror = () => sock.close();
    };
    connect();
    return () => { closed = true; clearTimeout(timer); ws && ws.close(); };
  }, [user?.id]);

  useEffect(() => {   // tell the backend which boards are on screen
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "subscribe", devices: idKey ? idKey.split(",") : [] }));
  }, [idKey]);

  const command = async (id, cmd) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) { addLog(id, "Not connected to the server."); return false; }
    ws.send(JSON.stringify({ type: "command", deviceId: id, command: cmd }));
    return true;
  };

  const rename = async (id, name) => {
    const old = list;
    setAppError("");
    setList((l) => l.map((b) => (b.id === id ? { ...b, name } : b)));
    try { await api(`/api/my/devices/${id}`, { method: "PATCH", body: { name } }); }
    catch (ex) {
      setList(old);
      if (ex.status === 401) { handleUnauthorized(); return; }
      setAppError(ex.message || "Could not rename the board.");
    }
  };
  const remove = (b) => {
    setRemoveErr("");
    setRemoveTarget(b);
  };
  const closeRemoveModal = () => {
    if (removing) return;
    setRemoveTarget(null);
    setRemoveErr("");
  };
  const confirmRemove = async () => {
    if (!removeTarget || removing) return;
    const target = removeTarget;
    setRemoving(true);
    setRemoveErr("");
    setAppError("");
    try {
      await api(`/api/my/devices/${target.id}`, { method: "DELETE" });
      setList((l) => l.filter((x) => x.id !== target.id));
      setRemoveTarget(null);
      showToast(`"${target.name}" removed.`, "ok");
    } catch (ex) {
      if (ex.status === 401) { setRemoving(false); handleUnauthorized(); return; }
      setRemoveErr(ex.message || "Could not remove the board.");
    }
    setRemoving(false);
  };
  const closeModal = () => { setAdding(false); setErr(""); setForm({ name: "", id: "", code: "" }); };
  const add = async () => {
    const name = form.name.trim(), id = form.id.trim().toUpperCase();
    if (!name) return setErr("Give the board a name, for example Refrigerator.");
    if (!id || !form.code.trim()) return setErr("Enter the device ID and the claim code from the box.");
    setBusy(true); setErr("");
    try {
      const r = await api("/api/my/devices", { method: "POST", body: { deviceId: id, name, claimCode: form.code } });
      setList((l) => [...l, { id: r.deviceId, name: r.name }]);
      closeModal();
      showToast("Board added.", "ok");
    } catch (ex) {
      if (ex.status === 401) { setBusy(false); handleUnauthorized(); return; }
      const fallback = ex.status === 409 ? "Already in your account." : "Invalid device ID or claim code.";
      showToast(ex.message || fallback, "err");
    }
    setBusy(false);
  };
  const signOut = async () => {
    try { await api("/api/auth/logout", { method: "POST" }); } catch {}
    setToken("");
    setMenu(false); setUser(null); setList([]); setBoards({}); setAppError("");
  };
  const resend = async () => {
    setAppError("");
    try { await api("/api/auth/resend-verification", { method: "POST" }); setResent(true); }
    catch (ex) {
      if (ex.status === 401) { handleUnauthorized(); return; }
      setAppError(ex.message || "Could not resend verification email.");
    }
  };
  const toggleEmailAlerts = async () => {
    if (!user?.emailVerified || alertSaving) return;
    const next = !user.emailAlertsEnabled;
    setAlertSaving(true);
    setAppError("");
    try {
      const r = await api("/api/auth/preferences", { method: "PATCH", body: { emailAlertsEnabled: next } });
      setUser((u) => (u ? { ...u, emailAlertsEnabled: !!r.emailAlertsEnabled } : u));
    } catch (ex) {
      if (ex.status === 401) { setAlertSaving(false); handleUnauthorized(); return; }
      setAppError(ex.message || "Could not update email alert settings.");
    }
    setAlertSaving(false);
  };
  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  if (verifyState) return (
    <>
      <style>{css}</style>
      <div className="auth">
        <div className="authside">
          <Logo size={76} />
          <div className="awm">{PRODUCT_NAME}</div>
          <h2>Control power from anywhere, and know what it is doing.</h2>
          <p className="lead">Switch any appliance on or off from your phone, with live status from the socket itself.</p>
          <div className="feats">
            <div className="feat"><div className="ic"><FiPower size={20} /></div><b>Switch anywhere</b><span>On or off from your phone</span></div>
            <div className="feat"><div className="ic"><FiActivity size={20} /></div><b>Live monitoring</b><span>Temperature, humidity and power</span></div>
            <div className="feat"><div className="ic"><FiBatteryCharging size={20} /></div><b>Power-cut aware</b><span>Backup battery keeps reporting</span></div>
          </div>
          <small className="authfoot">© {new Date().getFullYear()} {PRODUCT_NAME}</small>
        </div>

        <div className="authform">
          <button className="iconbtn" style={{ position: "absolute", top: 20, right: 20 }} onClick={toggleTheme} aria-label="Switch theme">{theme === "dark" ? <FiSun size={18} /> : <FiMoon size={18} />}</button>
          <div className="fcard" role="status" aria-live="polite">
            <div className="authbrand"><Logo size={36} /><span>{PRODUCT_NAME}</span></div>
            {verifyState.status === "verifying" && (
              <>
                <div className="badge"><div className="spinner" aria-hidden="true" /></div>
                <h1>Verifying your email…</h1>
                <p className="muted" style={{ marginTop: 8, fontSize: 14, lineHeight: 1.6 }}>
                  Please wait while we confirm your email address.
                </p>
              </>
            )}
            {verifyState.status === "ok" && (
              <>
                <div className="badge ok"><FiCheck size={26} /></div>
                <h1>Email verified</h1>
                <p className="muted" style={{ marginTop: 8, fontSize: 14, lineHeight: 1.6 }}>
                  {verifyState.message}
                </p>
                <button type="button" className="btn primary" style={{ width: "100%", marginTop: 24 }} onClick={() => setVerifyState(null)}>
                  {user ? "Continue to dashboard" : "Sign in"}
                </button>
              </>
            )}
            {verifyState.status === "err" && (
              <>
                <div className="badge err"><FiAlertTriangle size={24} /></div>
                <h1>Verification failed</h1>
                <p className="muted" style={{ marginTop: 8, fontSize: 14, lineHeight: 1.6 }}>
                  {verifyState.message}
                </p>
                <button type="button" className="btn primary" style={{ width: "100%", marginTop: 24 }} onClick={() => setVerifyState(null)}>
                  {user ? "Continue to dashboard" : "Back to sign in"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
  if (user === undefined) return (
    <>
      <style>{css}</style>
      <div className="loader" role="status" aria-live="polite">
        <Logo size={52} />
        <div className="spinner" aria-hidden="true" />
        <p>Loading…</p>
      </div>
    </>
  );
  if (user === null || resetToken) return (
  <><style>{css}</style>
    <AuthScreen onAuthed={(u) => { setNotice(""); setUser(u); }} theme={theme} onTheme={toggleTheme} resetToken={resetToken}
      notice={user === null ? notice : ""} onResetDone={() => { setResetToken(""); setUser(null); }} /></>
  );

  const stat = (b) => boards[b.id] || blank();
  const total = list.length;
  const onlineN = list.filter((b) => stat(b).online).length;
  const onN = list.filter((b) => stat(b).online && stat(b).relay?.actual === "ON").length;
  const attention = list.filter((b) => { const x = stat(b); return !x.online || x.mains === "OFF" || x.relay?.match === false; }).length;
  const dismissedSet = new Set(dismissedAlerts);
  const alerts = list.flatMap((b) => {
    const x = stat(b);
    const items = x.log
      .filter((e) => CRITICAL_EVENTS.has(e.type))
      .map((e) => ({ k: `${b.id}|${e.k}`, boardName: b.name, type: e.type, ts: e.ts, msg: e.msg }));
    const hasLowLog = x.log.some((e) => e.type === "low_battery");
    if (!hasLowLog && x.battery?.percent != null && x.battery.percent < 20) {
      items.push({
        k: `${b.id}|low_battery|live`,
        boardName: b.name,
        type: "low_battery",
        ts: new Date().toISOString(),
        msg: `Backup battery low (${x.battery.percent}%)`,
      });
    }
    return items;
  })
    .filter((a) => !dismissedSet.has(a.k) && (!clearedAlertsAt || a.ts > clearedAlertsAt))
    .sort((a, b) => (a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0))
    .slice(0, 20);
  const unreadCount = seenAlertsAt ? alerts.filter((a) => a.ts > seenAlertsAt).length : alerts.length;
  const markAlertsRead = () => {
    const stamp = alerts[0]?.ts || new Date().toISOString();
    setSeenAlertsAt(stamp);
    try { localStorage.setItem("seenAlertsAt", stamp); } catch {}
  };
  const dismissAlert = (key) => {
    setDismissedAlerts((prev) => {
      if (prev.includes(key)) return prev;
      const next = [...prev, key].slice(-200);
      try { localStorage.setItem("dismissedAlerts", JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const clearAllAlerts = () => {
    const stamp = alerts[0]?.ts && alerts[0].ts > new Date().toISOString() ? alerts[0].ts : new Date().toISOString();
    const keys = alerts.map((a) => a.k);
    setClearedAlertsAt(stamp);
    setSeenAlertsAt(stamp);
    try {
      localStorage.setItem("clearedAlertsAt", stamp);
      localStorage.setItem("seenAlertsAt", stamp);
    } catch {}
    if (keys.length) {
      setDismissedAlerts((prev) => {
        const next = Array.from(new Set([...prev, ...keys])).slice(-200);
        try { localStorage.setItem("dismissedAlerts", JSON.stringify(next)); } catch {}
        return next;
      });
    }
  };
  const toggleNotifs = () => {
    setMenu(false);
    setNotifOpen((open) => {
      if (!open && alerts.length > 0) markAlertsRead();
      return !open;
    });
  };
  const initials = (user.fullName || user.email).split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
  <div className="app">
    <style>{css}</style>

    <header className="topbar">
      <div className="tleft">
        <div className="brand"><Logo size={46} /><div><div className="bname">{PRODUCT_NAME}</div></div></div>
      </div>
      <div className="tools">
        <button className="iconbtn" onClick={toggleTheme} aria-label="Switch theme">{theme === "dark" ? <FiSun size={19} /> : <FiMoon size={19} />}</button>
        <div ref={notifRef} style={{ position: "relative", display: "inline-flex" }}>
          <button className="iconbtn" onClick={toggleNotifs} aria-label="Notifications" aria-expanded={notifOpen} aria-haspopup="menu">
            <FiBell size={19} />
            {unreadCount > 0 && <span className="bellbadge" aria-label={`${unreadCount} unread alerts`}>{unreadCount > 9 ? "9+" : unreadCount}</span>}
          </button>
          {notifOpen && (
            <div className="menu notifmenu" role="menu">
              <div className="notifhead">
                <span>Alerts</span>
                <div className="notifheadright">
                  {alerts.length > 0 && <button type="button" className="notifclear" onClick={clearAllAlerts}>Clear all</button>}
                  <span className="muted" style={{ fontWeight: 500, fontSize: 12 }}>{alerts.length} recent</span>
                </div>
              </div>
              <div className="notiflist">
                {alerts.length === 0 ? (
                  <div className="notifempty">All clear. No critical alerts.</div>
                ) : (
                  alerts.map((a) => (
                    <div className="notifitem" key={a.k}>
                      <span className="notifdot" style={{ background: a.type === "mains_lost" || a.type === "low_battery" ? C.amber : C.red }} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 600 }}>{a.boardName}</div>
                        <div className="muted">{a.msg}</div>
                        <div className="notifmeta"><span>{fmtStamp(a.ts)}</span></div>
                      </div>
                      <button type="button" className="notifdismiss" onClick={() => dismissAlert(a.k)} aria-label="Clear alert" title="Clear alert">
                        <FiX size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
        <div ref={menuRef} style={{ position: "relative", display: "inline-flex" }}>
          <button className="avatar" onClick={() => { setNotifOpen(false); setMenu((open) => !open); }} aria-label="Account menu" aria-expanded={menu} aria-haspopup="menu">{initials}</button>
          {menu && (
            <div className="menu" role="menu">
              <div className="who"><b>{user.fullName}</b><span>{user.email}</span></div>
              <button className="nav" onClick={signOut}><FiLogOut size={16} /> Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>

    <div className="body">
      <aside className={`side${collapsed ? " collapsed" : ""}`}>
        <button className="nav sidetoggle" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          <FiSidebar size={18} /><span className="nlabel">Collapse</span>
        </button>
        <div className="sdiv" />
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`nav${tab === id ? " on" : ""}`}
            title={label}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => setTab(id)}
          >
            <Icon size={18} /><span className="nlabel">{label}</span>
          </button>
        ))}
      </aside>

      <main className="main">
        {!user.emailVerified && (
        <div className="banner" role="status">
          <span><b>Verify your email.</b> We sent a link to {user.email}. You need it before you can add a board.</span>
          <button className="btn sm" onClick={resend} disabled={resent}>{resent ? "Email sent" : "Resend email"}</button>
        </div>
        )}
        {notice && (
          <div className="banner ok" role="status"><span>{notice}</span><button className="btn sm" onClick={() => setNotice("")}>Dismiss</button></div>
        )}
        {appError && (
          <div className="banner err" role="alert"><span>{appError}</span><button className="btn sm" onClick={() => setAppError("")}>Dismiss</button></div>
        )}

        {tab === "overview" && (
          <>
            <div className="pagehead">
              <div><h1>Overview</h1><p>Welcome back, {user.fullName.split(" ")[0]}</p></div>
              <button className="btn primary sm" onClick={() => setAdding(true)}><FiPlus size={16} /> Add extension board</button>
            </div>
            <div className="kpis">
              <div className="kpi"><small><FiPower size={15} /> Boards</small><b>{total}</b></div>
              <div className="kpi"><small><FiWifi size={15} /> Online</small><b style={{ color: total && onlineN === total ? C.green : C.text }}>{onlineN}<span className="muted" style={{ fontSize: 16 }}> / {total}</span></b></div>
              <div className="kpi"><small><FiZap size={15} /> Sockets on</small><b>{onN}</b></div>
              <div className="kpi"><small><FiAlertTriangle size={15} /> Needs attention</small><b style={{ color: attention ? C.amber : C.green }}>{attention}</b></div>
            </div>

            {devicesLoading ? (
              <div className="loader inline" role="status" aria-live="polite"><div className="spinner" aria-hidden="true" /><p>Loading your boards…</p></div>
            ) : list.length === 0 && (
              <div className="empty">
                <p style={{ marginBottom: 16 }}>No extension boards on your account yet.</p>
                <button className="btn primary sm" onClick={() => setAdding(true)}><FiPlus size={16} /> Add extension board</button>
              </div>
            )}
            {!devicesLoading && list.map((b) => <Unit key={b.id} meta={b} board={stat(b)} onCommand={command} onLog={addLog} onRename={rename} onRemove={() => remove(b)} />)}
          </>
        )}

        {tab === "sockets" && (
          <>
            <div className="pagehead">
              <div><h1>Sockets</h1><p>Control power for each connected extension board.</p></div>
              <button className="btn primary sm" onClick={() => setAdding(true)}><FiPlus size={16} /> Add extension board</button>
            </div>
            {devicesLoading ? (
              <div className="loader inline" role="status" aria-live="polite"><div className="spinner" aria-hidden="true" /><p>Loading your boards…</p></div>
            ) : list.length === 0 ? (
              <div className="empty">
                <p style={{ marginBottom: 16 }}>No extension boards on your account yet.</p>
                <button className="btn primary sm" onClick={() => setAdding(true)}><FiPlus size={16} /> Add extension board</button>
              </div>
            ) : (
              <div className="two">
                {list.map((b) => {
                  const board = stat(b);
                  const unknown = !board.online || !board.relay;
                  const isOn = !unknown && board.relay.actual === "ON";
                  const fault = !unknown && board.relay.match === false;
                  return (
                    <div className="card" key={b.id} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                      <div className="cardhead">
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 17, wordBreak: "break-word" }}>{b.name}</div>
                          <div className="uid">{b.id}</div>
                        </div>
                        <span className="pill"><span className="dot" style={{ background: board.online ? C.green : C.red }} />{board.online ? "Online" : "Offline"}</span>
                      </div>
                      <Socket on={isOn} unknown={unknown} fault={fault} />
                      <div className="state" style={{ color: fault ? C.red : isOn ? C.green : C.text }}>{unknown ? "–" : isOn ? "On" : "Off"}</div>
                      <div className="sub">
                        {fault ? <span style={{ color: C.red }}>Relay mismatch (asked {board.relay.commanded}, shows {board.relay.actual})</span>
                          : !board.online ? "Board is offline" : isOn ? "Power is on" : "Power is off"}
                      </div>
                      <div className="btns">
                        <button className={`btn${isOn ? " primary" : ""}`} disabled={!board.online} onClick={() => command(b.id, "ON")}>Turn on</button>
                        <button className={`btn${!unknown && !isOn ? " primary" : ""}`} disabled={!board.online} onClick={() => command(b.id, "OFF")}>Turn off</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === "environment" && (
          <>
            <div className="pagehead">
              <div><h1>Environment</h1><p>Live temperature and humidity inside each socket.</p></div>
            </div>
            {devicesLoading ? (
              <div className="loader inline" role="status" aria-live="polite"><div className="spinner" aria-hidden="true" /><p>Loading your boards…</p></div>
            ) : list.length === 0 ? (
              <div className="empty">
                <p style={{ marginBottom: 16 }}>No extension boards on your account yet.</p>
                <button className="btn primary sm" onClick={() => setAdding(true)}><FiPlus size={16} /> Add extension board</button>
              </div>
            ) : (
              <div className="two">
                {list.map((b) => {
                  const board = stat(b);
                  return (
                    <div className="card" key={b.id}>
                      <div className="cardhead" style={{ marginBottom: 16 }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 17, wordBreak: "break-word" }}>{b.name}</div>
                          <div className="uid">{b.id}</div>
                        </div>
                        <span className="pill"><span className="dot" style={{ background: board.online ? C.green : C.red }} />{board.online ? "Online" : "Offline"}</span>
                      </div>
                      <div className="gauges">
                        <Gauge value={board.dht?.temperature ?? null} min={0} max={60} stops={FIRE} unit="°C" label="Temperature" decimals={1} />
                        <Gauge value={board.dht?.humidity ?? null} min={0} max={100} stops={WATER} unit="%" label="Humidity" icon={<FiDroplet style={{ verticalAlign: -2 }} />} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === "power" && (
          <>
            <div className="pagehead">
              <div><h1>Power</h1><p>Mains supply status and backup battery health.</p></div>
            </div>
            {devicesLoading ? (
              <div className="loader inline" role="status" aria-live="polite"><div className="spinner" aria-hidden="true" /><p>Loading your boards…</p></div>
            ) : list.length === 0 ? (
              <div className="empty">
                <p style={{ marginBottom: 16 }}>No extension boards on your account yet.</p>
                <button className="btn primary sm" onClick={() => setAdding(true)}><FiPlus size={16} /> Add extension board</button>
              </div>
            ) : (
              <div className="two">
                {list.map((b) => {
                  const board = stat(b);
                  const onBattery = board.mains === "OFF";
                  const pct = board.battery ? board.battery.percent : null;
                  const battColor = pct == null ? C.muted : pct < 20 ? C.red : onBattery ? C.amber : C.green;
                  return (
                    <div className="card" key={b.id}>
                      <div className="cardhead">
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 17, wordBreak: "break-word" }}>{b.name}</div>
                          <div className="uid">{b.id}</div>
                        </div>
                        <span className="pill"><span className="dot" style={{ background: board.online ? C.green : C.red }} />{board.online ? "Online" : "Offline"}</span>
                      </div>
                      <div className="row"><span className="muted">Mains supply</span>
                        <strong style={{ color: onBattery ? C.amber : board.mains ? C.green : C.muted }}>{onBattery ? "Lost" : board.mains ? "Available" : "Waiting"}</strong></div>
                      <div className="row"><span className="muted">Running on</span>
                        <strong>{onBattery ? <span style={{ color: C.amber }}>Backup battery</span> : board.mains ? "Mains" : "–"}</strong></div>
                      <div className="row" style={{ display: "block" }}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span className="muted"><FiBatteryCharging style={{ verticalAlign: -2 }} /> Backup battery</span>
                          <strong style={{ color: battColor }}>{pct == null ? "–" : `${pct}%`}{board.battery?.voltage ? <span className="muted" style={{ fontWeight: 400 }}> · {board.battery.voltage.toFixed(2)} V</span> : null}</strong>
                        </div>
                        <div className="bar"><div style={{ width: `${pct ?? 0}%`, background: battColor }} /></div>
                      </div>
                      {onBattery && (
                        <p className="sub" style={{ color: C.amber, textAlign: "left", marginTop: 10 }}>
                          Mains has failed. Running on backup battery{pct != null ? ` (${pct}%)` : ""}.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === "settings" && (
          <>
            <div className="pagehead">
              <div><h1>Settings</h1><p>Manage your account, appearance, and linked boards.</p></div>
            </div>
            <div className="two">
              <div className="card">
                <h3><FiMail size={16} /> Account</h3>
                <div className="row"><span className="muted">Name</span><strong>{user.fullName}</strong></div>
                <div className="row"><span className="muted">Email</span><strong>{user.email}</strong></div>
                <div className="row">
                  <span className="muted">Verification</span>
                  <strong style={{ color: user.emailVerified ? C.green : C.amber }}>{user.emailVerified ? "Verified" : "Pending"}</strong>
                </div>
                <div className="btns" style={{ maxWidth: "none" }}>
                  {!user.emailVerified && <button className="btn" onClick={resend} disabled={resent}>{resent ? "Email sent" : "Resend verification"}</button>}
                  <button className="btn" onClick={signOut}><FiLogOut size={15} style={{ verticalAlign: -2, marginRight: 6 }} />Sign out</button>
                </div>
              </div>
              <div className="card">
                <h3>{theme === "dark" ? <FiMoon size={16} /> : <FiSun size={16} />} Appearance</h3>
                <div className="row">
                  <span className="muted">Theme</span>
                  <strong style={{ textTransform: "capitalize" }}>{theme}</strong>
                </div>
                <div className="btns" style={{ maxWidth: "none" }}>
                  <button className={`btn${theme === "light" ? " primary" : ""}`} onClick={() => setTheme("light")}><FiSun size={15} style={{ verticalAlign: -2, marginRight: 6 }} />Light</button>
                  <button className={`btn${theme === "dark" ? " primary" : ""}`} onClick={() => setTheme("dark")}><FiMoon size={15} style={{ verticalAlign: -2, marginRight: 6 }} />Dark</button>
                </div>
              </div>
            </div>
            <div className="card" style={{ marginTop: 20 }}>
              <h3><FiBell size={16} /> Notifications</h3>
              <div className="row">
                <div className="rowinfo">
                  <strong>Email alerts</strong>
                  <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                    Get an email when a board loses mains power, goes offline, hits a relay fault, or drops below 20% battery.
                  </p>
                  {!user.emailVerified && (
                    <p style={{ color: C.amber, fontSize: 12, marginTop: 6 }}>Verify your email address first to enable email alerts.</p>
                  )}
                </div>
                <label className="switch" aria-label="Enable email alerts">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-checked={!!user.emailAlertsEnabled}
                    checked={!!user.emailAlertsEnabled}
                    disabled={!user.emailVerified || alertSaving}
                    onChange={toggleEmailAlerts}
                  />
                  <span className="switchtrack" />
                </label>
              </div>
            </div>
            <div className="card" style={{ marginTop: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 12, flexWrap: "wrap" }}>
                <h3 style={{ marginBottom: 0 }}><FiPower size={16} /> Linked extension boards ({list.length})</h3>
                <button className="btn primary sm" onClick={() => setAdding(true)}><FiPlus size={16} /> Add board</button>
              </div>
              {devicesLoading ? (
                <div className="loader inline" role="status" aria-live="polite"><div className="spinner" aria-hidden="true" /><p>Loading your boards…</p></div>
              ) : list.length === 0 ? (
                <p className="muted">No extension boards linked to your account yet.</p>
              ) : (
                list.map((b) => (
                  <div className="row wraprow" key={b.id}>
                    <div className="rowinfo">
                      <strong>{b.name}</strong>
                      <div className="uid" style={{ marginTop: 2 }}>{b.id}</div>
                    </div>
                    <button className="btn sm" onClick={() => remove(b)}><FiTrash2 size={15} /> Remove</button>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </main>
    </div>

    {adding && (
      <div className="modal" onClick={closeModal}>
        <div className="card" onClick={(e) => e.stopPropagation()}>
          <h3>Add extension board</h3>
          <label className="lbl" style={{ marginTop: 0 }} htmlFor="bn">What is it powering?</label>
          <input id="bn" className="field" autoFocus value={form.name} maxLength={40} placeholder="e.g. Refrigerator" onChange={(e) => { setForm({ ...form, name: e.target.value }); setErr(""); }} />
          <div className="chips">{QUICK_NAMES.map((n) => <button key={n} className="chip" onClick={() => setForm({ ...form, name: n })}>{n}</button>)}</div>
          <label className="lbl" htmlFor="bi">Device ID</label>
          <input id="bi" className="field" value={form.id} maxLength={32} placeholder="A0B7654636DC" onChange={(e) => { setForm({ ...form, id: e.target.value }); setErr(""); }} />
          <label className="lbl" htmlFor="bc">Claim code (printed on the box)</label>
          <input id="bc" className="field" value={form.code} maxLength={20} placeholder="XXXX-XXXX-XXXX" onKeyDown={(e) => e.key === "Enter" && add()} onChange={(e) => { setForm({ ...form, code: e.target.value }); setErr(""); }} />
          {err && <p className="err" role="alert">{err}</p>}
          <div className="btns" style={{ maxWidth: "none" }}>
            <button className="btn" onClick={closeModal}>Cancel</button>
            <button className="btn primary" onClick={add} disabled={busy}>{busy ? "Checking…" : "Add board"}</button>
          </div>
        </div>
      </div>
    )}
    {removeTarget && (
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="rm-title" aria-describedby="rm-desc" onClick={closeRemoveModal}>
        <div className="card" onClick={(e) => e.stopPropagation()}>
          <div className="dialogicon" aria-hidden="true"><FiTrash2 size={20} /></div>
          <h2 className="dialogtitle" id="rm-title">Remove extension board?</h2>
          <p className="dialogdesc" id="rm-desc">
            Remove <strong>&ldquo;{removeTarget.name}&rdquo;</strong> ({removeTarget.id}) from your account? You can add it again later with its claim code.
          </p>
          {removeErr && <p className="err" role="alert">{removeErr}</p>}
          <div className="btns" style={{ maxWidth: "none" }}>
            <button type="button" className="btn" onClick={closeRemoveModal} disabled={removing}>Cancel</button>
            <button type="button" className="btn danger busy" onClick={confirmRemove} disabled={removing} aria-busy={removing}>
              {removing ? <><span className="spinner sm" aria-hidden="true" /> Removing…</> : "Remove board"}
            </button>
          </div>
        </div>
      </div>
    )}
    {toast && (
      <div className={`toast ${toast.kind}`} role={toast.kind === "err" ? "alert" : "status"} aria-live="polite">
        <span>{toast.msg}</span>
        <button type="button" onClick={() => { clearTimeout(toastTimerRef.current); setToast(null); }}>Dismiss</button>
      </div>
    )}
  </div>
);
}