<?php
	$cdonate=strstr($cinput," ");
  $cdonate=trim($cdonate);
  
  $clandonatestring = "From $Id - $pname to Clan $clan : $cdonate";
           
  $cdonate=num(str_replace(array("-","+",".",","),"",$cdonate));

  if ($cdonate > 0) {
    if ($clan > 60) {
      // pay first, and only if the money is there: two donations at the same moment cannot spend it twice
      mysql_query("update Stats set banked=banked-$cdonate where Id = $Id and banked >= $cdonate");
      if (mysql_affected_rows()>0) {
        mysql_query("update Kingdoms set kd_gold = kd_gold + $cdonate where kd_clan = $clan");
        if (mysql_affected_rows()>0) {
          $chatresult="You added $cdonate gold to the vaults in your kingdom.  Relog to see your current bankamount.";
          inschat("chat4",$pname,"I donated $cdonate to the vaults in our kingdom.",$clan);
          $clandonatestring=$clandonatestring . " -- given: $cdonate";
        } else {
          mysql_query("update Stats set banked=banked+$cdonate where Id = $Id");
          $chatresult="Your clan has no kingdom.";
        }
      } else {
        $chatresult="Aye matey... you do not have that amount of cash in yer bank!";
      }
    } else {
      $chatresult="You are not in a clan.";
    }
  } else {
    $chatresult="This is invalid input.";
  }
	kingdomGifts($clandonatestring);
?>