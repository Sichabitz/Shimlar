<?php
require '../incz/constvars.inc';
require '../incz/batx4.inc';

if (ownReferer()) {
  init_dbx();
  // in the reply itself: a file of its own costs a phone one more trip to the server
  print "<script language=\"javascript\">";
  include 'upd8.js';
  print "</script>";
  print "<script language=\"javascript\">";
  batproc(post("l"),post("p"),post("a"),post("k"),post("m"));
  print "</script>";
  close_dbx();
} else {
  logText("battle4.php from REMOTE_ADDR = ".$_SERVER['REMOTE_ADDR']);
  print "<script language=\"javascript\" src=\"upd8.js\"></script><script language=\"javascript\">";
  ep2(59);
  print "</script>";
}
?>
