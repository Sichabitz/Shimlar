<?php
require '../incz/constvars.inc';
require '../incz/chatx.inc';

if (ownReferer()) {
  init_dbx();
  $randomz = rand(1,50);
  if ($randomz != 25) {
  	print "<script language=\"javascript\" src=\"upd5.js\"></script>";
  } else {
  	print "<script language=\"javascript\">";
  	include 'upd5.js';
  	print "</script>";
  }
  print "<script language=\"javascript\">";
  chatproc(post("l"),post("p"));
  print "</script>";
  close_dbx();
} else {
  logText("cx.php from REMOTE_ADDR = ".$_SERVER['REMOTE_ADDR']);
  print "<script language=\"javascript\" src=\"upd5.js\"></script><script language=\"javascript\">";
  ep2(59);
  print "</script>";
}
?>
