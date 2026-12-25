<?php
// Starts a creature hunt now and then. Run it every hour, or "php huntgen.php now" to start one at once.
include 'constvars.inc';

$huntChance=6; // one in so many runs starts a hunt: 6 is about four a day, if the creatures get killed

$huntNames=array("Ancient Wyrm","Bone Colossus","Void Leviathan","Plague Hydra","Crimson Behemoth","Storm Titan",
  "Dread Basilisk","Frost Giant King","Infernal Chimera","Shadow Kraken");

// znum => name, as in zonelist in httpdocs/lnames2.js. Hunts only start in these zones.
$huntZones=array(0=>"Palaor",1=>"Asbarun",2=>"Silverdale",3=>"Darkmoor",4=>"Jagan",5=>"Torogaar",6=>"Nar Hob",
  7=>"New Haven",8=>"Ankhgora",9=>"Erathia's Magic Shop",11=>"Dwarven Armory",12=>"Enchanted Forest",13=>"Bladeforge",
  14=>"Catacombs",15=>"Ta'lorn",17=>"Essence of Malice",19=>"Demon Gate",20=>"Forest of Jewels",
  21=>"Dimension of Light",22=>"Dimension of Chaos",23=>"Gem Pond",24=>"Temple of Order",25=>"Triumph Battlefields",
  27=>"Caverns of Loot",29=>"The Shadowmist",31=>"Temple of Chaos",33=>"Temple of Shadows",34=>"Lair of Temptation",
  35=>"Pelagon Playground",36=>"Pelagon Preserve",37=>"Pelagon Lair",38=>"Pelagon Cliffs",39=>"Pelagon Summit",
  42=>"Stormy Ocean Depths",43=>"Ancient Cemetary",44=>"Scorched Dunes",45=>"Fluffy Forest",46=>"Camelot",
  47=>"Dino Park");

function startHunt(){
  global $huntNames,$huntZones;
  // One at a time: hunt2.inc ends the fight of everybody who attacks a hunted creature, in any zone.
  if(sqlRow("select znum from Zones where zhunt>0 limit 1")) return "There already is a hunt.";

  // only where somebody who still plays can go, or the creature stays forever and no other hunt starts
  $row=sqlRow("select max(S.lvl) as lvl from Players P join Stats S on S.Id=P.Id where P.ax_time>now()-interval 7 day");
  $result=sqlRun("select znum from Zones where zlevel<=? and znum in (".implode(",",array_keys($huntZones)).")",
    array(max(15,(int)$row["lvl"])));
  $zones=array();
  while($zone=mysql_fetch_row($result)) $zones[]=$zone[0];
  if(!$zones) return "There is no zone for a hunt.";

  $zone=$zones[array_rand($zones)];
  $name=$huntNames[array_rand($huntNames)];
  $health=rand(2,10)*1000000;
  // a phantom or shadow item (type 11-20) of class 10, 15 or 20, with empty sockets
  $item=(rand(11,20)*100+rand(2,4)*5)*10000;

  // no "replace": it needs a unique key, which an old database may not have
  sqlRun("delete from Hunts where bzone=?",array($zone));
  if(!sqlRun("insert into Hunts (bzone,bname,health,eq) values (?,?,?,?)",array($zone,$name,$health,$item)))
    return "The hunt could not be saved.";
  sqlRun("update Zones set zhunt=1 where znum=?",array($zone));
  foreach(array("chat1","chat3","chat4") as $chat)
    inschat($chat,"Shimlar","warns: $name is attacking ".$huntZones[$zone]."!",32);
  return "$name is attacking ".$huntZones[$zone].".";
}

init_dbx();
if((isset($argv[1]) && $argv[1]=="now") || rand(1,$huntChance)==1) print startHunt()."\n";
close_dbx();
?>
