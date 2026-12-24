<?php
// The game was written for the mysql_* functions that PHP 7 removed.
// These are the ones it uses, on top of mysqli.
// A failed query behaves like an empty result; the error goes to the web log.
if (!defined("MYSQL_ASSOC")) {
  define("MYSQL_ASSOC", MYSQLI_ASSOC);
  define("MYSQL_BOTH", MYSQLI_BOTH);
}
mysqli_report(MYSQLI_REPORT_OFF);

function mysql_connect($host, $user, $pass) {
  global $mysqli_link;
  // Plesk and others show the address as host:port
  $port = null;
  if (preg_match('/^([^:]+):(\d+)$/', $host, $m)) {
    $host = $m[1];
    $port = (int)$m[2];
  }
  $mysqli_link = @mysqli_connect($host, $user, $pass, null, $port);
  if ($mysqli_link) {
    mysqli_set_charset($mysqli_link, "latin1");
    mysqli_query($mysqli_link, "set session sql_mode=''"); // the queries predate strict mode
  }
  return $mysqli_link;
}
function mysql_select_db($name, $link = null) {
  global $mysqli_link;
  return mysqli_select_db($mysqli_link, $name);
}
function mysql_close($link = null) {
  global $mysqli_link;
  return mysqli_close($mysqli_link);
}
function mysql_error() {
  global $mysqli_link;
  return $mysqli_link ? mysqli_error($mysqli_link) : mysqli_connect_error();
}
function mysql_query($query) {
  global $mysqli_link, $game_tx;
  $result = mysqli_query($mysqli_link, $query);
  if ($result === false) {
    $gone = in_array(mysqli_errno($mysqli_link), array(1205, 1213, 2006, 2013)); // waited too long, deadlock, connection lost
    $at = debug_backtrace(DEBUG_BACKTRACE_IGNORE_ARGS, 1)[0];
    error_log("SQL error in ".basename($at["file"]).":".$at["line"].": ".mysqli_error($mysqli_link));
    if (!empty($game_tx) && $gone) gameFailed();
  }
  return $result;
}
// For everything new: the values never become part of the SQL text.
function sqlRun($query, $values = array()) {
  global $mysqli_link;
  $st = mysqli_prepare($mysqli_link, $query);
  if (!$st || !mysqli_stmt_execute($st, $values)) {
    error_log("SQL error: ".mysqli_error($mysqli_link));
    return false;
  }
  $result = mysqli_stmt_get_result($st);
  return $result ? $result : mysqli_stmt_affected_rows($st);
}
// first row of sqlRun(), or null
function sqlRow($query, $values = array()) {
  $result = sqlRun($query, $values);
  return $result instanceof mysqli_result ? mysqli_fetch_assoc($result) : null;
}
function mysql_num_rows($result) {
  return $result instanceof mysqli_result ? mysqli_num_rows($result) : 0;
}
// "no more rows" is an empty array, so it is still false in a while() and safe to extract()
function mysql_fetch_array($result, $type = MYSQLI_BOTH) {
  $row = $result instanceof mysqli_result ? mysqli_fetch_array($result, $type) : null;
  return $row ? $row : array();
}
function mysql_fetch_row($result) {
  return mysql_fetch_array($result, MYSQLI_NUM);
}
function mysql_result($result, $row, $field) {
  if (!($result instanceof mysqli_result) || !mysqli_data_seek($result, $row)) return false;
  $values = mysqli_fetch_array($result, MYSQLI_BOTH);
  return $values[$field];
}
function mysql_affected_rows() {
  global $mysqli_link;
  return mysqli_affected_rows($mysqli_link);
}
function mysql_insert_id() {
  global $mysqli_link;
  return mysqli_insert_id($mysqli_link);
}
function mysql_real_escape_string($text) {
  global $mysqli_link;
  return mysqli_real_escape_string($mysqli_link, $text);
}
?>
