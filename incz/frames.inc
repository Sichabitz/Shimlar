<?php
// The panels of the game. They used to be a <frameset>, which cannot adapt to a phone.
// The names (top.invent, top.toiminta, top.chat, ...) are what all the scripts use.
// On a computer: character and action panels above, chat below, as in 2007.
// On a phone: one page to scroll, like the app of the newer Shimlar: character, actions, chat.
// phone.js decides which (class "mobile"), and makes each panel as high as what is in it.
?>
<style>
html, body { margin:0; height:100%; overflow:hidden; background:#000000; }
iframe { position:absolute; border:0; }
#f_arvot, #f_arvot2, #f_arvot3 { width:0; height:0; left:0; top:0; visibility:hidden; }
<?php if (!empty($chat_only)) { ?>
#f_chat { left:0; top:0; width:100%; height:100%; }
<?php } else { ?>
#f_invent { left:0; top:0; width:325px; height:260px; }
#f_toiminta { left:325px; top:0; width:calc(100% - 325px); height:260px; }
#f_chat { left:0; top:260px; width:100%; height:calc(100% - 260px); }
html.mobile, .mobile body { height:auto; overflow:visible; }
.mobile body { display:flex; flex-direction:column; min-height:100vh; max-width:700px; margin:0 auto; }
.mobile #f_invent, .mobile #f_toiminta, .mobile #f_chat { position:static; width:100%; height:auto; }
.mobile #f_chat { flex:1 0 auto; }
/* before logging in: the login form, then the news */
.mobile body.login #f_invent { display:none; }
.mobile body.login #f_toiminta { order:2; }
.mobile body.message #f_toiminta { order:0; }
@media (max-device-width:700px) and (orientation:landscape), (max-device-height:500px) and (orientation:landscape) {
  .mobile body.playing { display:grid; max-width:none; grid-template:auto 1fr / 2fr 3fr; }
  .mobile body.playing #f_invent { grid-area:1/1/3/2; min-height:100%; }
  .mobile body.playing #f_toiminta { grid-area:1/2; }
  .mobile body.playing #f_chat { grid-area:2/2; }
}
<?php } ?>
</style>
</HEAD>
<BODY class="login">
<?php
$frames = array("arvot" => "empty.htm", "arvot2" => "empty.htm", "arvot3" => "empty.htm");
if (!empty($chat_only)) {
  $frames["chat"] = "logonc.htm";
} else {
  $frames = array("invent" => "welcome.htm", "toiminta" => "help.htm") + $frames + array("chat" => "logon.htm");
}
foreach ($frames as $name => $page) print "<iframe src='$page' name='$name' id='f_$name'></iframe>\n";
?>
</BODY>
</HTML>
