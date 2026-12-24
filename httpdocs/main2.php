<?php
require '../incz/constvars.inc';
require '../incz/mainx2.inc';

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
  mainproc(post("l"),post("p"),post("a"),post("k"),post("m"),post("n"));
  print "</script>";
  close_dbx();
} else {
  logText("main2.php from REMOTE_ADDR = ".$_SERVER['REMOTE_ADDR']);
  print "<script language=\"javascript\" src=\"upd8.js\"></script><script language=\"javascript\">";
  ep2(59);
  print "</script>";
}
?>
