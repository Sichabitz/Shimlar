<?php
// The panels of the game. They used to be a <frameset>, which cannot adapt to a phone.
// The names (top.invent, top.toiminta, top.chat, ...) are what all the scripts use.
// On a computer: character and action panels above, chat below, as in 2007.
// On a phone: the action panel above; below it the character or the chat, chosen with two tabs.
// PHONE must be the same in httpdocs/phone.js.
define("PHONE", "(max-device-width:700px), (max-device-height:500px)");
?>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html, body { margin:0; height:100%; overflow:hidden; background:#000000; }
iframe { position:absolute; border:0; }
#f_arvot, #f_arvot2 { width:0; height:0; left:0; top:0; visibility:hidden; }
#tabs { display:none; }
<?php if (!empty($chat_only)) { ?>
#f_chat { left:0; top:0; width:100%; height:100%; }
<?php } else { ?>
#f_invent { left:0; top:0; width:325px; height:260px; }
#f_toiminta { left:325px; top:0; width:calc(100% - 325px); height:260px; }
#f_chat { left:0; top:260px; width:100%; height:calc(100% - 260px); }
@media <?php print PHONE; ?> {
  body { display:grid; grid-template:minmax(0,3fr) 44px minmax(0,2fr) / minmax(0,1fr); }
  #f_invent, #f_toiminta, #f_chat { position:static; width:100%; height:100%; }
  #f_toiminta { grid-area:1/1; }
  #tabs { grid-area:2/1; display:flex; }
  #f_invent, #f_chat { grid-area:3/1; }
  body.chat #f_invent, body.stats #f_chat { visibility:hidden; }
  #tabs button { flex:1; border:1px solid #555555; border-bottom:0; background:#000000; color:#AAAAAA; font:16px Arial,sans-serif; }
  body.stats #t_stats, body.chat #t_chat { background:#333333; color:#FFFFFF; font-weight:bold; }
  #t_chat.news:after { content:" \2022"; color:#00FF50; }
  /* before logging in: a bit of news, and the login form */
  body.login { grid-template-rows:30% 0 minmax(0,1fr); }
  body.login #tabs, body.login #f_invent { display:none; }
}
@media (max-device-width:700px) and (orientation:landscape), (max-device-height:500px) and (orientation:landscape) {
  body { grid-template:40px minmax(0,1fr) / minmax(0,1fr) minmax(0,1fr); }
  #f_toiminta { grid-area:1/1/3/2; }
  #tabs { grid-area:1/2; }
  #f_invent, #f_chat { grid-area:2/2; }
  body.login { grid-template-rows:0 minmax(0,1fr); }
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
  print "<div id=tabs><button type=button id=t_stats onclick='showTab(\"stats\")'>Character</button>".
    "<button type=button id=t_chat onclick='showTab(\"chat\")'>Chat</button></div>\n";
}
foreach ($frames as $name => $page) print "<iframe src='$page' name='$name' id='f_$name'></iframe>\n";
?>
</BODY>
</HTML>
