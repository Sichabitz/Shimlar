<?php
// The button Log out (phone.js): the token of this page is of no use to anybody after this.
include '../incz/constvars.inc';
init_dbx();
endSession(post("l"),post("p"));
close_dbx();
?>
