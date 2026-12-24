// Phones: which of the two lower panels is shown, and the extra style for the panels.
// See incz/frames.inc, which has the same PHONE.
var PHONE="(max-device-width:700px), (max-device-height:500px)";
function phoneCss() {
	return "<link href='/phone.css' rel='stylesheet' type='text/css' media='"+PHONE+"'>";
}
function isPhone() {
	return window.matchMedia(PHONE).matches;
}
function showTab(tab) {
	document.body.className=tab;
	if (tab=="chat") document.getElementById("t_chat").className="";
}
function chatNews() {
	if (document.body.className=="stats") document.getElementById("t_chat").className="news";
}
