<?php
      $gold=$gold+100000;
      $query="Select Players.Id from Players,Stats where Players.Id=Stats.Id and Players.loc_zone=$loc_zone and Stats.status=999";
      $result=mysql_query($query);
      $c2=mysql_num_rows($result);
      for($i=0;$i<$c2;++$i){
  			$row=mysql_fetch_row($result);
  			$bks=$row[0];
  			$query="Insert into Messages values($bks,'$tgt_bname',100000,21,now())";
  			mysql_query($query);
      }
      // until 2026 this paid, and stopped, those who fought another creature in another zone too
      $query="Update Stats,Players set Stats.banked=Stats.banked+100000,Stats.status=0,Stats.e_health=0 where Players.Id=Stats.Id and Players.loc_zone=$loc_zone and Stats.status=999";
      mysql_query($query);
      $huntOver=1; // see batx4.inc
      $query="Update Zones set zhunt=0 where znum=$loc_zone";
      mysql_query($query);$x=0;
      // nobody fights a hunted creature where there is none
      mysql_query("Update Stats,Players,Zones set Stats.status=0,Stats.e_health=0 where Players.Id=Stats.Id and Zones.znum=Players.loc_zone and Zones.zhunt=0 and Stats.status=999");
      for($i=0;$i<30;++$i){
  			if($x==0 && $invlist[$i]==0){
    			$x=$i+1;
  			}
      }
      if($x==0){
  			ep2(24);
      }else{
  			$invlist[$x-1]=$tgt_eq;
  			$sqlix="i$x";
  			sqlI($sqlix,$tgt_eq,$Id);
  			$special1=3;
  			$query="Insert into Messages values($Id,'$tgt_bname',$tgt_eq,22,now())";
  			mysql_query($query);
      }
      inschat("chat1",$pname,"$tgt_bname",28);
?>