<?php
$a1=0;
function sproc($l,$p,$k,$target){
global $REMOTEADDR,$a1;
$REMOTEADDR = $_SERVER['REMOTE_ADDR'];
if($REMOTEADDR==""){
 $REMOTEADDR=$l;
}
$l=sessionPlayer($l,$p);
if($l==0) return;
$luku1=num($k)+1;
if($luku1<1 || $luku1>4) $luku1=1;
$cinput=substr($target,0,200);
  $query="Select Id,ign,channels,banned,name as pname,surname from Players where Id=$l";
  if(($result=mysql_query($query))==TRUE && mysql_num_rows($result)==1){
    extract(mysql_fetch_array($result));
    $query="Select clan,lvl,race,align,stopRP,stopSales,banked from Stats where Id = $Id";
    $result=mysql_query($query);
    extract(mysql_fetch_array($result));
    $race=($race%100)+40;
    if(mysql_num_rows($result)==1 && $banned !=100){
      $chatresult="x";$x=0;
      if($lvl>4){
      	if (($stopRP!=0 && $luku1==2) || ($stopSales!=0 && $luku1==3)) {
    	  $chatresult="You can only read in this channel.";
        } else {
          $cinput=chatText($cinput);
          $a1=sp_check($cinput);
          if($a1==1 && $channels !=66 && tooFast($Id)){
            $chatresult="Not so fast! Please wait a few seconds.";
          }else if($a1==1 && $channels !=66){
            if($cinput[0]!='/'){
              require_once "send/nocmd.inc";  //plain chat line, no commands
            }else{
              require_once "send/cmds2.inc";  //all chat /commands
            }
          }else {
            if($a1==2)
              $chatresult="Can't Send Empty Message";
            if($a1==3)
              $chatresult="Are you trying to spam?";
            if($a1==4)
              $chatresult="Swearing is not allowed";
            if($channels==66)
              $chatresult="You are muted.";
          }
        }
      }else if($lvl<5){
        $chatresult="You need to be level 5 to chat. Read the <a href='/manual.htm' target='_blank'>Manual</a> and <a href='/faq.htm' target='_blank'>FAQ</a> if you need help.";
      }
      print "xA(\"$chatresult\");";
      $ip=$REMOTEADDR;
      $query="Update Players set lastaction='h',ax_time=now(),last_ip='$ip' where Id = $Id";
      mysql_query($query);
    }else{
      ep2(1);
    }
  }else {
    ep2(2);
  }
}
// True for who sends many lines or commands: 10 at once are fine, after that one every 2 seconds.
function tooFast($id){
  $fp=@fopen(sys_get_temp_dir()."/shimlar_chat_".md5(__DIR__)."_".(int)$id,"c+");
  if(!$fp || !flock($fp,LOCK_EX)){
    // cannot remember it: then every line takes the 2 seconds
    error_log("The chat limit cannot use its file in ".sys_get_temp_dir());
    if($fp) fclose($fp);
    sleep(2);
    return false;
  }
  $now=microtime(true);
  // when everything sent so far is paid for, at 2 seconds a line
  $paid=max($now,(float)stream_get_contents($fp));
  if($paid>$now+20) $paid=$now; // the clock was changed
  $ok=$paid<=$now+18;
  if($ok){
    rewind($fp);
    ftruncate($fp,0);
    fwrite($fp,sprintf("%.3F",$paid+2));
  }
  fclose($fp);
  return !$ok;
}
function sp_check($jono) {
  $a1=1;
  if(strlen($jono)<1)
    $a1=2;
  else if(strstr(strtolower($jono),"vittu") ||
     strstr(strtolower($jono),"fuck")  ||
     strstr(strtolower($jono),"shit")  ||
     strstr(strtolower($jono),"v*ttu") ||
     strstr(strtolower($jono),"f*ck")  ||
     strstr(strtolower($jono),"fu*k")  ||
     strstr(strtolower($jono),"sh*t")  ||
     strstr(strtolower($jono),"uttiv") ||
     strstr(strtolower($jono),"kcuf")  ||
     strstr(strtolower($jono),"tihs")  ||
     strstr(strtolower($jono),"utt*v") ||
     strstr(strtolower($jono),"kc*f")  ||
     strstr(strtolower($jono),"utt*v") ||
     strstr(strtolower($jono),"nigger") ||
     strstr(strtolower($jono),"nigga") ||
     strstr(strtolower($jono),"cunt") ||
     strstr(strtolower($jono),"t*hs")  )
    $a1=4;
  else if(strlen($jono)>50) {
    if(strstr($jono," ")==FALSE) {
    $a1=3;
    } else if(strlen($jono)>100) {
      $jono1=substr($jono,50);
      if(strstr($jono1," ")==FALSE) {
        $a1=3;
      } else if(strlen($jono)>150) {
        $jono2=substr($jono,100);
        if(strstr($jono2," ")==FALSE) {
          $a1=3;
        }
      }
    }
  }
  
  return $a1;
}

function tsub($jono,$tx){
    $newjono=substr($jono,1,min(strlen($jono),$tx));
    return strtolower($newjono);
  }
  function zsub($jono){
    $jx=strpos($jono," ");
    if($jx == 0){
      $newjono=substr($jono,1,strlen($jono));
      return strtolower($newjono);
    }else{
      $newjono=substr($jono,1,$jx);
      return strtolower($newjono);
    }
  }
?>