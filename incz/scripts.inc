<?php
// The scripts of a page as one file, which the browser keeps: httpdocs/script.php sends it. Its address has a
// number that changes with what is in it, so nobody plays with an old one.
// Not left to .htaccess: some web servers (nginx of Plesk) send .js files themselves, not compressed, and do not read that.
function scriptFiles($page) {
  $pages = array(
    "game" => "bg1 lnames2 cookies inter8 fdelay2",
    "nobg" => "bg0 lnames2 cookies inter8 fdelay2",
    "chat" => "bg0 lnamesc interc cookies",
  );
  if (!isset($pages[$page])) return "";
  $text = "";
  $folder = dirname($_SERVER["SCRIPT_FILENAME"]); // of the website, whatever its name is
  foreach (explode(" ", $pages[$page]) as $name) $text .= file_get_contents("$folder/$name.js")."\n";
  return $text;
}
function scriptVersion($text) {
  return substr(md5($text), 0, 12);
}
function scriptTag($page) {
  return "<script src=\"script.php?g=$page&amp;v=".scriptVersion(scriptFiles($page))."\"></script>\n";
}
?>
