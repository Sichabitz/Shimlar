<?php
// 1. recover.htm posts a login name (pl) or character name (cn): we mail a link
// 2. the link (u, t) shows a form for a new password
// 3. that form posts back here
include '../incz/constvars.inc';
init_dbx();

function page($body) {
  print "<html><head><title>Shimlar password recovery</title><meta name='viewport' content='width=device-width, initial-scale=1'></head>";
  print "<body bgcolor='#000000' text='#DDDDDD' link='#FFFF00' vlink='#FFFF00'><center>$body</center></body></html>";
}
$userid=num(post("u")!="" ? post("u") : get("u"));
$token=preg_replace('/[^0-9a-f]/',"",post("t")!="" ? post("t") : get("t"));
$ip=$_SERVER["REMOTE_ADDR"];

if ($token!="") {
  $new=post("newpw");
  if (!mailTokenOk($userid,"recover",$token)) {
    page("This link is not valid (any more). <a href='recover.htm'>Ask for a new one</a>.");
  } else if ($new!="" && $new==post("newpw2") && passwordError($new)==0) {
    setPassword($userid,$new);
    // whoever has this link owns the address, so it also helps if the validation mail got lost
    sqlRun("update Players set lastaction='va',pstatus=1 where Id = ? and pstatus = 0",array($userid));
    page("Your password was changed. <a href='/game.php'>Log in</a>");
  } else {
    page(($new!="" ? "The passwords must be the same and have ".PW_MIN." to ".PW_MAX." symbols.<br><br>" : "").
      "<form action='recover.php' method='POST'><input type='hidden' name='u' value='$userid'>".
      "<input type='hidden' name='t' value='$token'>New password: <input type='password' name='newpw' maxlength='".PW_MAX."'><br><br>".
      "Again: <input type='password' name='newpw2' maxlength='".PW_MAX."'><br><br><input type='submit' value='Change password'></form>");
  }
} else {
  $byname=strlen(post("pl"))<=3;
  $given=$byname ? post("cn") : post("pl");
  if (strlen($given)<=3) {
    page("Please fill in a login name or a character name (4-20 symbols).");
  } else if (tooManyTries(-1,$ip)) {
    page("Too many requests. Please try again in ".TRY_MINUTES." minutes.");
  } else {
    noteTry(-1,$ip);
    $player=sqlRow("select Id, name, email, login from Players where ".($byname ? "name" : "login")." = ?",array($given));
    if ($player) {
      sendMail($player["email"],"Shimlar recovery: $player[name]",
        "Your login name is: $player[login]\r\n\r\nTo choose a new password, open this link within 2 hours:\r\n".
        siteUrl()."/recover.php?u=$player[Id]&t=".mailToken($player["Id"],"recover",2)."\r\n\r\n".
        "If you did not ask for this, you can ignore it.");
    }
    // the same answer in all cases, so this page does not tell who exists
    page("If this character exists, its owner receives a mail with a link to choose a new password.<br>".
      "(Only if this server is set up to send mail. Otherwise, ask whoever runs it.)");
  }
}
close_dbx();
?>
