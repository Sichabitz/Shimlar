<?php

$btlstr="";$damage=0;

// The least time between two fight actions of one player: SHIMLAR_FIGHT_WAIT seconds, 1 without it.
// Who clicks slower gets the answer at once. False when a player has too many clicks waiting.
// Until 2026 every action waited 2.5 seconds, but many at the same time all went through.
function fightTurn($id){
	$wait=setting("SHIMLAR_FIGHT_WAIT");
	$wait=is_numeric($wait) ? min(10,max(0,(float)$wait)) : 1;
	$fp=@fopen(sys_get_temp_dir()."/shimlar_fight_".md5(__DIR__)."_".(int)$id,"c+");
	if(!$fp || !flock($fp,LOCK_EX)){
		usleep((int)($wait*1000000));
		return true;
	}
	$now=microtime(true);
	$turn=max($now,(float)stream_get_contents($fp));
	if($turn>$now+3+$wait) $turn=$now; // the clock was changed
	$ok=$turn<=$now+3;
	if($ok){
		rewind($fp);
		ftruncate($fp,0);
		fwrite($fp,sprintf("%.3F",$turn+$wait));
	}
	fclose($fp);
	if($ok) usleep((int)(($turn-$now)*1000000));
	return $ok;
}

function batproc($l,$p,$a,$k,$m){
global $REMOTEADDR,$btlstr,$damage,$lastmon,$lvl,$spec_ma;
$REMOTEADDR = $_SERVER['REMOTE_ADDR'];
$l=sessionPlayer($l,$p);
if($l==0) return;
$k=num($k);
if(!fightTurn($l)){
	ep2(25);
	return;
}
if(in_array($a,array("n","d","f","c")) && tarkista($m) && $k>=0){
		$fmt=1;$kd_tax=0;$action=$a;
		$tables="Players WRITE,Stats WRITE,Inventory WRITE,Zones WRITE,Messages WRITE,Quests WRITE,Races WRITE,Hunts WRITE,chat1 WRITE,chat4 WRITE,Clans WRITE,Kingdoms WRITE,Modactions WRITE,PKTag READ, PKLog WRITE";
		lockGame($l,$action,$tables);
		$query="Select Id,loc_zone,loc_x,loc_y,lastaction,banned,name as pname from Players where Id = $l";
		if(($result=mysql_query($query))==TRUE && mysql_num_rows($result)==1){
			extract(mysql_fetch_array($result));
			if($banned !=100){
				$bdelay=0;$aika=100;$lastfight=0;$x=0;$y=0;$special1=0;$drop_bonus=0;
				
				$query="Select freelvl,lvl,exp,fmt,status,turns,tstatus,health,e_health,gold,align from Stats where Id=$Id";
				$result=mysql_query($query);extract(mysql_fetch_array($result));
				$lastmon=$status;

/*				
				if($lastmon==1000 && ($action=="f"||$action=="c")){
					$query="Select(now()-fight_time) as aika, (UNIX_TIMESTAMP( ) - UNIX_TIMESTAMP( pk_time ))  as pkd from Stats where Id=$Id";
					$result=mysql_query($query);
					extract(mysql_fetch_array($result));
				}else{
					$query="Select(now()-fight_time) as aika from Stats where Id=$Id";
					$result=mysql_query($query);
					extract(mysql_fetch_array($result));
				}
*/
				if($lastmon==1000 && ($action=="f"||$action=="c")){
					$query="Select (UNIX_TIMESTAMP( ) - UNIX_TIMESTAMP( pk_time ))  as pkd from Stats where Id=$Id";
					$result=mysql_query($query);
					extract(mysql_fetch_array($result));
				}
				
				// set by the files below when there was a fight: saved once, at the end
				$seen="";
				switch($action)
				{
					case "n":
						include "battle/newf.inc";
						break;
					case "d":
						include "battle/newd.inc";
						break;
					case "f":
					case "c":
						include "battle/fightcast.inc";
						break;
				}
				
				$btlstr.=".";
				$ip=$REMOTEADDR;
				
				// who killed the hunted creature is not fighting it any more, or the next one would pay them too
				$query="Update Stats set status=".(isset($huntOver) ? 0 : $lastmon)." where Id=$Id";
				mysql_query($query);
				
				$query="Update Players set lastaction='$action',wrong_pw=0,last_ip='$ip'$seen where Id=$Id";
				mysql_query($query);
				
				unlockGame();
				
				if($action=="n")
					print "x10($turns);";
				
				print "x1($exp,$gold,$health,$align);";
					
				if($action=="f"|| $action=="c")
				{					
					if($special1==3)
					{
						$imsg="";
						for($i=0;$i<30;++$i)
						{
							$ix=$invlist[$i];
							$imsg.="$ix,";
						}
						$imsg.="0";
						print "x3(\"$imsg\");";
					}
				}
				
				if($lastmon<1000){
					$opponent=0;
				}
				
				$oppname=getName($opponent);
				
				// print "x2($lastmon,$lastfight,$bdelay,\"$oppname\",\"$btlstr\");";
				print "x2($lastmon,$lastfight,\"$oppname\",\"$btlstr\");";
				print "xX(\"$action\",0);";
			
			}else{
				ep2(1);
			}
		}else{
			ep2(2);
		}
}else{
	ep2(3);
}
}
?>
