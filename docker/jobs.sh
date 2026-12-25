#!/bin/sh
# Stands in for the original server's crontab: every full hour.
cd /var/www/shimlar/incz || exit 1

hourly() {
  php questgen.php   # new quests, +45 turns, expire old quests
  php huntgen.php    # sometimes a creature hunt, which ends after 12 hours
  php mutegen.php    # count down mutes, rebuild fame list, prune chat
}
daily() {
  php clanfix.php    # recount clan power, drop never-validated characters
  php db_stats.php
}

# A new game needs quests right away. Otherwise a restart must not make time pass.
if php -r 'include "constvars.inc"; init_dbx(); exit(sqlRow("select qnum from Quests limit 1") ? 1 : 0);'; then
  hourly
fi
hour=0
while true; do
  [ $((hour % 24)) -eq 0 ] && daily
  hour=$((hour + 1))
  sleep $((3600 - $(date +%s) % 3600))
  hourly
done
