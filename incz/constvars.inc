<?php

require_once __DIR__."/mysql.inc";
require_once __DIR__."/auth.inc";
require_once __DIR__."/locks.inc";

// docker/php.ini, for servers where that file is not used
ini_set("default_charset","windows-1252");
ini_set("display_errors","0");
error_reporting(E_ALL & ~E_NOTICE & ~E_DEPRECATED & ~E_WARNING);

$shim_host=setting("SHIMLAR_DB_HOST") ? setting("SHIMLAR_DB_HOST") : "localhost";
$shim_user=setting("SHIMLAR_DB_USER");
$shim_pass=setting("SHIMLAR_DB_PASS");
$shim_name=setting("SHIMLAR_DB_NAME");

// from the environment (Docker), or else from config.local.php (see config.example.php)
function setting($name){
  static $file=null;
  if($file===null) $file=is_file(__DIR__."/config.local.php") ? include __DIR__."/config.local.php" : array();
  $value=getenv($name);
  if($value!==false) return $value;
  return isset($file[$name]) ? $file[$name] : "";
}

function init_dbx(){
  global $dbx,$shim_host,$shim_user,$shim_pass,$shim_name;
  // no default on purpose: never guess which database to change
  if ($shim_name=="") {
  	error_log('SHIMLAR_DB_NAME is not set');
  	die('The database is not available. Please try again in a minute.');
  }
  $dbx=mysql_connect($shim_host,$shim_user,$shim_pass);
  if (!$dbx) {
  	error_log('Could not connect: ' . mysql_error());
  	die('The database is not available. Please try again in a minute.');
  }
  $db_selected = mysql_select_db ($shim_name,$dbx);
	if (!$db_selected) {
   	error_log('Can not use db : ' . mysql_error());
   	die('The database is not available. Please try again in a minute.');
	}
}
function close_dbx(){
  global $dbx,$shim_user,$shim_pass;
  mysql_close($dbx);
}
// was this request sent from one of our own pages? (whatever the host name is)
function ownReferer(){
  $ref=isset($_SERVER["HTTP_REFERER"]) ? $_SERVER["HTTP_REFERER"] : "";
  return (bool)preg_match("#^https?://".preg_quote($_SERVER["HTTP_HOST"],"#")."/#i",$ref);
}
function ep2($errnum){
  print "eX($errnum);\n";
}
function ityper($xcode){
  $x_type=($xcode-($xcode%1000000))/1000000;
  return $x_type;
}
function inumer($xcode){
  $x_num=(($xcode%1000000)-($xcode%10000))/10000;
  return $x_num;
}
function inumdrop($xcode) {
	$xcode=$xcode-($xcode%5);
	return $xcode;
}
function firstGem($xcode) {
	$xcode=$xcode%100;
	return $xcode;
}
function secondGem($xcode) {
	$xcode=(($xcode%10000)-firstGem($xcode))/100;
	return $xcode;
}
// a random shadow class (0, 5, 10...) up to the class you wear
function inumdropRandom($xcode) {
	return rand(0,intdiv((int)$xcode,5))*5;
}
function tarkista($jono){
  $jono=(string)$jono;
  if(strlen($jono)==0)
    return 1;
  if(strlen($jono)>100)
    return 0;
  if(strstr($jono,"\""))
    return 0;
  if(strstr($jono,"'"))
    return 0;
  if(strstr($jono,"\\"))
    return 0;
  if(strstr($jono,"<"))
    return 0;
  if(strstr($jono,">"))
    return 0;
  if(strstr($jono,"&"))
    return 0;
  for($i=0;$i<strlen($jono);$i++){
    $xc=ord($jono[$i]);
    if($jono[$i]!=" " && ($xc<39||$xc>122)){
      return 0;
    }
  }
return 1;
}
function inschat($xchat,$xname,$xtxt,$xtype){
  $query="insert into $xchat (msgname,msgtxt,msgtype) values(\"$xname\",\"$xtxt\",\"$xtype\")";
  mysql_query($query);
}
function sqlP($sqlvar,$sqlvalue,$sqlid){
  $query="update Players set $sqlvar='$sqlvalue' where Id = $sqlid";
  mysql_query($query);
}
function sqlS($sqlvar,$sqlvalue,$sqlid){
  $query="update Stats set $sqlvar='$sqlvalue' where Id = $sqlid";
  mysql_query($query);
}
function sqlI($sqlvar,$sqlvalue,$sqlid){
  $query="update Inventory set $sqlvar='$sqlvalue' where Id = $sqlid";
  mysql_query($query);
}
function sqlH($sqlvar,$sqlvalue,$sqlloc){
  $query="update Housing set $sqlvar='$sqlvalue' where h_loc=$sqlloc";
  mysql_query($query);
}
function sqlC($sqlvar,$sqlvalue,$sqlclan){
  $query="update Clans set $sqlvar='$sqlvalue' where cid=$sqlclan";
  mysql_query($query);
}
function sqlK($sqlvar,$sqlvalue,$sqlloc){
  $query="update Kingdoms set $sqlvar='$sqlvalue' where kd_loc=$sqlloc";
  mysql_query($query);
}
function clanp($clvl){
  $cp = 0; 
  switch (true) {
  case ($clvl<100):
    $cp = 0;
    break;
  case ($clvl<300):
    $cp = 1;
    break;
  case ($clvl<500):
    $cp = 2;
    break;
  case ($clvl<700):
    $cp = 4;
    break;
  case ($clvl<900):
    $cp = 8;
    break;
  case ($clvl<1100):
    $cp = 15;
    break;
  case ($clvl<1300):
    $cp = 25;
    break;
  case ($clvl<1500):
    $cp = 35;
    break;
  case ($clvl<1750):
    $cp = 45;
    break;
  case ($clvl<2000):
    $cp = 55;
    break;
  case ($clvl<2250):
    $cp = 65;
    break;
  case ($clvl<2500):
    $cp = 75;
    break;
  default :
    $cp = 100;
    break;
  }
  return $cp;
}

function accn($sqlid){
  $query="Select accx from Inventory where Id = $sqlid";
  $result=mysql_query($query); $row=mysql_fetch_row($result); $accx=$row[0];
  if($accx>0){
    $query="Select i$accx from Inventory where Id = $sqlid";
    $result=mysql_query($query); $row=mysql_fetch_row($result); $accs=$row[0];
    return $accs;
  }else{
    return 0;
  }
}

function getPartialIp($ip) 
{
	return substr($ip,0,strrpos($ip,".")+1)."%";
}

function getName($byid){
  if ($byid == 0){
  	$playername = "";
  } else {
  	$query="select name from Players where Id = $byid";
 	$result=mysql_query($query);
 	if (mysql_num_rows($result)==1) {
 		$row=mysql_fetch_row($result);
 		$playername=$row[0];
 	} else {
 		$playername="";
 	} 	
 }
 return $playername;
}

// The file with when a player may do something again, open and locked. False when that does not work, also when
// there is a link in its place: the folder is for everybody on the server, and the game must not write elsewhere.
function paceFile($kind,$id){
	$name=sys_get_temp_dir()."/shimlar_".$kind."_".md5(__DIR__)."_".(int)$id;
	$fp=is_link($name) ? false : @fopen($name,"c+");
	if($fp && flock($fp,LOCK_EX)) return $fp;
	if($fp) fclose($fp);
	error_log("The game cannot use its file $name");
	return false;
}

// Online is who did something in the last 2 minutes. Never subtract two times: as numbers, 15:00:05 minus 14:59:05 is 4100.
function playersOnline(){
	return (int)sqlRow("select count(*) as n from Players where ax_time>now()-interval 2 minute")["n"];
}

function getPKTag($byid){
	$pktag="";
	$query="select pktag from PKTag where Id = $byid";
  $result=mysql_query($query);
  if(mysql_num_rows($result)==1){
  	$row=mysql_fetch_row($result);
  	$pktag = $row[0];
  }
  return $pktag;
}

function getIdByLogin($bylogin){
  if (trim($bylogin) == ""){
  	$playerid = -1;
  } else {
  	$row=sqlRow("select Id from Players where login = ?",array($bylogin));
  	$playerid=$row ? $row["Id"] : -1;
 }
 return $playerid;
}

function logText($logtext) {
  writeLogFile($logtext,"logdata.txt");
}

function debugText($logtext) {
  writeLogFile($logtext,"debugdata.txt");
}

function kingdomGifts($logtext) {
	writeLogFile($logtext,"kingdomgifts.txt");
}

function writeLogFile($logtext, $filename) {
   $logtext=preg_replace('/[\r\n]+/'," ",$logtext);
   $fp = @fopen("/var/www/shimlar.com/logs/".$filename,"a");
   // $fp = false;
   if ($fp)
   {
      flock($fp,2);
      $nl = "\r\n";
      $tab = "    ";
      fputs ($fp, date("d.m.y H:i:s"));
      fputs ($fp, $tab);
      fputs ($fp, $logtext);
      fputs ($fp, $nl);
      flock($fp,3);
      fclose($fp);
   }
}

// Letters, digits, spaces and _ @ only, and no swearing. $dot also allows a full stop.
// (cr_tarkista, which looked for forbidden characters, needed PHP 5 to work)
function cleanName($jono,$dot=false){
  if(!preg_match($dot ? '/^[ .0-9@A-Z_a-z]*$/D' : '/^[ 0-9@A-Z_a-z]*$/D',$jono))
    return false;
  return !preg_match('/fuck|shit|bitch|vittu|  /i',$jono);
}
function is_url($url) { 
    return (bool)preg_match('#^https?://[a-z0-9-]+(\.[a-z0-9-]+)+(:[0-9]+)?(/[a-z0-9/._~%?=+,;:@!*-]*)?$#iD', $url);
}



?>
