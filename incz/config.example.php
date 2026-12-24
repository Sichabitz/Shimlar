<?php
// Only for servers without Docker. Copy to config.local.php (which git ignores) and fill in.
return array(
  "SHIMLAR_DB_HOST" => "localhost:3306",
  "SHIMLAR_DB_NAME" => "",
  "SHIMLAR_DB_USER" => "",
  "SHIMLAR_DB_PASS" => "",
  "SHIMLAR_URL" => "https://www.example.com",   // used in the links in mails
  "SHIMLAR_MAIL_FROM" => "",
  "SHIMLAR_AUTOVALIDATE" => "",                 // "1": no validation mail for new characters
  "SHIMLAR_MACRO_PMS" => "",                    // "1": now and then send fighters a random message, against macros
  "SHIMLAR_FIGHT_WAIT" => "",                   // least seconds between two fight actions of a player, e.g. "2.5"; "" is 1.75
);
