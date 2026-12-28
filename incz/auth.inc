<?php
// Passwords, sessions, emailed links and everything that reads browser input.

define("PW_MIN", 8);
define("PW_MAX", 64);              // password_hash() ignores everything after 72 bytes
define("SESSION_HOURS", 12);       // without any activity
define("TRY_LIMIT", 10);           // wrong passwords for one character from one address...
define("TRY_LIMIT_IP", 100);       // ...and for all characters together...
define("TRY_MINUTES", 15);         // ...before that address has to wait this long
define("NEW_LIMIT", 20);           // new characters from one address in 24 hours

// ---- input ----

// A form field as text. l[]=x style arrays and missing fields become "".
function post($name) {
  return isset($_POST[$name]) && is_string($_POST[$name]) ? $_POST[$name] : "";
}
function get($name) {
  return isset($_GET[$name]) && is_string($_GET[$name]) ? $_GET[$name] : "";
}
// Whole number or 0: use for everything that ends up unquoted in a query.
function num($value) {
  $value = trim((string)$value);
  return preg_match('/^-?[0-9]{1,15}$/D', $value) ? (int)$value : 0;
}
// The ignore lists, which the browser sends back to us.
function cookieText($name) {
  $value = isset($_COOKIE[$name]) && is_string($_COOKIE[$name]) ? $_COOKIE[$name] : "";
  return preg_replace('/[^A-Za-z0-9 _.,"-]/', "", substr($value, 0, 2000));
}
// Chat text. Afterwards it has no character that means anything inside a
// quoted SQL string, a quoted javascript string or HTML, so it stays safe when it is cut
// short or turned around (cursed players). Quotes become curly ones (windows-1252).
function chatText($text) {
  // browsers send what windows-1252 does not have, such as emoji, as &#128512;
  $text = preg_replace('/&#[0-9]{1,7};/', "?", $text);
  $text = strtr($text, array(
    "&" => "+", "\\" => "", "'" => "\x92", "\"" => "\x94", "`" => "\x92",
    "<" => "(", ">" => ")", "[" => "(", "]" => ")"));
  return trim(preg_replace('/[^\x20-\x7E\x80-\xFF]/', "", $text));
}

// ---- passwords ----

function hashPassword($password) {
  return password_hash($password, PASSWORD_DEFAULT);
}
function passwordOk($id, $password) {
  $row = sqlRow("select password from Players where Id = ?", array($id));
  // compare with something in any case, so the answer takes equally long
  $hash = $row ? $row["password"] : '$2y$12$qOIX4ThnUnP0MkzBJpK.iOeEE.wWOQtaSIZgUkGuLUcVn.pIyBgSm';
  if (!password_verify($password, $hash) || !$row) return false;
  if (password_needs_rehash($hash, PASSWORD_DEFAULT)) {
    sqlRun("update Players set password = ? where Id = ?", array(hashPassword($password), $id));
  }
  return true;
}
// 0 if a new password is acceptable, else the number of the error message
function passwordError($password) {
  if (strlen($password) < PW_MIN) return 5;
  if (strlen($password) > PW_MAX) return 6;
  return 0;
}
function setPassword($id, $password) {
  sqlRun("update Players set password = ? where Id = ?", array(hashPassword($password), $id));
  sqlRun("delete from Sessions where Id = ?", array($id));
  sqlRun("delete from MailTokens where Id = ? and kind = 'recover'", array($id));
}
function tooManyTries($id, $ip) {
  sqlRun("delete from LoginFail where failed < ?", array(time() - TRY_MINUTES * 60));
  $row = sqlRow("select count(*) as total, coalesce(sum(Id = ?), 0) as own from LoginFail where ip = ?",
    array($id, $ip));
  return $row["own"] >= TRY_LIMIT || $row["total"] >= TRY_LIMIT_IP;
}
// noted before the password is checked, so many tries at the same moment do not slip through
function noteTry($id, $ip) {
  sqlRun("insert into LoginFail (Id, ip, failed) values (?, ?, ?)", array($id, $ip, time()));
}
function forgetTries($id, $ip) {
  sqlRun("delete from LoginFail where Id = ? and ip = ?", array($id, $ip));
}

// ---- sessions ----
// The browser gets a random token at login and sends that, not the password, with every request.
// It is a form field and not a cookie, so other sites cannot make a player's browser use it.

function startSession($id) {
  $token = bin2hex(random_bytes(20));
  sqlRun("delete from Sessions where seen < ?", array(time() - SESSION_HOURS * 3600));
  sqlRun("insert into Sessions (token, Id, seen) values (?, ?, ?)",
    array(hash("sha256", $token), $id, time()));
  return $token;
}
// The player's Id if the token is good. Otherwise prints the error and returns 0.
function sessionPlayer($id, $token) {
  $id = num($id);
  if ($id > 0 && preg_match('/^[0-9a-f]{40}$/D', $token)) {
    $hash = hash("sha256", $token);
    $row = sqlRow("select seen from Sessions where token = ? and Id = ? and seen > ?",
      array($hash, $id, time() - SESSION_HOURS * 3600));
    if ($row) {
      if ($row["seen"] < time() - 60) {
        sqlRun("update Sessions set seen = ? where token = ?", array(time(), $hash));
      }
      return $id;
    }
  }
  ep2(92);
  return 0;
}

function endSession($id, $token) {
  sqlRun("delete from Sessions where token = ? and Id = ?", array(hash("sha256", $token), num($id)));
}

// ---- new characters ----

// The error to show (see lnames2.js), 0 when this address may make one more today. Other requests from the same address wait
// until this one is finished, so many at the same moment do not slip through.
function createError($ip) {
  $turn = sqlRow("select get_lock(?, 10) as mine", array("shimlar_new_".md5($ip)));
  if (!$turn || !$turn["mine"]) return 95;
  // act_time is when the character was made: nothing changes it later
  $made = sqlRow("select count(*) as n from Players where last_ip = ? and act_time > now() - interval 1 day", array($ip));
  if (!$made) return 95;
  return $made["n"] < NEW_LIMIT ? 0 : 94;
}

// ---- links sent by email ----

function mailToken($id, $kind, $hours) {
  $token = bin2hex(random_bytes(20));
  sqlRun("delete from MailTokens where expires < ? or (Id = ? and kind = ?)", array(time(), $id, $kind));
  sqlRun("insert into MailTokens (token, Id, kind, expires) values (?, ?, ?, ?)",
    array(hash("sha256", $token), $id, $kind, time() + $hours * 3600));
  return $token;
}
function mailTokenOk($id, $kind, $token) {
  return (bool)sqlRow("select Id from MailTokens where token = ? and Id = ? and kind = ? and expires > ?",
    array(hash("sha256", $token), num($id), $kind, time()));
}
// SHIMLAR_URL and not the Host header, which the visitor chooses
function siteUrl() {
  $url = setting("SHIMLAR_URL");
  return rtrim($url ? $url : "http://localhost:8080", "/");
}
function sendMail($to, $subject, $text) {
  $from = setting("SHIMLAR_MAIL_FROM");
  if (!preg_match('/^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+$/D', $from)) $from = "shimlar@localhost";
  // -f: the return address. Mail whose return address is of another domain is often taken for spam.
  $sent = @mail($to, $subject, $text."\r\n\r\nDo NOT reply to this message.\r\n",
    "From: Shimlar <$from>\r\nContent-Type: text/plain; charset=utf-8", "-f$from");
  if (!$sent) error_log("A mail could not be sent (from $from): $subject");
  return $sent;
}
?>
