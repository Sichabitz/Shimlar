<?php
// What is new in the game, for the players. /updates in the chat links to this page.
// To add something: a line under its day, or a new day at the top. The text is html, in plain ASCII.
// Write what players notice. Not here: security, and how a mistake in the game could be used.
$updates = array(
  "28 December 2026" => array(
    "The creature of a hunt leaves after 3 hours instead of 12, if nobody kills it.",
    "Dark Mode: plain black instead of the patterns. You find it under Settings, which has buttons now.",
    "The Zone Map shows the chance of a gem and of a shadow item in the zone, and how many stars the gems have.",
    "This page is new. Type <b>/updates</b> in the chat to open it.",
    "Fixed: the Rare Elements Facility mine gave nothing. It now gives a random gem of *** or ****.",
    "The chat allows 10 lines at once, and after that one every 2 seconds.",
    "Fixed: the number of players online was far too low just after every full hour.",
    "Fixed: with a full inventory the fight said that you got a gem, but there was no place for it.",
  ),
  "27 December 2026" => array(
    "Moderators and archwizards have (Mod), (RP Mod) or (Arch) after their name in the chat.",
    "Shadow items drop twice as often, and in more zones. The <a href='faqm.htm' target='_blank'>FAQ</a> lists the zones and the odds.",
  ),
  "26 December 2026" => array(
    "The One Ring can be found: a very rare drop.",
    "What you wear can always be taken off, whatever it requires.",
    "Clan and kingdom bonuses also count for your second weapon and second spell.",
    "Turn based players see their turns after a new fight.",
    "Fixed: several mistakes with trades, storing items in a house, and shadow drops.",
  ),
  "25 December 2026" => array(
    "Creature hunts start by themselves, about four times a day. The chat says where, and the creature leaves after 12 hours.",
    "A killed creature pays those who fought it in its zone.",
  ),
  "24 December 2026" => array(
    "Shimlar runs again!",
    "The game can be played on a phone. The welcome page lets you choose the mobile or the computer version.",
    "Fights are much faster: 1 second between two actions.",
    "No more chicken run: leaving an enemy costs no gold. The enemy you chose stays chosen until the next zone.",
    "New lines in the chat show within seconds, and you can type and send during a fight.",
    "The chat opens at level 5 instead of 25.",
    "The stats of a new level and the bank menu stay in the same order.",
    "New: a Settings page for the side of the fight buttons, and a Log out button.",
    "Examine works again for your own items.",
  ),
);
?>
<!DOCTYPE html>
<html>
<head>
<meta charset="iso-8859-1">
<title>Shimlar Updates</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body { max-width:700px; margin:0 auto; padding:8px 12px; color:#000000; background:#D7C78E url(paper1.gif); font-family:"Times New Roman",serif; }
h1 { text-align:center; color:#993366; font-size:24px; font-style:italic; }
h3 { margin:20px 0 4px; color:#993366; }
ul { margin:0; padding-left:24px; }
li { margin:4px 0; }
a { color:#3333FF; }
</style>
</head>
<body>
<h1>Shimlar Updates</h1>
<?php
foreach ($updates as $day => $lines) {
  print "<h3>$day</h3>\n<ul>\n";
  foreach ($lines as $line) print "<li>$line</li>\n";
  print "</ul>\n";
}
?>
<p><a href="help.htm">Updates of 2007 and before</a></p>
</body>
</html>
