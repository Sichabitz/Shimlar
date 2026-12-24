<?php
// /promote Name chat, /promote Name rp and /demote Name: for archwizards.
// Making or removing an archwizard is left to the database on purpose: whoever steals one must not be able to make more.
$roles=array("chat"=>10,"rp"=>11);
$rolenames=array(10=>"chat moderator",11=>"roleplay moderator");
$words=preg_split('/ +/',trim($cinput));
$up=strtolower(array_shift($words))=="/promote";
$role=$up ? strtolower((string)array_pop($words)) : "";
$tgt=$words ? sqlRow("select Id,name,channels,banned from Players where name=?",array(implode(" ",$words))) : null;
$was=$tgt ? $tgt["channels"] : 0;
$new=$up && isset($roles[$role]) ? $roles[$role] : 0;
if($channels!=12 && $channels!=20){
  $chatresult="You do not have this power!";
}else if(!$words || ($up && !$new)){
  $chatresult=$up ? "Use /promote Name chat or /promote Name rp" : "Use /demote Name";
}else if(!$tgt){
  $chatresult="This player does not exist";
}else if($was==12 || $was==20){
  $chatresult="Archwizards can only be changed in the database";
}else if($up && $tgt["banned"]==100){
  $chatresult="$tgt[name] is banned";
}else if($up && $was!=0 && !isset($rolenames[$was])){
  $chatresult="$tgt[name] is muted or cursed: use /voice first";
}else if($up && $was==$new){
  $chatresult="$tgt[name] is a $rolenames[$new] already";
}else if(!$up && !isset($rolenames[$was])){
  $chatresult="$tgt[name] is not a moderator";
}else if(sqlRun("update Players set channels=? where Id=? and channels=?",array($new,$tgt["Id"],$was))!=1){
  $chatresult="$tgt[name] was changed by somebody else, please try again";
}else{
  $did=$up ? "made $rolenames[$new]" : "removed as $rolenames[$was]";
  sqlRun("insert into Modactions values(?,?,?,now())",array($pname,$tgt["name"],$did));
  sqlRun("insert into Messages values(?,?,?,26,now())",array($tgt["Id"],$pname,$up ? "made you a $rolenames[$new]. Please log in again." : "removed you as $rolenames[$was]. Please log in again."));
  $chatresult="$tgt[name] was $did";
}
?>
