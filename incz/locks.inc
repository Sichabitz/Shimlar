<?php
// Every action reads the player, thinks, and writes the result. Nobody may change the same things in between,
// or gold and items can be doubled. In 2007 every action locked whole tables, so all players waited for each other.
//
// Now an action that only changes the player's own rows (and adds to the vault of a kingdom in one update) locks
// just those. All others, with two players, a house, a clan or a quest, still lock whole tables.
//
// The two kinds exclude each other: MariaDB gives nobody a whole table while a transaction uses it. It locks whole
// tables in the order of their names, so everything here and in the scheduled tasks starts with Buddy, the first
// one. Who has to wait then waits there, with nothing in hand that somebody else needs.
//
// NEVER put an action in this list that reads and then writes rows of others, or of a clan, house or quest.
define("OWN_ACTIONS", "m rf t b b2 w w2 i r a v u s e q gp n f c");

function lockGame($id,$action,$tables){
  global $game_tx;
  $game_tx=false;
  if(in_array($action,explode(" ",OWN_ACTIONS),true) && rowLocks()){
    mysql_query("start transaction");
    $game_tx=true;
    $row=mysql_fetch_array(mysql_query("Select P.qnum,S.status,S.clan from Buddy B right join Players P on B.Id=0 join Stats S on S.Id=P.Id join Inventory I on I.Id=P.Id where P.Id=".(int)$id." for update"));
    $own=(bool)$row;
    // a level can change the power of the clan
    if($own && $action=="v") $own=$row["clan"]<=1;
    // the hunted boss and other players; an enemy that can finish a quest, which ends it for all who have it
    if($own && ($action=="f"||$action=="c")) $own=$row["status"]<999 && $row["qnum"]==0;
    if($own) return;
    unlockGame();
  }
  mysql_query("Lock Tables Buddy WRITE,$tables");
}
function unlockGame(){
  global $game_tx;
  mysql_query($game_tx ? "commit" : "Unlock Tables");
  $game_tx=false;
}
// Only InnoDB can lock rows: with the MyISAM of 2007 "for update" does nothing, so there it stays whole tables.
// Asked once an hour.
function rowLocks(){
  global $shim_host,$shim_name;
  $file=sys_get_temp_dir()."/shimlar_rows_".md5(__DIR__." ".$shim_host." ".$shim_name);
  if(@filemtime($file)>time()-3600) return @file_get_contents($file)==="yes";
  $row=mysql_fetch_row(mysql_query("Select count(*) from information_schema.tables where table_schema=database() and engine='InnoDB' and lower(table_name) in ('players','stats','inventory')"));
  $yes=$row && $row[0]==3;
  @file_put_contents($file,$yes ? "yes" : "no");
  return $yes;
}
// From mysql_query(): the database gave up on a transaction. Half an action must not stay.
function gameFailed(){
  global $game_tx,$mysqli_link;
  $game_tx=false;
  mysqli_query($mysqli_link,"rollback");
  print "if(top.dsub1) top.dsub1();alert('The game was too busy, nothing was done. Please try again.');</script>";
  exit;
}
?>
