// The mobile version: the same game and look, laid out as one page (see incz/frames.inc and phone.css).
// Players choose it on the welcome page or the login page (?view=mobile or ?view=computer), and it is
// remembered. Who never chose gets the one for the screen. The computer version uses only the first functions.
var MOBILE=(function() {
	// a panel does what the page around it does
	try { if (window.parent!=window && window.parent.MOBILE!==undefined) return window.parent.MOBILE; } catch(e) {}
	var asked=/[?&]view=(mobile|computer)/.exec(location.search), view=asked ? asked[1] : null;
	try {
		if (view) localStorage.setItem("shimlar_view",view);
		else view=localStorage.getItem("shimlar_view");
	} catch(e) {}
	if (view=="mobile" || view=="computer") return view=="mobile";
	return window.matchMedia("(max-device-width:700px), (max-device-height:500px)").matches;
})();
if (window.parent==window) {
	if (MOBILE) document.documentElement.className="mobile";
	// a phone with the computer version shows all of it, to zoom in
	document.write("<meta name='viewport' content='width="+(MOBILE ? "device-width, initial-scale=1" : "1000")+"'>");
}
// the number: a phone keeps a file for a while, so change it with phone.css
// in both versions a locked button looks locked, and tapping fast does not zoom in
function phoneCss() {
	return "<style>INPUT:disabled { opacity:.45; } INPUT, SELECT, A { touch-action:manipulation; }"+
		// Settings: the choice that counts is filled
		" .choice { max-width:420px; } .choice INPUT { width:84px; } .choice INPUT.on { background:#DDDD00; color:#000000; border-color:#DDDD00; font-weight:bold; }"+
		// Dark Mode, see darkMode in inter8.js. Some browsers open a list on white unless its lines have a colour too.
		" .dark { color-scheme:dark; } .dark BODY { background:#000000; } .dark SELECT, .dark OPTION { background-color:#000000; color:#EEEEEE; } .dark SELECT { border:1px solid #CCCCCC; }"+
		// the black box of the chat does not show on black: a line where it ends
		(MOBILE ? "" : " .dark TD.chat { border-bottom:1px solid #999999; }")+"</style>"+
		(MOBILE ? "<link href='/phone.css?5' rel='stylesheet' type='text/css'>" : "");
}
function isPhone() {
	return MOBILE;
}
// on the login page
function otherView() {
	var other=MOBILE ? "computer" : "mobile";
	return "<a href='"+top.location.pathname+"?view="+other+"' target='_top'>Go to the "+other+" version</a>";
}
function phonePlay() {
	document.body.className="playing";
	if (isPhone()) window.scrollTo(0,0);
}
// a message in the action panel while logging in: show it above the form
function phoneMessage() {
	document.body.className="login message";
	if (isPhone()) window.scrollTo(0,0);
}

// Each panel gets the height of its contents. The panels are often written anew, so just look.
function phoneFit() {
	var names=["invent","toiminta","chat"], above=0;
	for (var i=0;i<names.length;i++) {
		var frame=document.getElementById("f_"+names[i]);
		if (!frame) continue;
		if (!isPhone()) { frame.style.height=""; continue; }
		var doc=frame.contentDocument;
		if (!doc || !doc.body) continue;
		// the lines of the chat get what is left of the screen
		var lines=names[i]=="chat" ? doc.getElementById("chatstr") : null;
		if (lines && !(window.visualViewport && visualViewport.scale>1.01)) {
			var room=Math.max(110,window.innerHeight-above-Math.ceil(lines.getBoundingClientRect().top+doc.defaultView.pageYOffset)-10)+"px";
			if (lines.style.height!=room) lines.style.height=room;
		}
		var range=doc.createRange();
		range.selectNodeContents(doc.body);
		var high=Math.ceil(range.getBoundingClientRect().bottom+doc.defaultView.pageYOffset)+8;
		if (doc.documentElement.scrollHeight>frame.offsetHeight) high=Math.max(high,doc.documentElement.scrollHeight);
		if (Math.abs(high-frame.offsetHeight)>1 && high+"px"!=frame.style.height) frame.style.height=high+"px";
		// on a phone on its side the character stands beside the rest
		if (names[i]!="invent" || !window.matchMedia("(orientation:landscape) and (max-device-height:500px), (orientation:landscape) and (max-device-width:700px)").matches) above+=high;
	}
}
if (window.parent==window) setInterval(phoneFit,200);

// Log out: end the session on the server, forget the login, and go to the welcome page.
function logOut() {
	// nothing that still runs or arrives may disturb it
	for (var i=setTimeout(function(){},0); i>0; i--) { clearTimeout(i); clearInterval(i); }
	if (window.stop) window.stop();
	// a beacon still arrives when the page is gone
	if (login && navigator.sendBeacon) navigator.sendBeacon("logout.php",new URLSearchParams({l:login,p:pword}));
	// a later login in another window has its own cookies: leave those
	if (getCookie("loginName")==loginName && getCookie("loginTime")==loginTime) eraseLoginCookie();
	login=pword=loginName=loginTime="";
	try { sessionStorage.setItem("shimlar_out","1"); } catch (e) {}
	location.replace("/");
}
// The span takes the finger too: on a phone it is bigger than the button.
function logOutButton() {
	return "<span class=out onclick='top.logOut()'><input type=button value='Log out'></span>";
}
// After Log out the button Back must not bring the player back: a browser sends the forms of the panels again,
// with the login in them, or shows the page as it was.
if (window.parent==window && /game|justchat/.test(location.pathname)) {
	var wentBack=function(shown) {
		var out=null, how=window.performance && performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
		try { out=sessionStorage.getItem("shimlar_out"); } catch (e) {}
		if (out && (shown || how && how.type=="back_forward")) { if (window.stop) window.stop(); location.replace("/"); }
	};
	wentBack(false);
	window.addEventListener("pageshow",function(event) { if (event.persisted) wentBack(true); });
}

// The character panel: the name and all numbers, the menu, and below it what was chosen there.
function phoneStats(page) {
	var part=vit>0 ? health/vit : 0;
	var life=part>=1 ? "43F4FF" : part>=0.6 ? "00CA18" : part>=0.2 ? "E5FF39" : part>0 ? "FF017F" : "D2D0D0";
	var side=alignx>100 ? "43F4FF" : alignx<-100 ? "FF017F" : "D2D0D0";
	var row=function() { return "<tr><td>"+Array.prototype.join.call(arguments,"</td><td>")+"</td></tr>"; };
	var link=function(mode,name) {
		return statmode==mode ? "<a href='javascript:top.statmod(0)'><b>"+name+"</b></a>" : "<a href='javascript:top.statmod("+mode+")'>"+name+"</a>";
	};
	var menu=[link(1,"Items")];
	// the school in 2007 asks gold to tell them
	if (masteries[0]!="?") menu.push(link(2,"Skills"));
	if (loc_zone!=10&&loc_zone!=21&&loc_zone!=22) menu.push(link(3,"Zone Map"));
	menu.push(link(4,"Settings"));
	menu.push("<a href='map.htm' target='_blank'>Map</a>","<a href='manual.htm' target='_blank'>Manual</a>","<a href='commands.htm' target='_blank'>Commands</a>");
	return logOutButton()+"<center class=who><h4>"+pname+" "+lastname+"</h4> "+race+", level "+lvl+(clan!=""&&clan!="a" ? " ("+clan+" clan)" : "")+"</center>"+
		"<table class=numbers>"+
		row("Exp: "+pil(exp),freelvl>0 ? "<b>Free levels: "+freelvl+"</b>" : "Next: "+pil(nxlvl))+
		row("Gold: "+pil(gold),"Bank: "+pil(banked))+
		row("<font color="+life+">Life: <b>"+pil(health)+" ("+pil(vit)+")</b></font>","Alignment: <b><font color="+side+">"+pil(alignx)+"</font></b>")+
		"</table><table class=numbers>"+
		row("Str: "+pil(str),"Dex: "+pil(dex),"Vit: "+pil(vit))+
		row("Ntl: "+pil(ntl),"Wis: "+pil(wis),tstatus==1 ? "Turns: "+turns : "")+
		"</table><div class=menu>"+menu.join(" ")+"</div>"+
		(statmode==0 ? "" : "<div class=page>"+page+"</div>");
}

// Where you are on the left, the direction signs around Refresh on the right.
function phoneMove(doc) {
	var sign=function(name) { return doc.getElementsByName(name)[0].parentNode; };
	var old=doc.getElementsByName("mN")[0];
	while (old.tagName!="TABLE") old=old.parentNode;
	var here=old.rows[0].cells[0], more=old.rows[1].cells[0], refresh=more.getElementsByTagName("input")[0];
	var box=doc.createElement("div"), where=doc.createElement("div"), pad=doc.createElement("div");
	box.className="move"; where.className="where"; pad.className="pad";
	while (here.firstChild) where.appendChild(here.firstChild);
	var enter=more.getElementsByTagName("a")[0];
	if (enter) { enter.className="enter"; where.appendChild(enter); }
	var add=function(place,what) { what.style.gridArea=place; pad.appendChild(what); };
	add("n",sign("mN")); add("w",sign("mW")); add("e",sign("mE")); add("s",sign("mS"));
	if (refresh) add("c",refresh);
	box.appendChild(where); box.appendChild(pad);
	old.parentNode.replaceChild(box,old);
}
