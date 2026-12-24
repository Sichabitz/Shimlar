// Reading and sending chat, for the game and for the page with only the chat.
// Sending has a panel of its own (arvot3), so it never waits for a fight, or a fight for it.
var cdel=3000,chatonly=0,chatTimer=0,chatReading=false,chatSending=false,chatSentText="",chatSendTimer=0;
// Fast, Average and Slow chat: 3, 6 and 9 seconds
function refdel(dx){
	cdel=dx*1000;
	nextchat(cdel);
}
function nextchat(wait){
	clearTimeout(chatTimer);
	chatTimer=setTimeout(getnewchat,wait);
}
function chatLoggedOut(){
	alert('Logged out!');
	top.location.href=gUrl;
}
function getnewchat(){
	if(chatReading||login=="") return;
	if(!checkLoginCookieForChat()){ chatLoggedOut(); return; }
	// chatonly: how long the player only looked, in ms. Every action and message sets it to 0.
	var justChat=/justchat/.test(location.pathname);
	if(chatonly>=(justChat ? 40 : 20)*60000){
		alert(justChat ? "You seem to be Away or not Playing. Please login again :)" : "Please login again :)");
		top.location.href=gUrl+(justChat ? "/justchat.php" : "/game.php");
		return;
	}
	// nobody looks at a page in the background: ask less often there
	var wait=document.hidden ? Math.max(cdel,24000) : cdel;
	chatReading=true;
	var stop=window.AbortController ? new AbortController() : null, late=setTimeout(function(){ if(stop) stop.abort(); },15000);
	var done=function(){ clearTimeout(late); chatReading=false; if(login!="") nextchat(wait); };
	chatonly+=wait;
	fetch("cx.php",{method:"POST",body:new URLSearchParams({l:login,p:pword}),signal:stop ? stop.signal : undefined}).then(function(r){
		if(!r.ok) throw new Error(r.status);
		return r.arrayBuffer();
	}).then(function(answer){
		if(login=="") return;
		// written, not loaded: no loading bar and no step for the button Back every few seconds
		var d=top.arvot2.document;
		d.open(); d.write(new TextDecoder("windows-1252").decode(answer)); d.close();
	}).then(done,done);
}
document.addEventListener("visibilitychange",function(){
	if(!document.hidden&&chatTimer) nextchat(0);
});
function chatsend(){
	var msg=top.chat.msg;
	if(chatSending||msg.target.value=="") return;
	if(!checkLoginCookieForChat()){ chatLoggedOut(); return; }
	chatSending=true;
	chatSentText=msg.target.value;
	msg.k.value=chatmode;
	msg.btn_chat.disabled=true;
	msg.submit();
	// the next line can be typed at once
	msg.target.value="";
	// no answer: give the text back, unless there is a new one
	chatSendTimer=setTimeout(function(){
		if(msg.target.value=="") msg.target.value=chatSentText;
		chatSent();
	},10000);
}
// the answer is there (upd8.js)
function chatSent(){
	clearTimeout(chatSendTimer);
	chatSending=false;
	top.chat.msg.btn_chat.disabled=false;
}
// The lines, newest first. Who scrolled down to read older ones stays there.
function showChat(el,html){
	if(el.shown===html) return;
	var before=el.scrollHeight, at=el.channel===chatmode ? el.scrollTop : 0;
	if(window.setHtml) setHtml(el,html); else el.innerHTML=html;
	el.shown=html; el.channel=chatmode;
	el.scrollTop=at>0 ? at+el.scrollHeight-before : 0;
}
