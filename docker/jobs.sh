#!/bin/sh
# Stands in for the original server's crontab.
cd /var/www/shimlar/incz || exit 1
hour=0
while true; do
  php questgen.php   # new quests, +45 turns, expire old quests
  php mutegen.php    # count down mutes, rebuild fame list, prune chat
  if [ $((hour % 24)) -eq 0 ]; then
    php clanfix.php  # recount clan power, drop never-validated characters
    php db_stats.php
  fi
  hour=$((hour + 1))
  sleep 3600
done
