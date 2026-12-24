<?php
// The panels of the game. They used to be a <frameset>, which cannot adapt to a phone.
// The names (top.invent, top.toiminta, top.chat, ...) are what all the scripts use.
// On a computer: character and action panels above, chat below, as in 2007.
// On a phone: one page to scroll, like the app of the newer Shimlar: character, actions, chat.
// phone.js makes each panel as high as what is in it.
// PHONE must be the same in httpdocs/phone.js.
define("PHONE", "(max-device-width:700px), (max-device-height:500px)");
?>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html, body { margin:0; height:100%; overflow:hidden; background:#000000; }
iframe { position:absolute; border:0; }
#f_arvot, #f_arvot2 { width:0; height:0; left:0; top:0; visibility:hidden; }
<?php if (!empty($chat_only)) { ?>
#f_chat { left:0; top:0; width:100%; height:100%; }
<?php } else { ?>
#f_invent { left:0; top:0; width:325px; height:260px; }
#f_toiminta { left:325px; top:0; width:calc(100% - 325px); height:260px; }
#f_chat { left:0; top:260px; width:100%; height:calc(100% - 260px); }
@media <?php print PHONE; ?> {
  html, body { height:auto; overflow:visible; }
  body { display:flex; flex-direction:column; min-height:100vh; }
  #f_invent, #f_toiminta, #f_chat { position:static; width:100%; height:auto; }
  #f_chat { flex:1 0 auto; }
  /* before logging in: the login form, then the news */
  body.login #f_invent { display:none; }
  body.login #f_toiminta { order:2; }
  body.message #f_toiminta { order:0; }
}
@media (max-device-width:700px) and (orientation:landscape), (max-device-height:500px) and (orientation:landscape) {
  body.playing { display:grid; grid-template:auto 1fr / 2fr 3fr; }
  body.playing #f_invent { grid-area:1/1/3/2; min-height:100%; }
  body.playing #f_toiminta { grid-area:1/2; }
  body.playing #f_chat { grid-area:2/2; }
}
<?php } ?>
</style>
</HEAD>
<BODY class="login">
<?php
$frames = array("arvot" => "empty.htm", "arvot2" => "empty.htm");
if (!empty($chat_only)) {
  $frames["chat"] = "logonc.htm";
} else {
  $frames = array("invent" => "welcome.htm", "toiminta" => "help.htm") + $frames + array("chat" => "logon.htm");
}
foreach ($frames as $name => $page) print "<iframe src='$page' name='$name' id='f_$name'></iframe>\n";
?>
</BODY>
</HTML>
