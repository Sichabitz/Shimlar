// Phones: the same game and look, laid out as one page to scroll (see incz/frames.inc, which
// has the same PHONE). Computers use none of this but the first two functions.
var PHONE="(max-device-width:700px), (max-device-height:500px)";
function phoneCss() {
	return "<link href='/phone.css' rel='stylesheet' type='text/css' media='"+PHONE+"'>";
}
function isPhone() {
	return window.matchMedia(PHONE).matches;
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
	var names=["invent","toiminta","chat"];
	for (var i=0;i<names.length;i++) {
		var frame=document.getElementById("f_"+names[i]);
		if (!frame) continue;
		if (!isPhone()) { frame.style.height=""; continue; }
		var doc=frame.contentDocument;
		if (!doc || !doc.body) continue;
		var range=doc.createRange();
		range.selectNodeContents(doc.body);
		var high=Math.ceil(range.getBoundingClientRect().bottom+doc.defaultView.pageYOffset)+8;
		if (doc.documentElement.scrollHeight>frame.offsetHeight) high=Math.max(high,doc.documentElement.scrollHeight);
		if (Math.abs(high-frame.offsetHeight)>1 && high+"px"!=frame.style.height) frame.style.height=high+"px";
	}
}
if (window.parent==window) setInterval(phoneFit,200);

// The character panel: name, level, life, the menu; all numbers folded away under Full Stats.
var phoneOpen=false;
function phoneStats(page) {
	var part=Math.max(0,Math.min(100,vit>0 ? 100*health/vit : 0));
	var colour=part>=100 ? "43F4FF" : part>=60 ? "00CA18" : part>=20 ? "E5FF39" : "FF017F";
	var link=function(mode,name) {
		return statmode==mode ? "<b>"+name+"</b>" : "<a href='javascript:top.statmod("+mode+")'>"+name+"</a>";
	};
	var menu=[link(0,"Stats"),link(1,"Items")];
	// the school in 2007 asks gold to tell them
	if (masteries[0]!="?") menu.push(link(2,"Skills"));
	if (loc_zone!=10&&loc_zone!=21&&loc_zone!=22) menu.push(link(3,"Zone Map"));
	menu.push("<a href='map.htm' target='_blank'>Map</a>","<a href='manual.htm' target='_blank'>Manual</a>","<a href='commands.htm' target='_blank'>Commands</a>");
	var top_="<center><h4>"+pname+" "+lastname+"</h4>"+race+", level "+lvl+(clan!=""&&clan!="a" ? " ("+clan+" clan)" : "")+
		"<div class=life><i style='width:"+part+"%;background:#"+colour+"'></i></div>"+
		"<font color="+colour+">Life: <b>"+pil(health)+" ("+pil(vit)+")</b></font> &nbsp; Gold: "+pil(gold)+
		(freelvl>0 ? " &nbsp; <b>Free levels: "+freelvl+"</b>" : "")+
		"<div class=menu>"+menu.join(" | ")+"</div></center>";
	if (statmode==0) page="<a href='javascript:top.phoneFull()'>"+(phoneOpen ? "&#9660;" : "&#9654;")+" Full Stats</a>"+(phoneOpen ? page : "");
	return top_+"<div class=page>"+page+"</div>";
}

function phoneFull() {
	phoneOpen=!phoneOpen;
	upd_stats();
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
