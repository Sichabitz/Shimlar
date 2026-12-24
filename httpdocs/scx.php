<?php
require '../incz/constvars.inc';
require '../incz/sendx.inc';

if (ownReferer()) {
  init_dbx();
  $randomz = rand(1,50);
  if ($randomz != 25) {
  	print "<script language=\"javascript\" src=\"upd8.js\"></script>";
  } else {
  	print "<script language=\"javascript\">";
  	include 'upd8.js';
  	print "</script>";
  }
  print "<script language=\"javascript\">";
  sproc(post("l"),post("p"),post("k"),post("target"));
  print "Z();";
  print "</script>";
  close_dbx();
} else {
  logText("scx.php from REMOTE_ADDR = ".$_SERVER['REMOTE_ADDR']);
  print "<script language=\"javascript\" src=\"upd8.js\"></script><script language=\"javascript\">";
  ep2(59);
  print "</script>";
}
?>
