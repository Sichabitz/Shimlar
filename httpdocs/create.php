<?php
include '../incz/constvars.inc';
init_dbx();
  $randomz = rand(1,50);
  if ($randomz != 25) {
  	print "<script language=\"javascript\" src=\"upd.js\"></script>";
  } else {
  	print "<script language=\"javascript\">";
  	include 'upd.js';
  	print "</script>";
  }
  print "<script language=\"javascript\">";
$newpl=ucwords(trim(post("newpl")));
$newlogin=ucwords(trim(post("newlogin")));
$maili=trim(post("maili"));
$newpw=post("newpw");
$newpw2 = post("newpw2");
$rn2=num(post("rn2"));
$gn2=max(0,num(post("gn2")));
$statusType=num(post("statusType"))==1 ? 1 : 0;

if ((strlen($newpl)>3) && (strlen($newpl)<21) && (strlen($maili)>6) && (strlen($newlogin)>3) && (strlen($newlogin)<21)){
  if(nameAllowed($newpl) && cleanName($newlogin,true) && emailOk($maili)) {
    if ($newlogin != $newpl) {
    	$doContinue = true;
    	$newChannel=0;
    	$newLevel=0;
    	$newOrb=0;
    	$newOrbEquip=0;
    	$newGold=100; 
    	$stopSales=$statusType;
    	
    	$error = createError($_SERVER['REMOTE_ADDR']);
    	if ($error) {
    		$doContinue = false;
    		ep2($error);
    	}
    	
    	// only allow 5 not activated chars / ip
    	$query = "select * from Players where last_ip = '".$_SERVER['REMOTE_ADDR']."' and pstatus = 0";
    	$result = mysql_query($query);
    	if (($doContinue) && mysql_num_rows($result)>4) {
    		$doContinue = false;
    		ep2(90);
    	}
    	
    	// verify with reserved
    	$query="Select Name as N from Reservation where Name='$newpl'";
      $result=mysql_query($query);
      if (($doContinue) && ($result==TRUE and mysql_num_rows($result)>0 )) {
      	$query="select * from Reservation where Name = '$newpl' and Login = '$newlogin'";
      	$result=mysql_query($query);
      	if ($result==TRUE and mysql_num_rows($result)== 0 ) {
      		// the name is in the reserved table BUT the login is incorrect
      		$doContinue = false;
      		ep2(74);
      	}
      }
      
      $query="Select Login as L from Reservation where Login='$newlogin'";
      $result=mysql_query($query);
			if (($doContinue) && ($result==TRUE and mysql_num_rows($result)>0 )) {
      	$query="select * from Reservation where Name = '$newpl' and Login = '$newlogin'";
      	$result=mysql_query($query);
      	if ($result==TRUE and mysql_num_rows($result)== 0 ) {
      		// the name is in the reserved table BUT the login is incorrect
      		$doContinue = false;
      		ep2(75);
      	}
      }
    	
    	// verify with existing players
      $query="Select name as N from Players where name='$newpl'";
      $result=mysql_query($query);
      if (($doContinue) && ($result==TRUE and mysql_num_rows($result)>0 )) {
      	$doContinue = false;
      	ep2(22);
      }
      $query="Select login as L from Players where login='$newlogin'";
      $result=mysql_query($query);
      if (($doContinue)&&($result==TRUE and mysql_num_rows($result)>0)) {
      	$doContinue = false;
      	ep2(73);
      }
      
      // verify with mod names
      $query="select name as N from Players where channels in (10,11,12,20)";
      $result=mysql_query($query);
      $num=mysql_num_rows($result);
      $i=0;
      while ($i < $num) 
      {
      	if ($doContinue) 
      	{
      		$modname=mysql_result($result,$i,"N");
      		$pos = strpos($newpl, $modname);
      		if ($pos===false) 
      		{
      			$pos = strpos($newpl, str_replace(" ","",$modname));
      			if ($pos!==false) 
      			{
      				$doContinue = false;
      				ep2(89);
      			}
      		} else {
      			$doContinue = false;
      			ep2(89);
      		}
      	}
				$i++;
			}
      
      // verify with players from previous round
      // (the names are given here, as upgrade.php changed Password to password in some databases)
      $reserved=$doContinue ? sqlRow("select Password as hash, Channels as channels from Reservation where Name = ? and Login = ?",array($newpl,$newlogin)) : null;
      if ($reserved && tooManyTries(-2,$_SERVER['REMOTE_ADDR'])) {
      	$doContinue = false;
      	ep2(93);
      } else if ($reserved) {
      	// there is a player with these details in the reservation table, let's now verify the rest
      	// (not forgotten after a right one: who knows one password could go on guessing the others)
      	noteTry(-2,$_SERVER['REMOTE_ADDR']);
      	if (password_verify($newpw,$reserved["hash"])) {
      		$newChannel=(int)$reserved["channels"];
      		// for mods
      		if ($newChannel==10) 
      		{
      			$newLevel = 25;
      			$newGold = 1000;
      			$stopSales = 0;
      		}
      		// for archies
      		if ($newChannel==20) 
      		{
      			$newLevel = 100;
      			$newGold = 1000000;
      			$newOrb = 41210000;
      			$newOrbEquip = 3;
      			$stopSales = 0;
      		}
      	} else {
      		$doContinue = false;
      		ep2(74);
      	}
      }
      
      if ($doContinue){
        if($newpw==$newpw2) {
          if(($pwerror=passwordError($newpw))==0) {
            if($rn2 < 0 || $rn2 > 8) {
              $rn2=0;
            }
            $query="Select * From Races where rid=$rn2";
            $stats=mysql_query($query);
            extract(mysql_fetch_array($stats));
            $rt=$rn2+100*min($gn2,1);
            $zone=$rn2;
            
            $newpl = better_ucwords($newpl);
          
            // ignore: somebody else can have taken the name or login since we looked. Both are unique.
            $query2="Insert ignore into Players Values 
(null,'$newpl','".hashPassword($newpw)."','$maili','',1,1,$zone,$newChannel,0,0,0,0,0,0,0,$fire_bonus,$cold_bonus,$air_bonus,$arcane_bonus,$sword_bonus,$axe_bonus,$staff_bonus,$mace_bonus,$armor_bonus,1,now(),'cr',now(),1,1,1,1,'".$_SERVER['REMOTE_ADDR']."',0,0,0,'$newlogin')";
            mysql_query($query2);
            if (mysql_affected_rows()<1) {
            	if (sqlRow("select Id from Players where name = ?",array($newpl))) ep2(22);
            	else ep2(sqlRow("select Id from Players where login = ?",array($newlogin)) ? 73 : 95);
            } else {
            $userid = mysql_insert_id();
            if (setting("SHIMLAR_AUTOVALIDATE")) {
            	// no mail server: activate the character right away
            	mysql_query("update Players set pstatus=1 where Id = $userid");
            }
          
            $query4="Insert into Stats Values 
($userid,'$newpl',0,$rt,$r_str,$r_dex,$r_vit,$r_ntl,$r_wis,$r_vit,0,$newGold,0,1,$newLevel,0,0,1,0,0,now(),'',0,now(),now(),0,$stopSales,0,1080,$statusType,0)";
            mysql_query($query4);

            $query3="Insert into Inventory Values 
($userid,'$newpl',1000000,5000000,$newOrb,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,0,0,$newOrbEquip,0,0)";
            mysql_query($query3);
          
            if (!setting("SHIMLAR_AUTOVALIDATE")) {
              // clanfix.php removes characters that are not validated in 5 days
              $link=siteUrl()."/validate.php?u=$userid&t=".mailToken($userid,"validate",5*24);
              sendMail($maili,"Shimlar validation mail for character $newpl",
                "To validate your character, open this link:\r\n$link\r\n\r\nYour login name is $newlogin.");
            }

            crpage($newpl,$newlogin);
            }

          } else {
            ep2($pwerror);
          }
        } else {
          ep2(21);
        }
      }
    } else {
      ep2(70);
    }
  } else {
    ep2(3);
  }
} else {
 ep2(4);
}
print "</script>";
close_dbx();


function crpage($crname,$crlogin) {
  print "crp(\"$crname\",\"$crlogin\");\n";
}

function better_ucwords($string) {
  return ucwords($string);
}

// it ends up between quotes in a query and in a mail header
function emailOk($mail) {
  return strlen($mail) <= 60 && filter_var($mail, FILTER_VALIDATE_EMAIL) && preg_match('/^[A-Za-z0-9._%+@-]+$/D', $mail);
}

function nameAllowed($name) {
  $taken=array("SLESAI","JACK HANDY","OZZYOLE","SOULLESS KILLER","KARI","GRILAK","BLIND_ANJEL","NIGHTDEMON",
    "KRAGG THE GRIMM","THERETURNOFKITYOMAN","KOEN","K0EN","MICHEAL");
  return cleanName($name) && stripos($name,"shimlar")===false && !in_array(strtoupper($name),$taken);
}
?>
