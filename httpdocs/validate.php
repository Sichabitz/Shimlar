<?php
include '../incz/constvars.inc';
init_dbx();

$userid=num(get("u"));
$token=get("t");
$output="This link is not valid (any more).";

if (mailTokenOk($userid,"validate",$token)) {
  $player=sqlRow("select name from Players where Id = ? and pstatus = 0 and banned != 100",array($userid));
  if ($player) {
    sqlRun("update Players set lastaction='va',ax_time=now(),pstatus=1 where Id = ?",array($userid));
    sqlRun("delete from MailTokens where Id = ? and kind = 'validate'",array($userid));
    $output="Your character $player[name] was validated.  You can now log in with your login name and the password you have chosen.<br>Click <a href='/' target='_self'>here</a> to go to the game.";
  }
}
close_dbx();

print "<html><head><title>Character validation</title><meta name='viewport' content='width=device-width, initial-scale=1'></head>";
print "<body><center>$output</center></body></html>";
?>
